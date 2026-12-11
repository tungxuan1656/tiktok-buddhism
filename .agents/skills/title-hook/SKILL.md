---
name: title-hook
description: >-
  Đặt câu hỏi, câu dẫn hoặc tiêu đề mộc làm title và chữ trang bìa cho tập
  slide Phật giáo theo đúng ý kinh, giữ ranh giới giữa Kinh gốc và Lời bàn,
  không đánh tráo khái niệm, không cố làm hook với bài bình lặng và giữ giọng
  tiếng Việt tự nhiên như người viết. Dùng khi gọi /title-hook, khi chọn
  title/bìa cho tập mới, hoặc khi sửa bìa tập cũ.
---

# Đặt tiêu đề và câu dẫn trang bìa (`title-hook`)

Soạn `title` (điền vào ô Tiêu đề của TikTok, tối đa 90 ký tự) và chữ trên trang bìa (`role: "cover"`) sao cho người lướt TikTok hiểu ngay vấn đề và muốn đọc tiếp, nhưng giữ trọn sự trung thực với kinh gốc và giọng tiếng Việt tự nhiên, điềm đạm của người thật.

## 1. Phạm vi áp dụng và ranh giới bắt buộc

- Chỉ áp dụng cho `episode.title` và chữ trang bìa (`slides[0].text` với `role: "cover"`).
- Tuyệt đối không dùng skill này để sửa, rút gọn hay diễn đạt lại phần kinh văn nguyên văn (`quote`), phần `LỜI BÀN` hay `request` của người dùng.
- Đối chiếu [biên tập](../../../docs/editorial.md) khi gắn vào kịch bản tập.

## 2. Năm hàng rào Chánh pháp (bất di bất dịch)

1. **Đọc trọn văn bản nguồn trước khi viết và tách rạch ròi Kinh gốc với Lời bàn.**
   - Không đặt tiêu đề chỉ dựa vào tên tệp, vài dòng đầu hay trí nhớ về bài kinh khác.
   - Hễ tiêu đề dùng chủ ngữ `Đức Phật dạy...`, `Thế Tôn nói...`, `Theo Đức Phật...` thì **100% ý trong tiêu đề phải nằm trực tiếp trong phần Kinh gốc (`quote`)**, tuyệt đối không trộn ý diễn giải từ phần `LỜI BÀN` (ví dụ: nếu Kinh chỉ nói về nụ cười đúng pháp còn `LỜI BÀN` mới bàn sang chuyện "giải trí", không được viết "Đức Phật dạy cách giải trí").
2. **Đúng 100% ý kinh và giữ chặt rào chắn đối tượng lời dạy.**
   - Phân biệt rõ lời dạy trong kinh dành cho **Tỳ kheo / người xuất gia**, cho **cư sĩ tại gia**, hay cho **mọi người**.
   - Không lược bỏ chữ `người xuất gia` hoặc `Tỳ kheo` chỉ để câu nghe gần gũi hơn mà khiến số đông cư sĩ hiểu lầm đạo Phật cực đoan (cấm cười đùa, cấm giao tiếp đời thường).
   - Mọi câu hỏi hoặc câu dẫn trên bìa phải được chính phần kinh bên trong trả lời trực tiếp, không suy diễn hệ quả ngoài văn bản.
3. **Không đánh tráo khái niệm và không làm trượt tầng nghĩa thuật ngữ.**
   - Không biến lời dạy tu tập, giữ giới, xả ly thành mẹo làm giàu, thu hút tài lộc, thành công sự nghiệp hay công thức tâm lý đại chúng.
   - Không biến thí dụ, ẩn dụ (`simile`) thành sự kiện lịch sử có thật.
   - Không biến lời dạy có điều kiện thành lời hứa tuyệt đối kiểu cầu may hay đổi vận.
   - Không gán lời Tỳ kheo, cư sĩ hay tác giả sách thành lời Đức Phật.
   - Chỉ thay cụm thuật ngữ kinh điển cứng nhắc bằng từ ngữ đời thường khi cách nói mới vẫn giữ nguyên bản chất và rào chắn ngữ cảnh (ví dụ dùng `người xuất gia` thay cho `trong giới luật bậc Thánh` khi không làm sai ý). Giữ nguyên thuật ngữ chuyên môn nếu thay đi sẽ làm trượt nghĩa (như `Sơ thiền`, `Tỳ kheo`, `hoàn tục`, `đoạn tận` trong định học).
4. **Được phép bỏ hook với bài nội dung đều đều hoặc thuần liệt kê.**
   - Nhiều đoạn kinh mang tính liệt kê pháp số, tụng đọc hoặc thuần định học, không có nút thắt kịch tính hay câu hỏi đời sống tự nhiên.
   - Tuyệt đối không cố gồng tạo tò mò hay bẻ cong câu chuyện để kiếm hook; hãy chọn **Tiêu đề mộc** (nêu thẳng, gọn, trung thực chủ đề bài kinh hoặc giữ tên gốc nếu đã rõ).
5. **Không đặt câu hỏi kích động phán xét, chia rẽ hay khẩu nghiệp.**
   - Với các đề tài nhạy cảm (`hoàn tục`, `giới luật Tăng đoàn`, `tội lỗi`, `người nữ`, `ngoại đạo`, `phạm giới`), tránh lối đặt câu hỏi giật gân hoặc gài thế đối đầu dễ kéo bình luận công kích chư Tăng, chê bai tôn giáo khác hay tranh cãi hệ phái.

## 3. Chọn đúng kiểu tiêu đề theo tính chất bài

Sau khi đọc trọn phần Kinh gốc, xếp bài vào một trong ba nhóm:

### Nhóm A: Có câu hỏi đời sống hoặc tình huống ứng xử rõ ràng
Phù hợp với các bài về hiếu đạo, gia đình, lời nói, sân hận, chọn bạn, xử lý lời chửi mắng, giữ tài sản, đối diện mất mát.
- **Cách đặt:** Một câu hỏi trực tiếp, ngắn gọn, chạm đúng điều người bình thường cũng từng băn khoăn, giữ đúng đối tượng lời dạy.
- **Ví dụ đạt:**
  - `Theo Đức Phật, con cái nên làm gì để báo hiếu cha mẹ?`
  - `Bị người khác mắng chửi, Đức Phật phản ứng thế nào?`
  - `Đức Phật dạy người xuất gia nên giữ nụ cười thế nào cho đúng pháp?`

### Nhóm B: Có tình huống bất ngờ, đối đáp hoặc thí dụ giàu hình ảnh
Phù hợp với các tích truyện có mở nút, câu trả lời ngược lẽ thường, hoặc thí dụ so sánh rõ hình ảnh.
- **Cách đặt:** Câu dẫn nêu đúng tình huống mở đầu hoặc hình ảnh thí dụ có thật trong phần kinh; giữ đúng danh phận thí dụ nếu đó là `simile`.
- **Ví dụ đạt:**
  - `Khi một Tỳ kheo muốn hoàn tục, Đức Phật đã nói gì?`
  - `Vì sao Đức Phật kể ví dụ con mèo nuốt chuột để nhắc các Tỳ kheo?`
  - `Ví dụ con rùa rút mai và lời Phật dạy về việc giữ tâm`

### Nhóm C: Nội dung bình lặng, thuần giáo lý, liệt kê pháp số
Phù hợp với các đoạn kệ ngắn, liệt kê danh mục pháp, định học thuần túy, hoặc bài vốn không có nút thắt tự nhiên.
- **Cách đặt:** Dùng **Tiêu đề mộc**, không cố tạo câu hỏi gượng gạo; nêu thẳng chủ đề một cách sáng rõ, bình dị.
- **Ví dụ đạt:**
  - `Bốn hạng người có lỗi và không lỗi nơi thân, khẩu, ý theo lời Phật dạy`
  - `Sáu pháp cần đoạn tận để đạt được Sơ thiền`
  - `Năm điều người cư sĩ nên quán chiếu mỗi ngày`

## 4. Quy trình 5 bước và bộ lọc giọng người thật

1. **Tóm trục thật của phần Kinh gốc (`quote`):** Xác định trong 1 câu: ai nói, nói với ai (Tỳ kheo, cư sĩ hay mọi người), dạng chuyện kể hay thí dụ hay liệt kê pháp, và ý cốt lõi đoạn kinh thực sự giải đáp.
2. **Chọn nhóm A, B hay C:** Nếu thấy phải bẻ ý, thêm kịch tính hoặc mượn ý từ `LỜI BÀN` mới ra được câu hỏi, chuyển ngay sang Nhóm C (Tiêu đề mộc) hoặc bám sát lại đúng ý kinh.
3. **Viết nháp 2 đến 3 phương án ngắn:**
   - Mục tiêu **8 đến 15 chữ**, tối đa khoảng 18 chữ khi cần đủ rào chắn ngữ cảnh, và **bắt buộc không quá 90 ký tự** (giới hạn ô Tiêu đề của TikTok Studio).
   - Kiểm tra 4 câu gác cổng cho từng phương án:
     1. Đọc hết phần Kinh gốc có trả lời trọn vẹn câu này mà không phải mượn ý từ `LỜI BÀN` không?
     2. Có giữ đúng đối tượng lời dạy (người xuất gia, cư sĩ hay mọi người) không?
     3. Có đánh tráo khái niệm, biến thí dụ thành chuyện thật hay dễ kích thích bình luận phán xét không?
     4. Đọc to lên một hơi có nghe thuận miệng như lời người bình thường kể lại không?
4. **Lọc sạch dấu vết viết kiểu AI và giọng câu kéo:**
   Viết thẳng điều cụ thể cho một người đọc cụ thể, bỏ hết khung câu làm màu. Loại bỏ ngay các lỗi sau:
   - **Công thức đối lập làm màu ("không phải X, mà là Y"):** tránh kiểu `Báo hiếu không phải cho tiền, mà là...`, `không chỉ X, mà còn Y`, trừ khi chính câu kinh dùng đúng đối lập đó.
   - **Câu cụt hai nhịp tạo kịch tính giả:** tránh kiểu `Một câu nói. Cả đời tỉnh thức.`, `Ngắn gọn. Nhưng khiến ai cũng lặng người.`
   - **Mở đầu tỏ vẻ sâu sắc hoặc rào đón:** tránh `Sự thật ít ai biết về...`, `Điều cốt lõi thực sự của...`, `Bí mật đằng sau...`, `Đây là điều bạn cần biết...`, `Thật lòng mà nói...`.
   - **Ép liệt kê ba vế cho kêu:** không gom thành bộ ba từ ngữ khi kinh không chia ba.
   - **Dấu gạch ngang làm nhịp nối:** không dùng `—` hoặc `–` để nối vế làm điệu; viết một câu liền mạch hoặc dùng dấu phẩy, dấu hai chấm tự nhiên.
   - **Từ phô trương, giật gân, giọng bán hàng hoặc thúc ép cảm xúc:** tránh `chấn động`, `thức tỉnh`, `đắt giá`, `xương máu`, `chìa khóa vàng`, `chữa lành`, `sốc`, `không thể bỏ qua`, `99% người hiểu sai`, `Đọc mà rơi nước mắt`, `Bạn đã làm đúng chưa?`, `Ai cũng nên biết một lần trong đời`.
   - **Định dạng trang trí:** không viết hoa toàn bộ (`ALL CAPS`), không emoji, không mũi tên trang trí, không chèn mã tập (`Tn`) hay hashtag.
   - **Giọng văn:** điềm đạm, tôn kính, khách quan như một người vừa đọc xong đoạn kinh hay và kể lại mộc mạc cho người thân nghe; không thêm ý kiến cá nhân hay đùa cợt.
5. **Chốt và đồng bộ với tập slide và TikTok:**
   - Gán câu đã chốt cho `episode.title` và làm chữ duy nhất trên trang bìa (`slides[0].text`, `role: "cover"`), trừ khi người dùng chỉ định nguyên văn tiêu đề khác.
   - Mặc định **không vẽ dòng nguồn trích sách** (`Trích sách: ...`) lên ảnh bìa; phần nguồn trích sách nằm nguyên trong mô tả TikTok (`request`).
   - Khi đăng TikTok: ô Tiêu đề dùng `episode.title`, ô Mô tả dùng nguyên bản `request` (tên gốc, trích sách, hashtag, kinh gốc và phần `LỜI BÀN` nếu có).

## 5. Ví dụ đối chiếu Nháp lỗi và Bản đạt

| Dạng lỗi | Tránh viết | Viết lại đạt chuẩn |
|---|---|---|
| Gán ý `LỜI BÀN` vào miệng Đức Phật | `Đức Phật dạy người xuất gia nên vui cười và giải trí thế nào?` | `Đức Phật dạy người xuất gia nên giữ nụ cười thế nào cho đúng pháp?` |
| Bỏ rào chắn đối tượng làm lời Phật nghe cực đoan | `Vì sao Đức Phật nói ca hát là khóc than, nhảy múa là điên loạn?` | `Đức Phật dạy người xuất gia thế nào về chuyện ca hát và nhảy múa?` |
| Giật tít, kiểu AI "không phải X mà là Y" | `Báo hiếu không phải cho tiền, mà là bí mật ít ai biết này` | `Theo Đức Phật, con cái nên làm gì để báo hiếu cha mẹ?` |
| Đánh tráo khái niệm sang mẹo làm giàu | `3 bí quyết quản lý tài chính của Đức Phật giúp nhanh giàu` | `Đức Phật khuyên người cư sĩ chia thu nhập thế nào cho hợp lý?` |
| Biến thí dụ thành chuyện có thật | `Chuyện có thật về con rùa thoát chó rừng nhờ lời Phật` | `Ví dụ con rùa rút mai và lời Phật dạy về việc giữ tâm` |
| Gượng làm hook cho bài liệt kê thuần túy | `Đừng bỏ qua 6 thứ phá hỏng tâm bạn mỗi ngày!` | `Sáu pháp cần đoạn tận để đạt được Sơ thiền` |
| Câu hỏi kích động tranh cãi, giật gân | `Sốc: Đức Phật cho phép đệ tử bỏ tu về lấy vợ?` | `Khi một Tỳ kheo muốn hoàn tục, Đức Phật đã nói gì?` |

## 6. Cách trả kết quả

- **Khi người dùng gọi trực tiếp `/title-hook`:** Trả về 1 phương án đề xuất tốt nhất (ghi ngắn gọn thuộc Nhóm A, B hay C) và tối đa 1 đến 2 phương án dự phòng nếu có góc diễn đạt khác cũng đúng kinh và tự nhiên. Nếu bài nên để Tiêu đề mộc, nói thẳng lý do. Không chép lại toàn bộ bảng kiểm.
- **Khi chạy tích hợp trong `/new-episode` hoặc `/edit-episode`:** Chọn thẳng 1 phương án chắc tay nhất để điền `title` và trang bìa (`cover`), không dừng hỏi lại trừ khi văn bản nguồn chưa rõ ý hoặc người dùng đã yêu cầu giữ nguyên tiêu đề cũ.
