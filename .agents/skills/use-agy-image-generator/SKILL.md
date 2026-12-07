---
name: use-agy-image-generator
description: >-
  Use Google Antigravity's built-in `image-generator` subagent instead of the
  local image API (`scripts/draw-image.mjs`) to generate character references
  and draw/repair Buddhist slide images. Only use when the user explicitly
  invokes `/skill:use-agy-image-generator` or asks to use AGY `image-generator`.
---

# Dùng `image-generator` của Google Antigravity thay cho API ảnh

Skill này bật tùy chọn tạo ảnh bằng subagent dựng sẵn **`image-generator`** của Google Antigravity (AGY) thay vì gọi API ảnh cục bộ, nhưng **đồng bộ hoàn toàn qua cùng pipeline CLI** (`scripts/draw-image.mjs --prepare-*` → `image-generator` → `scripts/draw-image.mjs --import` → `scripts/export-slide.mjs` / `scripts/episode-tools.mjs`) để mọi kết quả đầu ra (`drafts/`, `artifact/images/`, `artifact/checks/`, `handoff`, `finalize`, Telegram, TikTok) giống hệt luồng API.

## 1. Phạm vi và điều kiện kích hoạt

- **Chỉ kích hoạt theo yêu cầu rõ ràng**: mặc định của repo vẫn là [API ảnh](../../../docs/image-api.md) (`scripts/draw-image.mjs --slide/--lookahead/--character`). Chỉ dùng luồng này khi người dùng gọi `/skill:use-agy-image-generator` hoặc yêu cầu rõ trong phiên.
- **Không tự động chuyển đổi khi lỗi**: không tự chuyển sang `image-generator` để né lỗi API ảnh cục bộ, và ngược lại không tự chuyển sang API ảnh cục bộ nếu `image-generator` gặp lỗi; dừng và báo người dùng.
- **Giữ nguyên mọi cổng chất lượng khác**: vẫn tuân thủ đầy đủ [quy trình](../../../docs/workflow.md), [biên tập](../../../docs/editorial.md), [phong cách](../../../docs/visual-style.md) và [kho nhân vật](../../../characters/README.md). Không ghép chữ bằng phần mềm, không đổi kịch bản để hợp thức hóa lỗi ảnh, tối đa 3 lượt ảnh nháp cho cùng nội dung trang, và không tự đăng.

## 2. Tạo mẫu nhân vật (trạng thái `draft`, sau khi có đủ kịch bản 1–35 slide)

1. Tìm trong `characters/` trước; chỉ tạo mới khi chưa có mẫu phù hợp.
2. Soạn tệp prompt không chữ trong thư mục tập (ví dụ `episodes/Tn/character-prompt.txt`) theo đúng chuẩn trong [API ảnh](../../../docs/image-api.md).
3. Đăng ký lượt tạo mẫu dưới khóa tập trước khi gọi `image-generator`:
   ```bash
   node scripts/draw-image.mjs --prepare-character episodes/Tn ID/v1 episodes/Tn/character-prompt.txt [REF ...]
   ```
   - Nếu trả `{ "reused": true, "file": "..." }`, mở kiểm tra lại JPEG nháp hiện có mà không vẽ mới.
   - Ngược lại, lệnh tạo `drafts/character-ID-v1-aK/` ở trạng thái `external_pending` và trả JSON gồm `attempt`, `import_token`, `request_sha256`, `prompt`, `references`.
4. Gọi subagent `image-generator` (`invoke_subagent` với `TypeName: "image-generator"`) với đúng `prompt` và `references` nhận được.
5. Khi `image-generator` trả về đường dẫn `<RAW_IMAGE>`, nạp và chuẩn hóa bằng đúng mã `import_token` gắn với lượt đó:
   ```bash
   node scripts/draw-image.mjs --import episodes/Tn <ATTEMPT> <RAW_IMAGE> --import-token <IMPORT_TOKEN>
   ```
   Lệnh đối chiếu `import_token`, khóa kịch bản và hash ảnh tham chiếu, checkpoint trạng thái `received` kèm hash trước khi lưu `response.bin` vào `drafts/<ATTEMPT>/` và chuẩn hóa ra `image.jpg` (JPEG quality 95, 4:4:4, 1080 × 1440).
6. Mở chính file `drafts/character-.../image.jpg` đã nén để kiểm tra; đạt thì lưu `character.json` + ảnh mẫu (`generated`) vào `characters/ID/vN/` và ghim snapshot vào `episodes/Tn/references/`.

## 3. Vẽ, gối đầu và kiểm từng slide (sau khi đã `validate` và `lock`)

1. Chạy `node scripts/episode-tools.mjs handoff episodes/Tn` như luồng chuẩn. Không vẽ lại trang đã `keep`; nếu `next` là `review`, kiểm ngay JPEG nháp đang có.
2. Với `draw` hoặc `repair` trang `N`, kiểm tra điều kiện và đăng ký lượt dưới khóa tập trước khi gọi `image-generator`:
   ```bash
   node scripts/draw-image.mjs --prepare-slide episodes/Tn N
   ```
   Lệnh chặn nếu tập đang bị block/sai thứ tự trang, ghi `drafts/NNN-aK/request.json` (`model: "agy/image-generator"`) + `status.json` (`external_pending`), và trả JSON gồm `attempt`, `import_token`, `request_sha256`, `prompt` (đã kèm ghi chú lỗi nếu là lượt sửa) và `references`.
3. Gọi subagent `image-generator` với đúng `prompt` và `references` do `--prepare-slide` trả về.
4. Khi `image-generator` trả về đường dẫn `<RAW_IMAGE>`, nạp vào đúng lượt đã đăng ký:
   ```bash
   node scripts/draw-image.mjs --import episodes/Tn <ATTEMPT> <RAW_IMAGE> --import-token <IMPORT_TOKEN>
   ```
5. **Vẽ gối đầu đúng 1 trang**: khi trang `N` đang ở `review` và `handoff` báo `lookahead: M`, đăng ký lượt gối đầu dưới khóa tập trước khi gọi `image-generator`:
   ```bash
   node scripts/draw-image.mjs --prepare-lookahead episodes/Tn M
   ```
   Gọi `image-generator` ở chế độ nền cho trang `M` với đúng `prompt` và `references` vừa nhận, rồi kiểm trang `N` ngay (`--checked` hoặc `reject` đều hợp lệ trong lúc lượt gối đầu `external_pending` đang chạy, còn `reopen` hoặc lượt vẽ mới khác sẽ bị khóa). Khi trang `M` trả về `<RAW_IMAGE_M>`, nạp vào đúng `<ATTEMPT_M>` đã đăng ký bằng:
   ```bash
   node scripts/draw-image.mjs --import episodes/Tn <ATTEMPT_M> <RAW_IMAGE_M> --import-token <IMPORT_TOKEN_M>
   ```
   Sau khi nạp xong, nếu trang `N` bị `reject` thì `handoff` ưu tiên sửa trang `N` trước và vẫn giữ nguyên JPEG gối đầu của trang `M` cho bước kế tiếp.
6. Mở chính file **JPEG đã nén** (`episodes/Tn/drafts/NNN-aK/image.jpg`), kiểm từng dòng chữ, dấu thanh, dấu câu, kiểu chữ, nền giấy, bố cục và nhân vật theo `docs/visual-style.md`, rồi ghi kết quả bằng đúng lệnh chuẩn:
   - Đạt:
     ```bash
     node scripts/export-slide.mjs --checked episodes/Tn drafts/NNN-aK/image.jpg "ghi chú ngắn về chữ, bố cục và nhân vật"
     ```
   - Lỗi (tối đa 3 ảnh nháp cho cùng nội dung trang):
     ```bash
     node scripts/episode-tools.mjs reject episodes/Tn drafts/NNN-aK/image.jpg --note "mô tả lỗi cụ thể"
     ```
7. Khi `handoff` trả `finalize`, chạy `node scripts/episode-tools.mjs finalize episodes/Tn` và bàn giao như luồng chuẩn. Báo tiến độ gọn mỗi 5–10 trang mới đạt, hoặc báo ngay khi bị chặn.

## 4. Phục hồi khi lỗi

- **Lỗi chuẩn hóa (`normalize_failed`)**: `response.bin` vẫn được giữ nguyên trong `drafts/<ATTEMPT>/`. Sửa nguyên nhân ImageMagick rồi chạy `node scripts/draw-image.mjs --normalize episodes/Tn <ATTEMPT>` để phục hồi mà không cần gọi lại `image-generator`.
- **Import bị ngắt trước khi ghi `response.bin` (`code: IMG_IMPORT_INCOMPLETE`, `import_resumable: true`)**: nếu vẫn còn file ảnh raw gốc từ `image-generator` (khớp `expected_response_sha256`) và `import_token` của lượt đó, chạy lại `node scripts/draw-image.mjs --import episodes/Tn <ATTEMPT> <RAW_IMAGE> --import-token <IMPORT_TOKEN>` để hoàn tất thay vì `--reconcile`. Chỉ dùng `--reconcile` nếu không còn file ảnh raw gốc.
- **`response.bin` đã tồn tại nhưng sai hash (`code: IMG_RAW_MISMATCH`, `import_resumable: false`, `raw_present: true`)**: kiểm tra và chuyển bản `response.bin` lỗi sang một bên để lưu lại (không ghi đè mù), rồi chạy lại `node scripts/draw-image.mjs --import episodes/Tn <ATTEMPT> <RAW_IMAGE> --import-token <IMPORT_TOKEN>` với đúng ảnh gốc khớp `expected_response_sha256` (hoặc `--reconcile` nếu không còn ảnh gốc).
- **Lỗi hoặc hủy lượt `image-generator` (`external_pending`)**: nếu không có ảnh kết quả hợp lệ (hoặc dừng giữa chừng ở phiên trước), ghi nhận đối soát bằng `node scripts/draw-image.mjs --reconcile episodes/Tn <ATTEMPT> --note "lý do cụ thể"` rồi dừng và báo người dùng; không tự chuyển sang API ảnh cục bộ.
