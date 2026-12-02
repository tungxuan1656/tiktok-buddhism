---
name: tiktok-schedule
description: Lên lịch đăng ảnh đúng mã tập được chỉ định (kể cả đã đăng/lên lịch); nếu không có mã, chọn tập có số nhỏ nhất chưa lên lịch/chưa đăng lên TikTok Studio từ 19h30 trở đi (tập sau sau tập trước và cách nhau khoảng 5 phút nếu có) với quyền Mọi người, rồi báo kết quả qua bot Telegram. Dùng khi chủ phiên gọi /skill:tiktok-schedule hoặc yêu cầu trực tiếp lên lịch đăng bài.
---

# Lên lịch đăng ảnh TikTok

Chạy từ thư mục gốc repo và dùng bot Telegram có sẵn. Chọn đúng nhánh trước khi mở trình duyệt:

- **Lên lịch thật:** Gọi trực tiếp `/skill:tiktok-schedule` hoặc yêu cầu lên lịch là cho phép bấm `Lên lịch` với `Mọi người`, không hỏi duyệt lại. Mặc định kiểm và dùng profile CDP đã lưu nếu TikTok Studio còn đăng nhập đúng tài khoản.
- **Có mã tập:** `/skill:tiktok-schedule t52` là lệnh lên lịch một bài công khai mới cho đúng `T52`, dù bài cũ còn trên TikTok, đã bị xoá hay tập đã đánh dấu `published`. Chuẩn hóa mã thành chữ hoa; không đổi sang tập khác, không hỏi lại vì đã từng đăng, không sửa/xoá bài cũ. Không suy ra mã đích từ một tập được nhắc tới trong trao đổi trước đó. Chỉ tự chọn tập tiếp theo khi không có mã.
- **Chỉ xem trước:** Khi người dùng nói `xem trước` hoặc yêu cầu chạy thử mà chưa nói bấm thật, dùng lệnh xem trước trong nhánh CDP mặc định. Không giữ chỗ, không lưu nháp và không bấm `Lên lịch`.
- **Chỉ lưu bản nháp:** Khi người dùng yêu cầu lưu nháp, dùng Chrome chính và bước 4. Không bấm `Lên lịch`.

Lịch đăng theo giờ địa phương (`GMT+7`): từ **`19:30` trở đi** (`19:30`–`23:55` trong ngày; hết ngày thì chuyển sang `19:30` ngày hôm sau), tập sau phải đăng sau tập trước và cách nhau ít nhất **5 phút** (theo bước 5 phút của TikTok Studio: `:00`, `:05`, ..., `:55`), đồng thời cách thời điểm hiện tại ít nhất **15 phút** và trong giới hạn ngày cho phép của TikTok Studio. Hoàn thành tập, tin nhắn Telegram hay lịch chạy không tự kích hoạt skill. Không tự đăng công khai ngay (`Bây giờ`), đổi quyền xem bài đã đăng, tự đánh dấu `published`, sửa ảnh/kịch bản hoặc gọi Telegram trực tiếp. Không đọc/xuất cookie, token hoặc mật khẩu; không bật remote debugging hay tạo profile khác cho Chrome chính. CAPTCHA, 2FA và yêu cầu đăng nhập lại do người dùng xử lý.

## 1. Chọn tập, tính mốc lịch và phiên trình duyệt

```sh
node scripts/tiktok-draft.mjs select schedule
# Nếu người dùng chỉ định T52 (ví dụ):
node scripts/tiktok-draft.mjs select schedule --episode T52
```

- Chỉ khi được yêu cầu lưu bản nháp thì bỏ đối số `schedule`. Kết quả `ready` gồm `code`, `title`, `bundle`, `priorDraft` (UUID của lượt lưu nháp đã xác nhận đúng bộ ảnh, hoặc `null`), `lastScheduledAt` (mốc dùng để cách lịch cũ ít nhất 5 phút; giữ cả mốc của lượt cũ chưa xác minh nếu nó có thể đã lên lịch), `scheduledAt` (mốc gợi ý dạng `YYYY-MM-DDTHH:MM:00+07:00`) và `files` đúng thứ tự slide. Tập đã xác nhận `scheduled` với đúng `bundle` hiện tại sẽ được bỏ qua tự động để chọn tập tiếp theo và giữ lại `lastScheduledAt` làm mốc tính khoảng cách 5 phút.
- Với `--episode CODE`, dùng đúng tập và bộ ảnh đã kiểm, chuẩn bị bài mới thay vì dùng nháp cũ. Kết quả `ready` có thêm `priorPost` (UUID lượt trước hoặc `-`); khi giữ chỗ, script lưu dấu cũ thành `previous-post-CODE-UUID` trong spool và giữ nguyên biên nhận. Chỉ dừng `existing_post` nếu lượt trước chưa có biên nhận kết thúc hợp lệ hoặc dấu giữ chỗ đã đổi kể từ khi chọn tập. Không xóa dấu hay ghi đè biên nhận.
- Nếu kết quả `blocked`, dùng nguyên `code` và `reason` để báo (dùng `-` thay `null`). Với luồng tự chọn, `existing_post` vẫn chặn như trước; không bỏ qua tập chưa hoàn tất hay tập có dấu lỗi. `existing_draft` chặn nháp chưa xác nhận, nháp không có mã bộ ảnh hoặc nháp thuộc bản cũ; nhánh chỉ lưu không tạo thêm nháp. `schedule_unavailable` nghĩa là không còn khung giờ hợp lệ trong giới hạn ngày của TikTok Studio. `attemptId`, nếu có, chỉ dùng để đối chiếu và ghi kết quả lượt cũ hoặc phục hồi theo bước 3; không dùng thay `priorDraft`.
- Tuyến mặc định cho lên lịch và xem trước là **nhánh CDP** bên dưới. Chỉ dùng các hướng dẫn Chrome chính ở hai dòng kế tiếp khi người dùng yêu cầu Chrome chính hoặc chỉ lưu nháp. Không tự đổi trình duyệt khi profile CDP thiếu, hết phiên hoặc sai tài khoản.
- Với Chrome chính, đọc skill `agent-browser`; chỉ kết nối nếu phiên điều khiển đã khả dụng. Thử một lần với chế độ `--auto-connect`, không đóng/khởi động lại Chrome. Nếu không kết nối được hoặc không mở được hộp thoại chọn tệp bằng đường đó, đọc skill `orca-computer-use` và dùng `orca computer` với cửa sổ Chrome chính. Dùng cây AX/snapshot mới sau khi giao diện đổi, không tái sử dụng chỉ số cũ. Ưu tiên thao tác nền; nếu thao tác hoặc hộp thoại cần đưa cửa sổ Chrome ra trước (ví dụ `background_unavailable`), chủ phiên đã cho phép tự động dùng `--restore-window` mà không cần hỏi lại (chỉ dừng `foreground_required` nếu người dùng chủ động từ chối hoặc không đưa được cửa sổ ra trước). Không điều khiển được đúng phiên thì dừng `browser_unavailable`.
- Mở tab riêng trong đúng cửa sổ, giữ nguyên tab người dùng. Kiểm URL là `https://www.tiktok.com/tiktokstudio/…` và tài khoản là tài khoản dự kiến; không tự chọn giữa nhiều tài khoản nếu chưa rõ. Gặp trang đăng nhập thì dừng `login_required`; gặp CAPTCHA/2FA/xác minh thì dừng `verification_required`, không tự thử lại. Phải ghi sự kiện để bot nhắn Telegram theo bước 5, không chỉ báo trong phiên.

### Nhánh CDP mặc định

Nếu đã chọn CDP, **không làm các bước thao tác Chrome chính (2–4)**. Chỉ chạy script một lần trong một phiên. Không dùng nhánh này để lưu nháp, đổi quyền xem mặc định, chọn nhạc theo yêu cầu riêng hoặc xử lý lịch đã đổi ngoài repo. Tin cậy repo để chọn tập và mốc lịch; không dò bài cũ/nháp. Script từ chối nếu `priorDraft` khác `null`. Khi lên lịch, script đọc danh sách bài hiện thấy để xác minh tài khoản và phân biệt bài vừa tạo.

1. Đọc skill `agent-browser`. Từ `~/.config/buddhism/tiktok-cdp-profile`, lấy `profile`, `session`, `account` theo khối lệnh bên dưới; lấy `CODE` từ kết quả `ready` của bước 1. Nếu thiếu file, thiếu trường, thư mục profile không tồn tại hoặc tên phiên không khớp mẫu `tiktok-cdp-test-[A-Za-z0-9]+`, dừng `browser_unavailable`. Không tạo profile mới hoặc tìm trong kho cookie.
2. Dùng `agent-browser session list` để kiểm tra phiên. Nếu còn phiên đúng, mở `https://www.tiktok.com/tiktokstudio/content` trong **tab mới** của phiên đó; nếu phiên đã đóng, dùng lệnh mở đúng profile đã lưu. Kiểm trạng thái đăng nhập qua giao diện của TikTok Studio, không đọc cookie: cần thấy trang Studio và xác minh đúng `@ACCOUNT` (ví dụ qua liên kết bài của tài khoản), giao diện tiếng Anh và giờ `GMT+7`. Nếu gặp yêu cầu đăng nhập hoặc xác minh, dừng và báo Telegram theo bước 5, kể cả khi chỉ xem trước. Sai tài khoản hoặc không xác định được thì dừng, không tự chuyển tài khoản hay trình duyệt.
3. Chạy **một** trong hai lệnh cuối, theo yêu cầu của người dùng. `--schedule` là thao tác thật; không chạy cả hai cho cùng một lượt. Không tự chuyển sang Chrome chính nếu CDP báo lỗi.

```sh
# Không source file cấu hình. Gán CODE từ kết quả select trước khi chạy script.
config="$HOME/.config/buddhism/tiktok-cdp-profile"
PROFILE=$(rg '^profile=' "$config" | cut -d= -f2-)
TEST_SESSION=$(rg '^session=' "$config" | cut -d= -f2-)
ACCOUNT=$(rg '^account=' "$config" | cut -d= -f2-)
agent-browser session list
```

- **Phiên còn chạy:** `agent-browser --session "$TEST_SESSION" tab new https://www.tiktok.com/tiktokstudio/content`
- **Phiên đã đóng:** `agent-browser --session "$TEST_SESSION" --profile "$PROFILE" --headed open https://www.tiktok.com/tiktokstudio/content`

Sau khi kiểm Studio, dùng đúng lệnh của chế độ đã chọn. Nếu chạy ở shell mới, nạp lại các biến theo khối lệnh trên và gán `CODE` từ kết quả `select`.

**Chỉ xem trước:**

```sh
node scripts/tiktok-cdp-preview.mjs "$TEST_SESSION" "$CODE"
# Thêm --explicit ở cuối chỉ khi người dùng chỉ định mã tập.
```

**Lên lịch thật (chỉ khi được yêu cầu):**

```sh
node scripts/tiktok-cdp-preview.mjs "$TEST_SESSION" "$CODE" --schedule "$ACCOUNT"
# Nếu người dùng chỉ định mã tập, bắt buộc dùng:
node scripts/tiktok-cdp-preview.mjs "$TEST_SESSION" "$CODE" --schedule "$ACCOUNT" --explicit
```

Script kiểm thứ tự ảnh, nội dung nguyên văn, nhạc trong `Favorites`, ngày giờ và quyền `Everyone` trước khi có thể giữ chỗ và bấm `Schedule` một lần. Nhạc xoay theo số tập: `Vạn Cương` → `CÕI TỊNH ĐỘ` → `NHẠC THIỀN TĨNH TÂM _ 血櫻草花`. Nếu bài đến lượt chưa hiện hoặc không dùng được, script chờ xác minh rồi dừng trước khi giữ chỗ, không thay bằng bài khác. Sau khi bấm, script đối chiếu hàng mới trong Content, có thể tải lại danh sách một lần nếu chưa thấy kết quả và chấp nhận hậu tố giờ `(GMT+7) Saigon`. Không bấm tay bổ sung nếu script gặp hộp thoại hoặc dừng giữa chừng.

- `preview_ready_not_submitted` là kết quả cuối **chỉ trong chế độ xem trước**; nếu chạy `--schedule`, đây chỉ là tiến độ trước khi giữ chỗ. `scheduled` có `receiptId` mới là kết quả lên lịch thành công; kiểm Telegram theo bước 5.
- Luôn đọc stdout kể cả lệnh thoát mã `1`: `schedule_not_clicked` hoặc `schedule_uncertain` có `receiptId` là đã ghi kết quả. Không ghi thêm, không bấm lại.
- Nếu chạy `--schedule` mà không có `receiptId`, **không mặc định là chưa bấm**. Đọc `.telegram/tiktok-draft/post-CODE` nếu có; dòng đầu là UUID giữ chỗ. Dùng `reservation_acquired.attemptId` để nhận diện lượt mới; nếu không có dòng này, đối chiếu UUID với `local_selection.priorPost` (nếu có, nếu không thì dùng `priorPost` ở bước 1) để không nhầm dấu cũ với lượt vừa chạy. Nếu `.telegram/tiktok-draft/UUID.json` của lượt mới đã có, đọc và dùng biên nhận đó. Nếu còn dấu nhưng chưa có biên nhận, dùng quy trình đối chiếu lượt cũ ở bước 3; không chạy lại script. Chỉ dùng `schedule_blocked` khi xác nhận không có dấu giữ chỗ cho lượt này. Kiểm tab vừa dùng để nhận ra `login_required` hoặc `verification_required`, không suy ra mất phiên từ timeout.

**Bắt buộc khi kết thúc lượt CDP:** Sau khi đối chiếu và ghi nhận kết quả, kể cả khi chỉ xem trước hoặc dừng vì lỗi, chạy `agent-browser --session "$TEST_SESSION" close` nếu đã mở Chrome Dev cho lượt này. Kiểm tra tiến trình Chrome Dev/Chrome for Testing của đúng profile đã thoát hẳn; chỉ đóng tab hoặc cửa sổ là chưa đủ. Không dùng `close --all`, không đóng Chrome chính hay phiên khác, không xóa profile đã lưu. Nếu người dùng cần cửa sổ để tự đăng nhập/xác minh, chỉ giữ mở khi họ yêu cầu tiếp tục ngay; nếu lượt đã kết thúc, báo họ rằng lần sau sẽ mở lại cùng profile.

## 2. Chuẩn bị nội dung và đối chiếu mốc lịch trong TikTok Studio

1. Trước khi soạn bài, xem `Bài đăng` (`https://www.tiktok.com/tiktokstudio/content`) để tránh tạo lại bài đã đăng hoặc đã lên lịch. Nếu tự chọn tập và đã có bài khớp, dừng `existing_post`. Nếu người dùng chỉ định mã, ghi nhớ các liên kết bài hiện có để chỉ xác minh bài mới sau khi bấm; không dừng vì bài cũ khớp. Nếu không thể phân biệt an toàn, dừng `unknown_ui`. Đồng thời kiểm tra thời điểm bài mới nhất (đã đăng hoặc đang lên lịch) trên `Bài đăng`: nếu có mốc `REMOTE_ISO` mới hơn `lastScheduledAt`, chạy:
   ```sh
   node scripts/tiktok-draft.mjs slot REMOTE_ISO
   ```
   để lấy `scheduledAt` bảo đảm `>= 19:30`, `>= now + 15 phút` và `>= max(lastScheduledAt, REMOTE_ISO) + 5 phút` (làm tròn lên bước 5 phút; nếu sang ngày mới trước `19:30` thì đặt `19:30` của ngày mới). Nếu `available: false` (vượt giới hạn 30 ngày của TikTok Studio), dừng `schedule_unavailable`.
   Khi người dùng chỉ định mã để lên lịch, bỏ qua nháp cũ và chuẩn bị bài mới. Các lượt khác kiểm `https://www.tiktok.com/tiktokstudio/content?tab=draft`. Chỉ dùng lại nháp khi `priorDraft` có UUID và UI có đúng một bản nháp khớp. Mở nháp đó bằng nút bút chì để xác minh, không tải lại ảnh. Nếu không tìm được nháp tương ứng, có nhiều bản không thể phân biệt, hoặc UI có nháp khớp mà `priorDraft` là `null`, dừng `existing_draft`; không xóa hay thay thế bản nháp. Nhánh chỉ lưu không tạo thêm nếu đã có bản nháp cho tập đó. Nếu không thấy nháp cho tập này và `priorDraft` là `null`, chuẩn bị bài mới theo các bước 2–5.
2. Mở `https://www.tiktok.com/tiktokstudio/upload`, chọn `Ảnh`/`Photo`, rồi `Chọn ảnh`. Nếu không có chế độ ảnh thì dừng `photo_unavailable`. Chỉ chọn `files` theo danh sách của lệnh `select`; không upload thư mục, JSON hay ảnh khác.
3. Với picker macOS: `Cmd+Shift+G` -> đường dẫn thư mục chứa ảnh -> Return. Nếu và chỉ nếu danh sách bên phải đúng toàn bộ bộ ảnh, sắp theo tên tăng dần, hãy chọn ảnh đầu tiên để đặt focus rồi `Cmd+A`; kiểm số lượng và tên trước `Open`. Nếu có file thừa, chọn đúng file riêng lẻ theo thứ tự. Chờ bộ đếm upload ổn định và đối chiếu đủ ảnh, bìa và thứ tự thumbnail/preview; nếu thiếu/không đọc được thứ tự (hoặc upload bị treo không tiến triển), dừng `upload_failed` thay vì lưu bản thiếu.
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

## 3. Lên lịch đăng công khai (mặc định)

1. Kiểm tra lại thời gian hiện tại trước khi điền lịch: nếu `scheduledAt` không còn cách hiện tại ít nhất 15 phút, chạy lại `node scripts/tiktok-draft.mjs slot [REMOTE_ISO]` để cập nhật `scheduledAt` hợp lệ kế tiếp.
2. Trong cài đặt **của bài này**:
   - Chọn radio **`Lên lịch`** (xác nhận nút gửi đổi thành `Lên lịch`).
   - Kiểm tra múi giờ là `(GMT+7) Giờ địa phương`; nếu khác hoặc không đọc được, dừng `schedule_unavailable` (giao diện lạ: `unknown_ui`).
   - Mở `Select date` và chọn đúng ngày của `scheduledAt`; nếu ngày mục tiêu bị vô hiệu hóa, dừng `schedule_unavailable`. Mở `Select time` và chọn đúng `Hours HH` và `Minutes MM` của `scheduledAt`. Đọc lại state để xác nhận giá trị ngày/giờ khớp chính xác, không có thông báo lỗi thời gian (như `Lên lịch trước ít nhất 15 phút`).
   - Trong `Người có thể nhìn thấy bài đăng này`, chọn/xác nhận **`Mọi người`** (`Everyone` / `Public`, trừ khi người dùng ghi rõ quyền khác cho lượt đó). Nếu không đọc được giá trị chính xác, nút `Lên lịch` bị vô hiệu hoặc giao diện chỉ hỗ trợ quyền khác, dừng `privacy_unconfirmed` (giao diện lạ: `unknown_ui`). Không chọn `Bây giờ`, `Bạn bè` hoặc `Chỉ mình bạn` khi dùng mặc định; không lưu nháp thay thế trừ khi người dùng yêu cầu.
3. Trước khi bấm `Lên lịch`, giữ chỗ với `node scripts/tiktok-draft.mjs reserve-post CODE BUNDLE DRAFT_ID SCHEDULED_AT`, dùng các giá trị từ `select schedule` (`DRAFT_ID` là `priorDraft`, dùng `-` nếu `null`; `SCHEDULED_AT` là `YYYY-MM-DDTHH:MM:00+07:00`). Nếu người dùng chỉ định mã, dùng `DRAFT_ID` là `-` và thêm `--explicit PRIOR_POST` với `priorPost` từ `select schedule --episode CODE`. Chỉ tiếp tục nếu lệnh trả `id`; giữ mã này để ghi kết quả. Nếu bộ ảnh đổi, dừng `invalid_bundle`; nếu nháp thay đổi hoặc đang được lưu, dừng `existing_draft`; nếu đã giữ chỗ đăng, dừng `existing_post`; nếu mốc lịch không hợp lệ hoặc không cách tập trước ít nhất 5 phút, dừng `schedule_unavailable`; lỗi khác dừng `unknown_ui`. Nếu chưa giữ chỗ, báo `schedule_blocked`.
4. Lấy trạng thái giao diện mới và đối chiếu lại đúng tài khoản, đúng editor, `Lên lịch`, đúng ngày giờ `scheduledAt` (`GMT+7`) và `Mọi người`. Bấm đúng nút `Lên lịch` một lần, không bấm theo vị trí đoán. Nếu có hộp thoại xác nhận, chỉ xác nhận khi nó nêu rõ đúng bài lên lịch với quyền xem và thời điểm khớp; nếu không, dừng. Sau giữ chỗ, chỉ ghi `schedule_not_clicked REASON` nếu chắc chắn chưa hề gửi thao tác bấm `Lên lịch`. Từ lúc đã gửi thao tác bấm hoặc không biết thao tác có được gửi hay không, ghi `schedule_uncertain post_unconfirmed` (hoặc `schedule_unconfirmed`) nếu chưa xác minh được kết quả. Không bấm lại.
5. Trong danh sách `Bài đăng` của TikTok Studio (`https://www.tiktok.com/tiktokstudio/content`), xác minh đúng bài mới với tiêu đề/mô tả khớp, trạng thái đã lên lịch đúng ngày giờ `scheduledAt` và quyền xem `Mọi người`. Không coi bản nháp biến mất hoặc toast chung là thành công.
   - Nếu quyền xem hiện khác, báo ngay trong phiên và ghi `schedule_uncertain privacy_unconfirmed`, không tự đổi quyền của bài đã tạo.
   - Nếu ngày/giờ lên lịch hiện khác hoặc không đọc được mốc lịch, báo ngay trong phiên và ghi `schedule_uncertain schedule_unconfirmed`.
   - Nếu đã xác minh đầy đủ, ghi `scheduled` (`node scripts/tiktok-draft.mjs record CODE scheduled - ATTEMPT_ID`), không sửa trạng thái tập; với tập chưa đánh dấu `published`, người dùng có thể xác nhận qua Telegram khi bài lên sóng (hoặc xác nhận trực tiếp).
   - Khi tiếp quản lượt cũ, đọc `.telegram/tiktok-draft/post-CODE` ở chế độ chỉ đọc: bốn dòng của lượt lên lịch là UUID, mã bộ ảnh, tiêu đề, `scheduledAt`. Đối chiếu bài trên TikTok với nội dung của đúng bộ ảnh và mốc lịch trong dấu gốc, không dùng lịch từ một lần `select` mới. Nếu bộ ảnh đã đổi và không xác định được nội dung gốc, không ghi `scheduled`.
   - Chỉ khi chưa có `.telegram/tiktok-draft/UUID.json` mới ghi kết quả cho đúng UUID. Nếu không chứng minh được chưa bấm hoặc đã lên lịch đúng, ghi `schedule_uncertain` với lý do phù hợp. Biên nhận hiện có không ghi đè được bằng CLI; nếu sau này có bằng chứng mới, báo chủ phiên để xử lý, giữ nguyên dấu và biên nhận. Không chạy lại thao tác lên lịch.

**Phục hồi trước khi bấm Lên lịch:** Chỉ khi chủ phiên trực tiếp xác nhận đúng tập, lượt cũ đã kết thúc, chưa hề gửi thao tác bấm `Lên lịch` và cho phép mở khóa, mới chạy `node scripts/tiktok-draft.mjs cancel-post CODE ATTEMPT_ID`. Lệnh yêu cầu biên nhận `schedule_not_clicked` (hoặc `private_not_clicked`) của đúng dấu; nếu chưa có biên nhận, chỉ ghi loại này khi có xác nhận chắc chắn như trên. Không suy ra chưa bấm chỉ vì danh sách chưa hiện bài. Lệnh lưu lại dấu cũ, không lên lịch; chạy lại từ `select schedule` khi người dùng yêu cầu. Không dùng lệnh này cho `schedule_uncertain` hay bài đã lên lịch/đã đăng.

## 4. Chỉ lưu bản nháp khi được yêu cầu

`node scripts/tiktok-draft.mjs reserve CODE BUNDLE` kiểm lại bộ ảnh và giữ chỗ. Chỉ tiếp tục nếu trả `id` và nút `Lưu bản nháp`/`Save draft` được xác định chắc, đang bật. Giữ `id` để ghi kết quả. Nếu không thể lưu, báo `draft_unavailable`; nếu tập đổi, báo `invalid_bundle`; nếu có dấu lần khác, báo `existing_draft` hoặc `existing_post`. Không tự sửa quyền hay trạng thái để vượt qua.

Bấm đúng `Lưu bản nháp` một lần. Chờ TikTok hiện mục `Bản nháp` và mục mới có tiêu đề khớp (hoặc mở lại danh sách bản nháp để xác minh mà không bấm lưu lại). Không coi cửa sổ đóng, toast chung hoặc nút bị mờ là thành công. Nếu thấy mục mới, ghi `saved`; nếu điều khiển bị gián đoạn, lỗi sau khi giữ chỗ hoặc chưa thấy mục mới, ghi `uncertain draft_unconfirmed`. Dù kết quả không rõ, không bấm lần hai, không bỏ dấu `attempt-CODE`. Nếu phiên bị ngắt trước khi ghi kết quả, lấy `attemptId` từ `select` với kết quả `existing_draft`, đối chiếu danh sách bản nháp và chỉ ghi kết quả cho dấu đó nếu chưa có file sự kiện; không mở lại luồng upload để xác minh. Muốn chạy lại một tập đã có dấu, cần người dùng kiểm bản nháp cũ và cho phép xử lý dấu riêng; bản nháp hết hạn hoặc bị xóa không tự mở khóa.

## 5. Báo Telegram và bàn giao

Dùng đúng **một** lệnh theo kết quả cuối; `CODE` là mã tập, hoặc `-` nếu chưa chọn được. `ATTEMPT_ID` là `id` của lượt giữ chỗ đang ghi kết quả, không lấy mã từ một lượt mới.

```sh
node scripts/tiktok-draft.mjs record CODE scheduled - ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE schedule_blocked REASON
node scripts/tiktok-draft.mjs record CODE schedule_not_clicked REASON ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE schedule_uncertain REASON ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE saved - ATTEMPT_ID
node scripts/tiktok-draft.mjs record CODE blocked REASON
node scripts/tiktok-draft.mjs record CODE uncertain draft_unconfirmed ATTEMPT_ID
```

`schedule_not_clicked` chỉ nhận `browser_unavailable`, `foreground_required`, `login_required`, `verification_required`, `privacy_unconfirmed`, `schedule_unavailable` hoặc `unknown_ui`. Không dùng `post_unconfirmed` hay `schedule_unconfirmed` cho trạng thái này.

`schedule_uncertain` nhận `post_unconfirmed`, `privacy_unconfirmed`, `schedule_unconfirmed` hoặc `unknown_ui`. Nếu chính màn hình đăng nhập/xác minh làm gián đoạn kiểm tra sau khi có thể đã bấm, dùng `schedule_uncertain login_required` hoặc `schedule_uncertain verification_required` để báo đúng lý do mà vẫn giữ chỗ.

**Mất phiên TikTok:** Trước khi giữ chỗ, ghi đúng một biên nhận `node scripts/tiktok-draft.mjs record CODE schedule_blocked login_required` (đổi lý do thành `verification_required` nếu TikTok yêu cầu CAPTCHA/2FA; dùng `blocked` thay `schedule_blocked` cho lượt chỉ lưu nháp). Nếu CDP lỗi, làm theo hướng dẫn đọc stdout và đối chiếu dấu giữ chỗ trong nhánh CDP trước khi ghi bất kỳ biên nhận nào. Sau khi giữ chỗ, dùng `schedule_not_clicked` chỉ khi chắc chắn chưa gửi thao tác bấm; nếu không chắc, dùng `schedule_uncertain`. Giữ `id` để kiểm bot đã gửi, không chạy lại hoặc ghi biên nhận trùng.

Không ghi `scheduled` hoặc `schedule_blocked` cho lượt xem trước thành công; chỉ báo trong phiên rằng chưa lên lịch. Khi cố ý chạy thử nhánh CDP và gặp yêu cầu đăng nhập/xác minh, vẫn ghi sự kiện mất phiên như trên.

Mã `REASON` trước khi giữ chỗ: `no_candidate`, `invalid_bundle`, `browser_unavailable`, `foreground_required`, `login_required`, `verification_required`, `photo_unavailable`, `upload_failed`, `saved_sound_unavailable`, `draft_unavailable`, `existing_draft`, `existing_post`, `privacy_unconfirmed`, `schedule_unavailable`, `unknown_ui`. Với UI đổi không nhận ra, không bấm đoán. Lệnh chỉ ghi sự kiện cục bộ. Nếu ghi lỗi, không gọi Telegram trực tiếp hay tạo UUID mới để bù; báo lỗi bàn giao trong phiên.

Bot hiện có sẽ báo private chat chủ bot. Tin `scheduled` ghi mã, tiêu đề tập, thời gian đã lên lịch và có nút **Đã đăng bài**: khi bài đã lên sóng trên TikTok (hoặc khi xác nhận hoàn tất), người dùng bấm nút để đánh dấu tập `published`. Tin lưu bản nháp, dừng hoặc chưa xác minh không có nút này. Agent không bấm thay. Dùng `id` lệnh trả về để kiểm biên nhận theo [tài liệu Telegram](../../../docs/telegram.md#thông-báo-tiktok). Có `message_id` thì báo Telegram đã xác nhận; chưa có thì báo đang chờ/chưa xác minh (kiểm `pm2 status buddhism-telegram` khi cần, không khởi chạy bot thứ hai hay xóa biên nhận). Kết thúc với mã tập, kết quả TikTok/thời gian lên lịch/quyền xem và kết quả Telegram; nhánh chỉ lưu phải nêu chưa đăng. Nếu có yêu cầu xác minh, báo bước người dùng cần tự làm, không đưa thông tin đăng nhập vào chat hoặc record.
