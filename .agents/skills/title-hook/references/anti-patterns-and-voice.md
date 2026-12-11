# Lỗi văn phong, bẫy giữ chân và cách gọt tiếng Việt tự nhiên

Tài liệu này chỉ tập trung vào **lỗi ngôn ngữ, lỗi giữ chân và kỹ thuật gọt câu** (mọi luật nghĩa Chánh pháp đã nằm tập trung tại [dharma-guardrails.md](dharma-guardrails.md)).

## Phần 1: Sáu bẫy làm tiêu đề mất sức hút hoặc khó hiểu

### 1. Ẩn dụ bóng bẩy cần giải mã (`Cleverness that needs explaining`)
- **Biểu hiện:** Dựng câu bìa từ một mảnh hình ảnh phụ trong kinh mà người đọc đứng bên ngoài không hiểu đang nói về điều gì.
- **Ví dụ hỏng (`T90`):** `Nhìn kỹ đống bọt nước trên sông Hằng, bên trong có lõi cứng không?` → Người xem không hiểu "lõi cứng" của bọt nước liên hệ gì với chuyện tu học.
- **Cách sửa:** Đặt rõ trục nghĩa ngay trong câu (`Năm uẩn qua hình ảnh bọt nước`). Rõ nghĩa ở giây đầu luôn thắng bóng bẩy.

### 2. Mở đầu chậm, chôn ý chính và lôi tên nhân vật lạ ra đầu câu (`Slow build-up`)
- **Biểu hiện:** Nhiều chữ đầu chỉ để kể bối cảnh hoặc gọi tên nhân vật xa lạ với số đông, còn phần cốt lõi lại nằm tận cuối câu.
- **Ví dụ hỏng:** `Khi Tôn giả Sona muốn hoàn tục, Đức Phật lại hỏi chuyện đánh đàn` (vừa chậm nhịp vừa nghe kiểu văn dịch `Khi... lại hỏi...`).
- **Cách sửa:** Thử cắt 3 đến 5 chữ dẫn nhập đầu câu hoặc đổi hẳn góc tiếp cận (`Vì sao Đức Phật ví tinh tấn với dây đàn?`). Chỉ nhớ đây là **phép thử**, không phải lệnh cắt mất rào chắn đối tượng như `Tỳ kheo` hay điều kiện bắt buộc của kinh.

### 3. Giọng đề kiểm tra bài cũ và câu hỏi chung chung
- **Biểu hiện:** Lặp lại các đuôi học thuật kiểu `... để dạy điều gì?`, `... dựa vào điều gì?`, `... khuyên điều gì?` hoặc đặt dấu hỏi cho mọi bài dù câu hỏi không sắc.
- **Ví dụ hỏng:** `Đức Phật dạy Tỳ kheo dựa vào điều gì để chọn ở lại hay rời một khu rừng?`, `Bên bờ sông Hằng, Đức Phật dùng ví dụ đống bọt nước để dạy điều gì?`.
- **Cách sửa:** Chỉ dùng câu hỏi khi câu hỏi gọn và trúng điều kiện thật (`Khi nào Tỳ kheo phải rời khu rừng đang ở?`, `Người có tri kiến nhìn lạc khổ thế nào?`); không thì dùng câu mộc hoặc nêu cảnh trực tiếp.

### 4. Phòng thủ quá mức và lặp khuôn hàng loạt (`Over-defensive` & `Template fatigue`)
- **Biểu hiện:** Vì sợ trượt nghĩa nên nhồi cả `Ví dụ X + và lời Phật dạy + các Tỳ kheo + về việc Y` vào một dòng dài nặng nề, và lặp chung một công thức qua nhiều tập liên tiếp.
- **Cách sửa:** Chỉ giữ trên bìa những rào chắn thật sự cần để đọc riêng bìa không bị hiểu sai (xem [dharma-guardrails.md](dharma-guardrails.md)). Khi xử lý một lô (batch) nhiều tập cùng lúc, rà lại để không lặp một công thức mở đầu qua nhiều tập liền nhau; nhưng với một tập đơn lẻ, không cần mở đọc hàng loạt tập cũ và tuyệt đối không đánh đổi câu đúng nghĩa chỉ để né trùng khuôn.

### 5. Mập mờ không có hình dạng (`Vague tease`) và Treo đầu dê (`Bait and switch`)
- **Biểu hiện:**
  - *Mập mờ:* `Bạn sẽ bất ngờ trước câu trả lời của Đức Phật`, `Đọc xong câu này lòng sẽ khác` (không nêu rõ phạm trù nội dung).
  - *Treo đầu dê:* Bìa hứa một kết luận rộng hoặc một mẹo đời sống, nhưng phần `quote` bên trong không trả lời điều đó.
- **Cách sửa:** Luôn gọi rõ phạm trù nội dung và đối chiếu câu đáp cụ thể ngay trong `quote`.

### 6. Tiêu đề quá cụt kiểu tên chương mục (`Index title`)
- **Biểu hiện:** Chỉ ghi 2 chữ in hoa trừu tượng như `TỘI LỖI`, `BỌT NƯỚC`, `KHÔNG PHÒNG HỘ` — không mở mạch ý và không giúp người đọc biết bài triển khai góc nào.
- **Cách sửa:** Mở vừa đủ thành một cụm sáng nghĩa (như `Bốn hạng người xét theo nghiệp thân, khẩu, ý`, `Năm uẩn qua hình ảnh bọt nước`, `Tỳ kheo phòng hộ khi đi khất thực`).

---

## Phần 2: Dấu vết văn AI và clickbait cần loại bỏ

Lưu ý: không cấm máy móc bản thân dấu câu hay cú pháp (ví dụ một câu trích nguyên văn có tương phản hoặc một câu mộc có dấu hai chấm hoàn toàn dùng được nếu tự nhiên và có nội dung). Cái cần loại bỏ là **thói quen làm màu, lạm dụng và giọng quảng cáo**:

1. **Đối lập rỗng ("không phải X, mà là Y"):** Tránh tạo vế phủ định giả để câu nghe sâu sắc hơn (`Báo hiếu không phải cho tiền, mà là điều này`) khi kinh không dùng đối lập đó.
2. **Câu cụt hai nhịp tạo kịch tính giả:** Tránh `Một câu nói. Cả đời tỉnh thức.`, `Ngắn gọn. Nhưng khiến ai cũng lặng người.`.
3. **Mở đầu tỏ vẻ sâu sắc hoặc rào đón:** Tránh `Sự thật ít ai biết về...`, `Điều cốt lõi thực sự của...`, `Bí mật đằng sau...`, `Đây là điều bạn cần biết...`.
4. **Ép liệt kê ba vế cho kêu:** Không tự gom bộ ba danh từ trừu tượng (`bình an, tỉnh thức và minh triết`) nếu bài kinh không chia ba.
5. **Lạm dụng dấu gạch ngang (`—`, `–`) nối vế làm điệu:** Ưu tiên viết một câu liền mạch hoặc dùng dấu phẩy, dấu hai chấm rõ nghĩa.
6. **Từ phô trương, giật gân và kêu gọi tương tác rỗng:** Tránh `chấn động`, `thức tỉnh`, `đắt giá`, `xương máu`, `chìa khóa vàng`, `hành trình chữa lành`, `sốc`, `không thể bỏ qua`, `99% người hiểu sai`, `đọc mà rơi nước mắt`, `bạn đã làm đúng chưa?`, `follow để xem tiếp`.
7. **Định dạng trang trí:** Không viết hoa toàn bộ (`ALL CAPS`), không emoji, không mũi tên trang trí trong chữ bìa, không mã tập (`Tn`) hay hashtag.

---

## Phần 3: Cách gọt tiếng Việt cho tự nhiên mà không máy móc đếm chữ

1. **Không biến tiếng Việt thành bài đếm số chữ cứng nhắc:**
   - Mức 5 đến 12 tiếng chỉ là **gợi ý nháp** để câu gọn trên khung ảnh, không phải luật sắt. Một câu 4 tiếng đúng và thoáng có thể hay hơn câu 10 tiếng chắp vá; ngược lại, một câu 12 đến 14 tiếng đủ phạm vi (như `Vì sao Đức Phật im lặng trước câu hỏi về tự ngã?`) tốt hơn nhiều so với một câu 8 tiếng cắt mất giới hạn nghĩa.
   - Chỉ có một trần kỹ thuật bắt buộc cho `episode.title`: **≤ 90 ký tự** theo giới hạn ô Tiêu đề TikTok (khi dùng chung một câu cho bìa và title thì câu đó tự tuân trần này).
2. **Đọc to một hơi như đang kể cho người ngồi cạnh:**
   - Nếu thấy vấp lưỡi, phải lấy hơi giữa chừng, thấy nặng mùi văn dịch (`Khi X..., Y lại...`, `những điều mà...`) hay thấy chính mình ngoài đời không bao giờ nói vậy → bỏ hẳn câu đó và đổi góc tiếp cận khác.
3. **Gọi tên hành động và sự vật cụ thể đúng theo nguồn:**
   - Ưu tiên động từ rõ ràng đúng đoạn kinh (`mỉm cười`, `phòng hộ`, `im lặng`, `tranh luận`, `đoạn tận`, `quán thân`, `rời đi`) thay cho cụm nhạt (`giảng dạy về`, `đề cập đến`).
4. **Giữ giọng điềm đạm, ấm áp, khách quan:**
   - Tự nhiên như người thật nhưng vẫn giữ sự cung kính trước lời kinh; không thêm ý kiến cá nhân, giọng châm biếm hay đùa cợt.

---

## Bảng đối chiếu nhanh (tất cả bản sửa đã đối chiếu trực tiếp với `quote`)

| Tập | Tránh viết (lý do) | Bản đạt chuẩn |
|---|---|---|
| `T72` | `Với người xuất gia, vui đến mấy cũng chỉ mỉm cười` *(tuyệt đối hóa, rơi điều kiện đúng pháp)* | `Với người xuất gia, vui đúng pháp thì mỉm cười là đủ` |
| `T73` | `Con mèo nuốt chửng con chuột, và lời nhắc các Tỳ kheo` *(vế nối cứng, không rõ lời nhắc về đâu)* | `Tỳ kheo phòng hộ khi đi khất thực` |
| `T74` | `Bốn hạng người có tội và không tội` *(dễ đọc như chia hai hạng hoặc tự mâu thuẫn)* | `Bốn hạng người xét theo nghiệp thân, khẩu, ý` |
| `T75` | `Sáu điều cần vượt qua để vào Sơ thiền` *(nhạt nghĩa đoạn tận, thiếu an trú)* | `Sáu pháp cần đoạn tận để đạt và an trú Sơ thiền` |
| `T76` | `Ví dụ dòng sông Hằng và lời Tôn giả Anuruddha về Tứ niệm xứ` *(dài kiểu giáo án)* | `Tứ niệm xứ và tâm hướng về viễn ly` |
| `T77` | `Thở vào mà không chắc còn thở ra` *(giọng danh ngôn/dọa chết, rơi việc tác ý lời dạy)* | `Niệm chết trong một hơi thở` |
| `T78` | `Mình có lỗi mà không biết, hay tự soi rõ tâm mình?` *(dựng sai 4 tổ hợp của kinh)* | `Bốn hạng người qua cách nhận biết cấu uế` |
| `T79` | `Mười pháp niệm giúp tâm an tịnh` *(chữ "giúp" hứa hiệu quả tức thì)* | `Mười pháp niệm trong lời Phật dạy` |
| `T80` | `Vì sao cố tu quá sức lại dễ muốn bỏ cuộc?` *(tự suy nhân quả không có trong kinh)* | `Vì sao Đức Phật ví tinh tấn với dây đàn?` |
| `T81` | `Nơi ăn ở đầy đủ, vì sao Tỳ kheo vẫn phải rời đi?` *(gây hiểu lầm hễ đủ là phải rời)* | `Khi nào Tỳ kheo phải rời khu rừng đang ở?` |
| `T82` | `Lời Phật dạy các Tỳ kheo quán thân vô thường` *(hẹp ý so với thí dụ ung nhọt bất tịnh)* | `Tỳ kheo quán thân qua thí dụ ung nhọt` |
| `T84` | `Phạm lỗi mà không thấy mình sai` *(dễ hiểu lệch sang cố cãi)* | `Có lỗi mà không nhận ra` |
| `T85` | `Khổ vui do mình làm, do người khác hay do ngẫu nhiên?` *(sai từ "tự nhiên sinh", gài chọn 1 trong 3)* | `Người có tri kiến nhìn lạc khổ thế nào?` |
| `T86` | `Cái gì không phải của ngươi, hãy từ bỏ nó` *(cụt đối tượng năm uẩn, dễ hiểu nhầm tài sản)* | `Năm uẩn không phải của mình` |
| `T87` | `500 cư sĩ xin cách sống an lạc lâu dài` *(lệch sang hướng dẫn lối sống, lệch số nhóm)* | `Cư sĩ xin nghe pháp để được an lạc lâu dài` |
| `T88` | `Người mù sờ voi: ai cũng tin mình đúng` *(suy rộng dễ dùng chọc phe phái)* | `Cùng sờ một con voi, mỗi người tả một khác` |
| `T89` | `Tám điều cấu uế và cấu uế lớn nhất` *(dễ đếm thành 8 + 1)* | `Vô minh là cấu uế lớn nhất` hoặc `Tám cấu uế trong lời Phật dạy` |
| `T90` | `Đức Phật ví thân và tâm này như đống bọt nước` *(thu hẹp năm uẩn thành thân và tâm này)* | `Năm uẩn qua hình ảnh bọt nước` |
| `T91` | `Vì sao Đức Phật nói Ngài không tranh luận với bất cứ ai ở đời?` *(hỏi bài hơi dài)* | `Ta không tranh luận với đời, chỉ có đời tranh luận với Ta.` |
| `T92` | `Hai điều đang giữ thế giới này khỏi hỗn loạn` *(mơ hồ, rộng quá phạm vi)* | `Vì sao tàm và quý che chở thế giới?` |
| `T93` | `Có những câu hỏi, Đức Phật chọn im lặng` *(quá chung như sách lược mọi câu khó)* | `Vì sao Đức Phật im lặng trước câu hỏi về tự ngã?` |
| `Kinh Tri Ân` | `Làm con nên làm gì để thực sự báo hiếu cha mẹ?` *(thừa chữ, dễ ngụ ý chỉ có một cách)* | `Thế nào là trả ơn đủ cho cha mẹ?` |
