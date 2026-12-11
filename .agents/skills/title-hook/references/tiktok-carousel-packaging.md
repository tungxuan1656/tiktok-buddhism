# Đóng gói Carousel TikTok Phật giáo (Bìa → Trang 2 → Thông tin bài đăng)

Tiêu đề tốt chỉ phát huy tác dụng khi phối hợp trơn tru với **tranh bìa**, **nhịp vuốt sang Trang 2** và **lớp thông tin bài đăng TikTok** — đồng thời tuân thủ tuyệt đối quy chuẩn [biên tập](../../../../docs/editorial.md), [phong cách](../../../../docs/visual-style.md), [quy trình](../../../../docs/workflow.md) và [lên lịch TikTok](../../tiktok-schedule/SKILL.md).

## 1. Kiến trúc các điểm chạm nối tiếp của một bài ảnh trượt

Không gộp tất cả vào một "trang bìa 3 lớp" kiểu video có giọng đọc. Với ảnh trượt tĩnh trên TikTok, luồng tiếp nhận diễn ra qua các điểm chạm nối tiếp:

`Bìa (chữ bìa + tranh bìa) → Trang 2 (xác nhận tuyến chuyện) → Các trang Kinh kế tiếp → Trang kết (nếu có theo quy trình) | Song song: Lớp thông tin bài đăng (Title + Mô tả)`

### Điểm chạm 1: Bìa (Chữ bìa + Tranh bìa)
Trang bìa là ranh giới đầu tiên quyết định người lướt có dừng lại chọn vuốt hay bỏ qua. Kiểm trang bìa bằng **phép thử che chữ / che tranh** (tắt âm thanh, nhìn thu nhỏ như màn hình điện thoại):
- **Che tranh, chỉ đọc chữ:** Người đọc có hiểu ngay bài nói về chủ đề gì, đúng đối tượng và không có rủi ro hiểu lệch không?
- **Che chữ, chỉ nhìn tranh:** Tranh có một điểm bám thị giác gọn, thanh tịnh, gợi đúng vật thể/cảnh của riêng tập đó không (không bắt tranh tự giảng nghĩa kinh, nhưng tránh mọi tập đều vẽ một dáng tĩnh giống hệt nhau khi tập có hình ảnh đặc trưng như dây đàn, cụm bọt nước, con voi, chiếc đèn dầu)?
- **Ghép cả chữ và tranh:** Hai yếu tố có ăn khớp và **không nảy sinh cách hiểu sai thứ hai** không?

**Lưu ý khi chọn hình ảnh bìa (`slides[0].scene`):**
- Tư duy khung hình có sức sống (`click-to-unpause`): có thể chọn khoảnh khắc/vật thể đúng nguồn đang ở thế tự nhiên (dòng bọt nước đang trôi trên sông, tay chỉnh dây đàn trong minh họa thí dụ), nhưng không giả hiệu ứng chuyển động kiểu video, không thêm vật phụ thừa.
- Trung thực tuyệt đối với chi tiết nguồn:
  - `T88` (*Người mù sờ voi*): minh họa tiết chế cảnh nhiều người chạm vào các bộ phận khác nhau của voi, không mặc định vẽ họ "nhắm mắt" thay cho đặc điểm người mù.
  - `T73` (*Con mèo rình chuột*): bản trích ghi `đống rác`; nếu muốn giữ hình ảnh sạch thoáng thì lược bớt vật phụ, không tự đổi thành `đống lá`.
  - `T80` (*Dây đàn tỳ bà*): không vẽ Đức Phật đang cầm đàn gảy như một sự kiện lịch sử.
  - `T86` (*Cành lá ở Jetavana*): vẽ cành lá biểu trưng, tuyệt đối không vẽ hành động tiêu hủy thân/tâm.
- **Bố cục và vùng an toàn UI:** Tuân thủ [phong cách](../../../../docs/visual-style.md) (bố cục linh hoạt theo nội dung, nền giấy gần trắng thoáng, chữ không chân nét tròn mềm màu nâu sẫm `#4B2F1E`, khung 3:4 1080 × 1440). Không áp khung cứng kiểu "đáy cố định 22%" hay "chữ luôn nằm trên"; thay vào đó kiểm tra thực tế ở bước duyệt ảnh để chữ và chủ thể chính không bị mép dưới hay cụm nút bên phải của giao diện TikTok che khuất. Không mang font native của TikTok hay khung 9:16 của video vào bộ slide.

### Điểm chạm 2: Trang 2 và nhịp đọc nguyên văn (`verbatim`)
Sau khi dừng ở bìa, **quyết định có vuốt tiếp hay thoát ra sau Trang 2** là ranh giới giữ chân thứ hai.
- Nhiệm vụ của Trang 2 là **xác nhận ngay cho người đọc thấy bài đang đi đúng tuyến chuyện/chủ đề mà bìa đã hứa**, đúng thứ tự nguyên văn.
- Ba dạng tụt giữ chân thường gặp ở bài trượt ảnh:
  1. *Bìa yếu hoặc lệch hứa:* người xem không muốn vuốt từ Trang 1.
  2. *Giữa bài đều đều / lặp cảnh:* nhiều trang liên tiếp nhìn giống hệt nhau.
  3. *Đáp án đến muộn:* câu trả lời nằm gần cuối bài (như `T80` đáp án nằm ở trang 9).
- **Cách xử lý giữ nguyên 100% `verbatim` (không phá vỡ nguyên văn kinh):**
  - Mỗi slide giữ một mạch ý và một cảnh chính theo [biên tập](../../../../docs/editorial.md).
  - Trong phần kinh có câu lặp, tạo nhịp thị giác bằng điểm ngắt câu tự nhiên và thay đổi điểm nhìn minh họa nhẹ nhàng.
  - Khi câu mở bối cảnh ngắn (`Một thời, Thế Tôn...`) đứng cùng câu mở chuyện tiếp theo vẫn đủ thoáng, hợp mạch ý và dễ đọc trên điện thoại, có thể cân nhắc gộp theo quy tắc rà gộp của [biên tập](../../../../docs/editorial.md) — nhưng **không ép gộp máy móc** khi gộp làm chữ quá dày hoặc trộn hai vai trò trang khác nhau (ví dụ ở `T86`, gộp trang 2 và trang 3 thành 71 tiếng và gộp cả lời mở lẫn phần liệt kê năm uẩn làm trang bị nặng, nên giữ tách), và không gọi mọi bài có đáp án nằm sau là lỗi cần gộp.
  - **Tuyệt đối không** đảo thứ tự câu kinh, không cắt câu dẫn bắt buộc của kinh, không chèn thêm câu re-hook, trang tóm tắt tự viết, CTA hay cliffhanger ngoài nguồn.
  - **Không áp số trang mặc định:** Luôn tuân theo [biên tập](../../../../docs/editorial.md) (chia trang theo mạch ý và độ dễ đọc, không bóp chữ để ép số trang ngắn; mốc rà gộp lại là trên 25 trang, trần là 35 ảnh).
- **Trang `LỜI BÀN` và trang kết:** Thực hiện theo đúng quy chuẩn hiện hành trong [biên tập](../../../../docs/editorial.md) và [quy trình](../../../../docs/workflow.md) (mặc định chỉ vẽ `quote` và gắn ảnh cố định `references/closing-commentary.jpg` khi nguồn có `LỜI BÀN`, đồng thời tôn trọng ngoại lệ khi người dùng yêu cầu vẽ lời bàn hoặc cung cấp nội dung `closing` riêng).

### Điểm chạm 3: Lớp thông tin bài đăng TikTok (`Title` và `Mô tả`)
- **Ô Tiêu đề (`Title`):** Điền `episode.title` (≤ 90 ký tự). Nếu người dùng chốt nguyên văn trường nào thì giữ trường đó; khi agent tự đề xuất, mặc định dùng chung câu với chữ trang bìa và chỉ tách khi đạt đủ 3 điều kiện trong [SKILL.md](../SKILL.md). Dòng nguồn trích sách (nếu người dùng yêu cầu in lên ảnh bìa) chỉ thuộc ảnh bìa, không gộp vào `episode.title`.
- **Ô Mô tả (`Description`):** Dán nguyên văn `request` (giữ nguyên thứ tự đoạn, nguồn trích sách, Kinh gốc, phần `LỜI BÀN` và hashtag **nếu đã có** trong `request`), không chèn lặp `title` lên đầu ô mô tả. Không hardcode một con số độ dài mô tả rồi tự cắt chữ; thực hiện theo đúng cổng kiểm bộ đếm thực tế của editor trong [tiktok-schedule](../../tiktok-schedule/SKILL.md).
- **Từ khóa tìm kiếm (SEO) tự nhiên:** Chọn một thuật ngữ hoặc tình huống đúng sự thật (như `năm uẩn`, `tàm và quý`, `Tứ niệm xứ`, `Sơ thiền`, `tinh tấn`) xuất hiện tự nhiên trong `episode.title` và chữ bìa nếu phù hợp. Không sửa `request` hay tự nhồi thêm hashtag để làm SEO, không cam kết cơ chế OCR/chỉ mục nội bộ của nền tảng, và không đem quy tắc âm thanh/giọng nói video sang ảnh tĩnh.

## 2. Nguyên tắc đọc số liệu và thử nghiệm trung thực

1. **Không gán số liệu video chưa được kiểm chứng sang Photo Mode:** TikTok không công bố kích thước nhóm thử nghiệm hay ngưỡng tỷ lệ xem hết cho ảnh trượt; các mốc như tỷ lệ hoàn thành theo giây hay vòng lặp `>100%` thuộc kinh nghiệm video ngắn, không đem làm luật cứng cho ảnh tự vuốt.
2. **Hiểu đúng ý nghĩa tín hiệu:**
   - **Lưu (`Save`):** người xem muốn giữ lại để đọc lại sau. Không chỉ danh sách mới tạo lượt lưu — một câu trích đắt đứng độc lập hoặc một tiêu đề mộc đúng từ khóa cũng có giá trị lưu trữ cao.
   - **Chia sẻ (`Share`):** người xem thấy đoạn kinh hữu ích và muốn gửi cho người thân, bạn bè (không bao giờ dùng lời xin tương tác kiểu `like và share`, `follow để xem tiếp`).
   - **Hoàn thành / Thời gian đọc:** người xem đọc trọn mạch ý mà không bỏ dở sớm.
3. **Cách đánh giá và thử nghiệm biên tập an toàn:**
   - **Thử trước khi vẽ (A/B biên tập nhẹ):** So sánh 2 phương án chữ bìa trên khung thu nhỏ và tự hỏi: *"Nhìn lướt 2 giây, người đọc sẽ nghĩ bài này nói gì và vì sao họ vuốt sang trang 2?"*.
   - **Đọc analytics có kỷ luật:** Khi TikTok Studio hiển thị số liệu, đối chiếu `saves/views`, `shares/views`, thời gian đọc hoặc độ sâu hoàn thành theo đúng chỉ số Studio cung cấp; cố định cùng cửa sổ thời gian đo, so sánh giữa các bài cùng nhóm đề tài/độ dài và ghi chú rõ thay đổi bìa/trang 2. Không suy luận nhân quả từ một vài bài đơn lẻ.
   - **Ranh giới thao tác tài khoản:** Không tự tạo bài trùng để A/B, không tự đăng, không tự xóa hay đổi quyền xem/lưu trữ bài đã đăng (tuân thủ nghiêm `AGENTS.md` và `tiktok-schedule`).
   - **Chính sách khai báo nội dung AI:** Nếu cần kiểm tra quy định khai báo AI của TikTok, kiểm trực tiếp chính sách nền tảng trong luồng đăng bài thay vì suy từ quy tắc video người thật sang tranh chì 2D trong skill đặt tiêu đề.
