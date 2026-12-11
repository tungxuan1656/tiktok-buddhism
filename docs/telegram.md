# Telegram và PM2

Telegram không nhận đề bài, không mở agent và không đăng TikTok. Bot chỉ gửi về private chat trùng `TELEGRAM_USER_ID` và chỉ nhận lệnh từ chính user đó. Đặt `TELEGRAM_BOT_TOKEN` và `TELEGRAM_USER_ID` trong `.env` theo [mẫu](../.env.example), không commit hoặc nhắn khóa. Mở bot bằng account đã cấu hình.

- `/episodes` (hoặc `episodes`, không phân biệt hoa thường): xem mã, tên và trạng thái các tập chưa đăng (`draft`, `locked`, `ready_for_review`).
- `/get` (hoặc `get`) không kèm mã: chọn tập có số nhỏ nhất chưa ở trạng thái `published`. Nếu tập đó chưa có ảnh thành phẩm, bot báo chưa thể gửi và không chuyển sang tập sau. Nếu không còn tập nào chưa đăng, bot báo rõ.
- `get T37` (hoặc `/get T37`, không phân biệt hoa thường): gửi toàn bộ ảnh thành phẩm dưới dạng album ảnh (`sendMediaGroup`, tối đa 10 ảnh mỗi tin nhắn; nhóm 1 ảnh gửi qua `sendPhoto`; ảnh vượt 10 MB tự động gửi dưới dạng tệp tài liệu `document`), sau đó gửi tin nhắn nội dung tập để copy (chèn `artifact/episode.json.title` ở dòng đầu, xuống dòng liền rồi đến nguyên văn `artifact/episode.json.request`; bỏ qua việc chèn lặp nếu dòng đầu của `request` đã trùng `title` không phân biệt hoa thường, không ghép từ slide hay tự thêm hashtag. Nếu thiếu `request` hợp lệ, bot gửi ảnh và báo thiếu nội dung. Nếu quá giới hạn tin nhắn, bot chia đoạn không đổi nội dung; nếu phải gửi đoạn chỉ có khoảng trắng, bot gửi nguyên văn dưới dạng tệp `.txt`) kèm nút bấm `"Đã đăng bài"` gắn mã định danh bộ ảnh hiện tại khi tập chưa ở trạng thái `published`. Không gửi ảnh nháp hoặc gửi khi tập đang chỉnh. Tập cũ có thể đã đăng dù máy không còn đủ ảnh xác minh được.
- Tập mới chốt đủ ảnh: bot nhắn `T36: "Lắng Nghe" đã xong.` kèm nút bấm `"Xem nội dung"` (xác nhận thao tác bấm sớm rồi gửi bộ ảnh và nội dung như lệnh `get`, chỉ ghi nhận lệnh khi bắt đầu gửi), không tự gửi bộ ảnh. Nhấn nút `"Đã đăng bài"` ở tin nội dung sẽ đối chiếu đúng mã bộ ảnh dưới khóa tập rồi mới chuyển trạng thái sang `published` (chỉ nhận `callback_query` từ private chat trùng `TELEGRAM_USER_ID`; nút của bản cũ hoặc tập đang chỉnh/bị chặn sẽ trả lời từ chối an toàn mà không làm nghẽn hàng đợi. Nút `✓ Đã đăng bài` xác nhận thao tác trước đó, không cho biết trạng thái hiện tại). Lỗi API: ví dụ `T36: "Lắng Nghe" đang dừng ở ảnh 8 — IMG_HTTP_429.` Không báo hồi tố cho tập đã migrate.
- Bot gửi từng lượt có giãn cách tính sau khi lượt trước hoàn tất (nhóm ảnh `sendMediaGroup` giãn cách tỷ lệ theo số ảnh). Với lượt gửi ảnh/nội dung bị 429, nếu thời gian chờ hợp lệ đến 60 giây thì bot thử lại đúng lượt đó tối đa hai lần. Nếu xác nhận nút `Xem nội dung` bị 429, bot giữ lệnh chờ và tôn trọng `retry_after` trước khi thử lại. Nếu vẫn không gửi được, bot ghi log chẩn đoán an toàn, dừng bộ ảnh và báo số phần đã được Telegram xác nhận nếu có thể gửi thông báo an toàn; không tự lặp POST chưa rõ. Kiểm tra chat trước khi dùng lại `get`. Bot ghi nhận lệnh có phản hồi và thông báo tự động ngay trước POST đầu tiên. Nếu chưa gửi được do đang chờ hoặc đang tắt, lệnh vẫn còn chờ và bot không xử lý lệnh sau vượt qua nó. Nếu POST đã bắt đầu, bot không phát lại lệnh khi khởi động lại. Với thông báo tự động bị Telegram từ chối bằng 429, bot lưu hạn thử lại trong SQLite thay vì chờ và gửi lại ngay trong lượt đó. Biên nhận và offset ở `.telegram/delivery.sqlite`, không có outbox sao ảnh hay kịch bản.

## Thông báo TikTok

Bot quét `.telegram/tiktok-draft/` mỗi lượt `scan`, độc lập với cache tập. Mỗi lượt thử gửi tối đa ba thông báo TikTok để bot vẫn nhận lệnh khi có thông báo tồn đọng. Dùng [`/skill:tiktok-schedule`](../.agents/skills/tiktok-schedule/SKILL.md) trong phiên agent, không phải lệnh Telegram. Chỉ thông báo lên lịch thành công (`scheduled`, hoặc thông báo `private_posted` cũ) có nút **Đã đăng bài**. Sau khi bài lên sóng trên TikTok, chủ bot bấm nút để chuyển tập sang `published`. Nút đối chiếu đúng bộ thành phẩm đã lên lịch; nếu tập đã đổi, nút cũ không dùng được. Bot không tự đăng hay đổi quyền xem trên TikTok.

Lệnh `node scripts/tiktok-draft.mjs record` ghi nguyên tử một file `<uuid>.json` vào thư mục `0700`. Ví dụ thông báo lưu bản nháp:

```json
{"code":"T48","status":"saved","reason":null}
```

Luồng lên lịch dùng `scheduled`, `schedule_uncertain`, `schedule_not_clicked` hoặc `schedule_blocked` (vẫn hỗ trợ đọc/xử lý bản ghi `private_posted`, `private_uncertain`, `private_not_clicked`, `private_blocked` cũ); luồng chỉ lưu dùng `saved`, `uncertain` hoặc `blocked`. Thành công yêu cầu mã tập và `reason: null`; các trạng thái khác cần lý do trong [skill](../.agents/skills/tiktok-schedule/SKILL.md#5-báo-telegram-và-bàn-giao). Chỉ `blocked`, `schedule_blocked` và `private_blocked` có thể không có mã tập vì chưa giữ chỗ. Kết quả sau giữ chỗ phải truyền đúng UUID của dấu (`post-CODE` hoặc `attempt-CODE`), không ghi đè kết quả đã có. `scheduled` lấy `bundle`, `title` và `scheduledAt` từ dấu giữ chỗ để gắn nút với đúng phiên bản và ghi rõ mốc lịch trong tin nhắn. Tập đã xác nhận `scheduled` với đúng bộ ảnh vẫn giữ trạng thái `ready_for_review` cho đến khi chủ bot bấm **Đã đăng bài**, nhưng `select schedule` sẽ bỏ qua tập đó để chọn tập kế tiếp và giữ mốc `lastScheduledAt` tính khoảng cách tối thiểu 5 phút.

Chỉ dùng lại nháp đã ghi `saved` và có mã bộ ảnh khớp với bản hiện tại. Nháp cũ thiếu mã bộ ảnh, nháp khác phiên bản hoặc lượt lưu chưa xác nhận không được tự dùng lại hay xóa. Nếu chắc chắn chưa bấm `Lên lịch` (hoặc `Đăng`), ghi `schedule_not_clicked` (hoặc `private_not_clicked`) với UUID giữ chỗ. Chỉ sau khi chủ phiên xác nhận, `cancel-post` mới lưu trữ dấu giữ chỗ đó để có thể chạy lượt mới. Dấu của `schedule_uncertain`, `scheduled`, `private_uncertain` và `private_posted` không được mở theo cách này; file sự kiện vẫn được giữ.

Bot bỏ qua tên file, JSON sai dạng, lý do ngoài danh sách cho phép và symlink; chỉ gửi nội dung dựng từ giá trị đã kiểm tra. Biên nhận `tiktok-draft:<uuid>` ngăn gửi lại mù sau restart; nếu kết quả gửi Telegram chưa rõ, kiểm tra chat thủ công.

Có thể kiểm tra xác nhận bằng SQLite chỉ đọc (không mở/chạy SQL ghi):

```sh
sqlite3 -readonly .telegram/delivery.sqlite "SELECT key, message_id, retry_at FROM notices WHERE key = 'tiktok-draft:<uuid>';"
```

`message_id` là xác nhận Telegram trả về. `NULL`/reserved **không phải** xác nhận; kiểm tra private chat của chủ bot trước khi kết luận. Không xóa biên nhận để ép gửi lại khi kết quả chưa rõ.

Chạy `npm run check` để kiểm cấu hình và ImageMagick cục bộ (không gọi mạng). Bot tạo `.telegram` với quyền `0700`; thư mục cũ phải được đặt quyền riêng trước khi khởi động (`chmod 700 .telegram`). Chạy `npm run service:start` để khởi động một instance qua `ecosystem.config.cjs`.

Khi nâng cấp từ bản bridge cũ, chạy `pm2 delete buddhism-telegram` một lần trước `npm run service:start` để PM2 đăng ký lại đúng entry point; chỉ restart có thể giữ đường dẫn cũ `bridge/main.ts`. Lệnh `pm2 delete` chỉ xóa đăng ký PM2: giữ nguyên `.telegram` và `delivery.sqlite`. Nếu dùng PM2 để tự khởi động sau reboot, chạy `pm2 save` sau khi kiểm bot mới đã chạy.

Log nằm ở thư mục mặc định của PM2, không nằm trong `.telegram`. Kiểm với `pm2 status buddhism-telegram` và tìm dòng `Telegram delivery bot started.` trong `pm2 logs buddhism-telegram --lines 20 --nostream`; không chạy thêm bot trực tiếp cùng token. Bot tắt không cản agent sản xuất.

Offset hết hạn sau 5 ngày kể từ lúc nhận update cuối đã xử lý, trước khi Telegram có thể đổi dãy ID. Offset từ bản cũ không có thời điểm, nên bot thăm dò hàng đợi mà không xác nhận update nào. Nếu log báo `Telegram legacy cursor conflicts with pending updates`, có update ID thấp hơn offset cũ và bot không thể biết đó là lệnh đã xử lý hay ID mới. Kiểm tra chat trước. Nếu chắc chắn các lệnh còn chờ đều cần chạy, dừng bot rồi đặt lại riêng offset với `sqlite3 .telegram/delivery.sqlite 'DELETE FROM cursor WHERE id = 1;'` và khởi động lại; không xóa bảng `notices`. Nếu không chắc, để update cũ hết hạn (Telegram giữ tối đa 24 giờ) rồi gửi lại lệnh cần dùng.
