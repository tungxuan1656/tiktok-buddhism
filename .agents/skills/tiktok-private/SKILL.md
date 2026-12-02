---
name: tiktok-private
description: Đăng ảnh tập Phật giáo có số nhỏ nhất chưa đăng lên TikTok Studio với quyền Chỉ mình bạn để duyệt trên điện thoại, rồi báo kết quả qua bot Telegram. Dùng khi chủ phiên gọi /skill:tiktok-private hoặc yêu cầu trực tiếp đăng riêng tư. Không đăng công khai.
---

# Đăng ảnh TikTok riêng tư

Chạy từ thư mục gốc repo, dùng Chrome chính đang đăng nhập đúng tài khoản và bot Telegram có sẵn. Khi người dùng trực tiếp gọi `/skill:tiktok-private`, mặc định **đăng ngay ở chế độ `Chỉ mình bạn`**, không hỏi duyệt thêm. Chỉ dùng nhánh lưu bản nháp nếu người dùng ghi rõ “chỉ lưu bản nháp”. Hoàn thành tập, tin nhắn Telegram hay lịch chạy không tự kích hoạt skill. Không đăng công khai, đổi quyền xem bài đã đăng, đánh dấu `published`, sửa ảnh/kịch bản hoặc gọi Telegram trực tiếp. Không đọc/xuất cookie, token hoặc mật khẩu; không bật remote debugging hay tạo profile khác. CAPTCHA, 2FA và yêu cầu đăng nhập lại do người dùng xử lý.

## 1. Chọn tập và phiên trình duyệt

```sh
node scripts/tiktok-draft.mjs select private
```

- Chỉ khi được yêu cầu lưu bản nháp thì bỏ đối số `private`. Kết quả `ready` gồm `code`, `title`, `bundle`, `files` đúng thứ tự slide và `priorDraft` (UUID của lượt lưu nháp đã xác nhận đúng bộ ảnh, hoặc `null`). Nếu người dùng chỉ định mã, chỉ tiếp tục khi mã đó khớp; không chọn tập khác. Nếu kết quả `blocked`, dùng nguyên `code` và `reason` để báo (dùng `-` thay `null`). Không bỏ qua tập nhỏ nhất. `existing_post` nghĩa là đã có dấu giữ chỗ; đối chiếu lượt cũ, không đăng lại, tự xóa dấu hoặc tạo bản nháp mới. `existing_draft` chặn nháp chưa xác nhận, nháp không có mã bộ ảnh hoặc nháp thuộc bản cũ; nhánh chỉ lưu không tạo thêm nháp. `attemptId`, nếu có, chỉ dùng để đối chiếu và ghi kết quả lượt cũ hoặc phục hồi theo bước 3; không dùng thay `priorDraft`.
- Đọc skill `agent-browser`; chỉ kết nối Chrome chính nếu phiên điều khiển đã khả dụng. Thử một lần với chế độ `--auto-connect`, không đóng/khởi động lại Chrome. Nếu không kết nối được hoặc không mở được hộp thoại chọn tệp bằng đường đó, đọc skill `orca-computer-use` và dùng `orca computer` với cửa sổ Chrome chính. Dùng cây AX/snapshot mới sau khi giao diện đổi, không tái sử dụng chỉ số cũ. Ưu tiên thao tác nền; nếu thao tác hoặc hộp thoại cần đưa cửa sổ Chrome ra trước (ví dụ `background_unavailable`), chủ phiên đã cho phép tự động dùng `--restore-window` mà không cần hỏi lại (chỉ dừng `foreground_required` nếu người dùng chủ động từ chối hoặc không đưa được cửa sổ ra trước). Không điều khiển được đúng phiên thì dừng `browser_unavailable`.
- Mở tab riêng trong đúng cửa sổ, giữ nguyên tab người dùng. Kiểm URL là `https://www.tiktok.com/tiktokstudio/…` và tài khoản là tài khoản dự kiến; không tự chọn giữa nhiều tài khoản nếu chưa rõ. Gặp trang đăng nhập thì dừng `login_required`; gặp CAPTCHA/2FA/xác minh thì dừng `verification_required`, không tự thử lại.

## 2. Chuẩn bị nội dung trong TikTok Studio

1. Trước khi đăng, xem `Bài đăng` trong TikTok Studio để tránh tạo lại bài đã có. Nếu đã có bài khớp hoặc không thể phân biệt an toàn, dừng (`existing_post` hoặc `unknown_ui`). Sau đó kiểm `https://www.tiktok.com/tiktokstudio/content?tab=draft`. Chỉ dùng lại nháp khi `priorDraft` có UUID và UI có đúng một bản nháp khớp. Mở nháp đó bằng nút bút chì để xác minh, không tải lại ảnh. Nếu không tìm được nháp tương ứng, có nhiều bản không thể phân biệt, hoặc UI có nháp khớp mà `priorDraft` là `null`, dừng `existing_draft`; không xóa hay thay thế bản nháp. Nhánh chỉ lưu không tạo thêm nếu đã có bản nháp cho tập đó. Nếu không thấy nháp cho tập này và `priorDraft` là `null`, chuẩn bị bài mới theo các bước 2–5.
2. Mở `https://www.tiktok.com/tiktokstudio/upload`, chọn `Ảnh`/`Photo`, rồi `Chọn ảnh`. Nếu không có chế độ ảnh thì dừng `photo_unavailable`. Chỉ chọn `files` theo danh sách của lệnh `select`; không upload thư mục, JSON hay ảnh khác.
3. Với picker macOS: `Cmd+Shift+G` -> đường dẫn thư mục chứa ảnh -> Return. Nếu và chỉ nếu danh sách bên phải đúng toàn bộ bộ ảnh, sắp theo tên tăng dần, hãy chọn ảnh đầu tiên để đặt focus rồi `Cmd+A`; kiểm số lượng và tên trước `Open`. Nếu có file thừa, chọn đúng file riêng lẻ theo thứ tự. Chờ bộ đếm upload ổn định và đối chiếu đủ ảnh, bìa và thứ tự thumbnail/preview; nếu thiếu/không đọc được thứ tự, dừng `upload_failed` thay vì lưu bản thiếu.
4. `Thêm âm thanh` -> `Yêu thích`/`Favorites` -> nút dùng của bài người dùng chỉ định. Nếu không chỉ định bài, ưu tiên `NHẠC THIỀN TĨNH TÂM _ 血櫻草花` như lần thử; nếu không còn, chọn bài khả dụng đầu tiên trong `Yêu thích`. Xác nhận nhạc hiện trong editor; nếu không có bài Yêu thích dùng được, dừng `saved_sound_unavailable`. Không dùng bài từ mục đề xuất để thay thế.
5. Điền `title` vào ô tiêu đề. Ô mô tả phải chứa tiêu đề và nguyên văn `request` trong `artifact/episode.json`, gồm cả dòng trống, dấu và hashtag. Nếu dòng đầu của `request` đã đúng bằng `title`, dùng nguyên `request`, không lặp tiêu đề. Nếu chưa có, đặt `title` trên một dòng riêng, cách `request` một dòng trống. Dán nguyên khối, không chọn gợi ý hashtag và không dùng chữ trên slide làm nguồn. Kiểm lại thứ tự đoạn, hashtag và bộ đếm của editor. Nếu thiếu `request`, nội dung vượt giới hạn editor hoặc bị thay đổi/cắt khi dán, dừng `draft_unavailable` và báo cụ thể; không lược bỏ chữ. Khi dùng lại bản nháp có sẵn, đối chiếu tiêu đề, mô tả, bìa, số lượng/thứ tự ảnh và nhạc với tập; nếu không khớp hoặc không xác minh được thì dừng, không đăng bản sai.

Tạo nội dung mô tả từ file nguồn, không chép tay (thay `CODE` bằng mã tập đã xác định):

```sh
node --input-type=module - CODE <<'JS'
import { join } from 'node:path';
import { assertEpisodeIdentity, isEpisodeCode, readEpisode } from './scripts/lib/episode.mjs';
const code = process.argv[2];
if (!isEpisodeCode(code)) throw Error('Invalid episode code');
const dir = join('episodes', code);
const episode = await readEpisode(dir);
assertEpisodeIdentity(dir, episode);
const { title, request } = episode;
if (typeof request !== 'string' || !request.trim()) throw Error('Missing original request');
process.stdout.write(request.split(/\r?\n/, 1)[0] === title ? request : `${title}\n\n${request}`);
JS
```

Khi sửa mô tả theo yêu cầu trực tiếp: mở đúng bản nháp ảnh từ nút bút chì; kiểm tiêu đề, bìa/số ảnh và nhạc trước khi thay mô tả. Nếu UI hiện `draft_id`, giữ mã để đối chiếu. Chỉ cập nhật ô mô tả theo quy tắc trên, không upload lại hay giữ chỗ cho bản nháp mới. Bấm `Lưu bản nháp` một lần, rồi mở lại đúng bản nháp để so mô tả đã lưu và kiểm ảnh/nhạc vẫn giữ nguyên; không ghi thêm một sự kiện tạo bản nháp.

## 3. Đăng riêng tư (mặc định)

1. Trong cài đặt **của bài này**, chọn `Bây giờ` và `Chỉ mình bạn` (`Only you`, `Chỉ mình tôi` hoặc `Only me`). Nếu không đọc được giá trị chính xác, nút Đăng bị vô hiệu hoặc giao diện chỉ hỗ trợ quyền khác, dừng `privacy_unconfirmed` (giao diện lạ: `unknown_ui`). Không chọn Công khai, Bạn bè hoặc Lên lịch; không lưu nháp thay thế trừ khi người dùng yêu cầu.
2. Trước khi bấm Đăng, giữ chỗ với `node scripts/tiktok-draft.mjs reserve-post CODE BUNDLE DRAFT_ID`, dùng các giá trị từ `select private` (`DRAFT_ID` là `priorDraft`, dùng `-` nếu `null`). Chỉ tiếp tục nếu lệnh trả `id`; giữ mã này để ghi kết quả. Nếu bộ ảnh đổi, dừng `invalid_bundle`; nếu nháp thay đổi hoặc đang được lưu, dừng `existing_draft`; nếu đã giữ chỗ đăng, dừng `existing_post`; lỗi khác dừng `unknown_ui`. Nếu chưa giữ chỗ, báo `private_blocked`.
3. Lấy trạng thái giao diện mới và đối chiếu lại đúng tài khoản, đúng editor, `Bây giờ` và `Chỉ mình bạn`. Bấm đúng `Đăng` một lần, không bấm theo vị trí đoán. Nếu có hộp thoại xác nhận, chỉ xác nhận khi nó nêu rõ bài vẫn chỉ chủ tài khoản xem được; nếu không, dừng. Sau giữ chỗ, chỉ ghi `private_not_clicked REASON` nếu chắc chắn chưa hề gửi thao tác bấm Đăng. Từ lúc đã gửi thao tác bấm hoặc không biết thao tác có được gửi hay không, ghi `private_uncertain post_unconfirmed` nếu chưa xác minh được kết quả. Không bấm lại.
4. Trong danh sách `Bài đăng` của TikTok Studio, xác minh đúng bài mới và giá trị `Chỉ mình bạn` hoặc ổ khóa được giao diện ghi là riêng tư. Không coi bản nháp biến mất hoặc toast chung là thành công. Nếu quyền xem hiện khác, báo ngay trong phiên và ghi `private_uncertain privacy_unconfirmed`, không tự đổi quyền của bài đã đăng. Nếu đã xác minh, ghi `private_posted` và chỉ người dùng mở tab ổ khóa trên Hồ sơ TikTok điện thoại. Khi tiếp quản lượt cũ đã có dấu `post-CODE`, chỉ đối chiếu và ghi kết quả nếu dấu chưa có file sự kiện; không chạy lại thao tác đăng.

**Phục hồi trước khi bấm Đăng:** Chỉ khi chủ phiên trực tiếp xác nhận đúng tập, lượt cũ đã kết thúc, chưa hề gửi thao tác bấm Đăng và cho phép mở khóa, mới chạy `node scripts/tiktok-draft.mjs cancel-post CODE ATTEMPT_ID`. Lệnh yêu cầu biên nhận `private_not_clicked` của đúng dấu; nếu chưa có biên nhận, chỉ ghi loại này khi có xác nhận chắc chắn như trên. Không suy ra chưa bấm chỉ vì danh sách chưa hiện bài. Lệnh lưu lại dấu cũ, không đăng; chạy lại từ `select private` khi người dùng yêu cầu. Không dùng lệnh này cho `private_uncertain` hay bài đã đăng.

## 4. Chỉ lưu bản nháp khi được yêu cầu

`node scripts/tiktok-draft.mjs reserve CODE BUNDLE` kiểm lại bộ ảnh và giữ chỗ. Chỉ tiếp tục nếu trả `id` và nút `Lưu bản nháp`/`Save draft` được xác định chắc, đang bật. Giữ `id` để ghi kết quả. Nếu không thể lưu, báo `draft_unavailable`; nếu tập đổi, báo `invalid_bundle`; nếu có dấu lần khác, báo `existing_draft` hoặc `existing_post`. Không tự sửa quyền hay trạng thái để vượt qua.

Bấm đúng `Lưu bản nháp` một lần. Chờ TikTok hiện mục `Bản nháp` và mục mới có tiêu đề khớp (hoặc mở lại danh sách bản nháp để xác minh mà không bấm lưu lại). Không coi cửa sổ đóng, toast chung hoặc nút bị mờ là thành công. Nếu thấy mục mới, ghi `saved`; nếu điều khiển bị gián đoạn, lỗi sau khi giữ chỗ hoặc chưa thấy mục mới, ghi `uncertain draft_unconfirmed`. Dù kết quả không rõ, không bấm lần hai, không bỏ dấu `attempt-CODE`. Nếu Pi bị ngắt trước khi ghi kết quả, lấy `attemptId` từ `select` với kết quả `existing_draft`, đối chiếu danh sách bản nháp và chỉ ghi kết quả cho dấu đó nếu chưa có file sự kiện; không mở lại luồng upload để xác minh. Muốn chạy lại một tập đã có dấu, cần người dùng kiểm bản nháp cũ và cho phép xử lý dấu riêng; bản nháp hết hạn hoặc bị xóa không tự mở khóa.

## 5. Báo Telegram và bàn giao

Dùng đúng **một** lệnh theo kết quả cuối; `CODE` là mã tập, hoặc `-` nếu chưa chọn được. `ATTEMPT_ID` là `id` của lượt giữ chỗ đang ghi kết quả, không lấy mã từ một lượt mới.

```sh
node scripts/tiktok-draft.mjs record CODE private_posted - ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE private_blocked REASON
node scripts/tiktok-draft.mjs record CODE private_not_clicked REASON ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE private_uncertain post_unconfirmed ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE saved - ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE blocked REASON
node scripts/tiktok-draft.mjs record CODE uncertain draft_unconfirmed ATTEMPT_ID
```

`private_not_clicked` chỉ nhận `browser_unavailable`, `foreground_required`, `login_required`, `verification_required`, `privacy_unconfirmed` hoặc `unknown_ui`. Không dùng `post_unconfirmed` cho trạng thái này.

Mã `REASON` trước khi giữ chỗ: `no_candidate`, `invalid_bundle`, `browser_unavailable`, `foreground_required`, `login_required`, `verification_required`, `photo_unavailable`, `upload_failed`, `saved_sound_unavailable`, `draft_unavailable`, `existing_draft`, `existing_post`, `privacy_unconfirmed`, `unknown_ui`. Với UI đổi không nhận ra, không bấm đoán. Lệnh chỉ ghi sự kiện cục bộ. Nếu ghi lỗi, không gọi Telegram trực tiếp hay tạo UUID mới để bù; báo lỗi bàn giao trong phiên.

Bot hiện có sẽ báo private chat chủ bot. Tin `private_posted` ghi mã, tiêu đề tập và có nút **Đã đăng bài**: người dùng tự đăng chính thức trên TikTok, rồi mới bấm nút để đánh dấu tập `published`. Tin lưu bản nháp, dừng hoặc chưa xác minh không có nút này. Agent không bấm thay. Dùng `id` lệnh trả về để kiểm biên nhận theo [tài liệu Telegram](../../../docs/telegram.md#thông-báo-tiktok). Có `message_id` thì báo Telegram đã xác nhận; chưa có thì báo đang chờ/chưa xác minh (kiểm `pm2 status buddhism-telegram` khi cần, không khởi chạy bot thứ hai hay xóa biên nhận). Kết thúc với mã tập, kết quả TikTok/quyền xem và kết quả Telegram; nhánh chỉ lưu phải nêu chưa đăng. Nếu có yêu cầu xác minh, báo bước người dùng cần tự làm, không đưa thông tin đăng nhập vào chat hoặc record.
