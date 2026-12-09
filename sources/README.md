# Kho nguồn nội dung (`sources/`)

Thư mục này lưu **bản văn bản nguồn đã chỉnh trang và chuẩn hóa** theo từng đầu sách/nguồn, tách biệt với bản đóng băng trong từng tập `episodes/Tn/`.

- **Vai trò của `sources/`**: Nguồn gốc sạch, thống nhất định dạng, dễ tra cứu, đối chiếu bài đã làm/chưa làm và tái sử dụng về sau.
- **Vai trò của `episodes/Tn/`**: Bản chụp đóng băng (`source.txt` + `artifact/episode.json`) tại thời điểm xuất ảnh để giữ nguyên tính toàn vẹn của `validate`, chỉ số `source_start`/`source_end`, mã băm `sha256` và nội dung gửi Telegram. Không xóa bản trong `episodes/`.

## Quy ước tổ chức

- Mỗi đầu sách/nguồn là một thư mục con đặt tên `kebab-case` không dấu (tránh lỗi chuẩn hóa Unicode NFD/NFC trên macOS và Git).
- Bên trong mỗi thư mục nguồn có một tệp `README.md` ghi tên tiếng Việt đầy đủ và bảng mục lục đối chiếu từng bài với mã tập `Tn`.
- Các bài nguồn lưu dạng `.txt` thuần, không lẫn cú pháp Markdown, có thể nạp trực tiếp vào `/new-episode` bằng lệnh `node scripts/episode-tools.mjs new --source-file sources/<nguồn>/<tệp>.txt` và dùng làm nguyên văn `request`.
- Không cấp mã tập sẵn trong `sources/`: toàn kênh dùng chung một chuỗi mã `Tn` do `scripts/episode-tools.mjs` cấp khi dựng tập, sau đó cập nhật ngược mã `Tn` và trạng thái vào cột `Tập` trong `sources/<nguồn>/README.md`.

## Danh mục nguồn

| Nguồn | Thư mục | Số bài | Tiến độ |
| --- | --- | --- | --- |
| Lời Phật dạy trong kinh tạng Nikaya – Tập 1 | [`loi-phat-day-trong-kinh-tang-nikaya-tap-1/`](loi-phat-day-trong-kinh-tang-nikaya-tap-1/README.md) | 93 | 93/93 tập |
| Lời Phật dạy trong kinh tạng Nikaya – Tập 2 | [`loi-phat-day-trong-kinh-tang-nikaya-tap-2/`](loi-phat-day-trong-kinh-tang-nikaya-tap-2/README.md) | 99 | 0/99 tập |
| Kinh Tri Ân (Kinh Tăng Chi Bộ) | [`kinh-tri-an/`](kinh-tri-an/README.md) | 1 | 0/1 tập |
