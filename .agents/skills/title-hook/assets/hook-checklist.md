# Bảng kiểm nhanh và bộ thử hồi quy (`hook-checklist`)

Chấm đủ 10 mục dưới đây trước khi chốt `episode.title` và `slides[0].text`. **Ưu tiên đúng nghĩa trước độ dễ đọc** — không bao giờ dùng lực hút để bù cho một mục nghĩa bị rớt.

## Bảng kiểm 10 mục (Pass / Fail)

1. [ ] **Bám trọn nguồn làm căn cứ (áp dụng mọi loại câu):** 100% lời hứa và dữ kiện nằm trong nguồn làm căn cứ (`quote` ở tập trích kinh; brief, `evidence` và nội dung tập đã soạn ở tập `original`/`adaptation` không có `quote`), không mượn ý từ `LỜI BÀN`.
2. [ ] **Đúng người nói và phạm vi áp dụng:** Không gán lời đệ tử thành lời Đức Phật; tách rõ `người nói / người nghe / đối tượng nói tới`, giữ rào chắn `người xuất gia / Tỳ kheo` trên ảnh bìa khi bỏ đi dễ gây hiểu lầm đạo Phật cực đoan.
3. [ ] **Đủ điều kiện, không tiền giả định sai:** Không làm rơi điều kiện cốt lõi (*đúng pháp, sung mãn, đoạn tận, như lý quán sát...*); câu hỏi `Vì sao X?` không tự đặt tiền giả định `X` ngoài kinh.
4. [ ] **Đúng loại câu và tầng nghĩa thuật ngữ:** Không biến thí dụ (`simile`) thành sự kiện lịch sử; không làm trượt thuật ngữ cốt lõi (*năm uẩn, cấu uế, Sơ thiền...*); phân biệt rõ *trích nguyên văn* (đúng chữ/dấu, không cụt) với *tiêu đề biên tập* (không ngoặc giả trích).
5. [ ] **Không kích khẩu nghiệp và đúng quyền user:** Không giật gân/công kích phe phái; nếu người dùng chốt nguyên văn trường nào (`episode.title`, `slides[0].text` hoặc cả hai), tôn trọng nguyên văn trường đó (báo lại thay vì tự sửa nếu có mâu thuẫn rõ với nguồn làm căn cứ hoặc `episode.title` vượt 90 ký tự).
6. [ ] **Bìa đứng một mình đã rõ nghĩa:** Đọc riêng bìa không cần giải mã ẩn dụ lơ lửng, không ném tên nhân vật lạ gây nhiễu đầu câu; đọc to trôi gọn tự nhiên như người Việt nói.
7. [ ] **Sạch văn AI và giọng đề kiểm tra:** Không đối lập rỗng `không phải X mà là Y`, không câu cụt 2 nhịp làm điệu, không đuôi `... để dạy điều gì?`, không từ quảng cáo/giật gân, không `ALL CAPS`/emoji/hashtag/mã tập.
8. [ ] **Đạt chuẩn kỹ thuật và quy tắc tách có điều kiện:** `episode.title` ≤ 90 ký tự (dòng nguồn trên ảnh bìa nếu người dùng yêu cầu in không tính vào `episode.title`); giữ đúng trường người dùng chốt nếu có; khi agent tự đề xuất thì mặc định dùng chung với chữ bìa và chỉ tách khi đạt đủ 3 điều kiện trong `SKILL.md`; không tự in `Trích sách: ...` lên ảnh bìa trừ khi người dùng yêu cầu; không sửa `request`.
9. [ ] **Phép thử che chữ / che tranh:** Che tranh đọc chữ biết rõ bài nói gì; che chữ nhìn tranh thấy điểm bám thị giác đúng nguồn; ghép lại không sinh cách hiểu sai thứ hai.
10. [ ] **Trang 2 xác nhận và chỉ đúng câu đáp:** Vuốt sang Trang 2 thấy xác nhận bằng bối cảnh/tuyến chuyện liên quan (phân biệt với việc nhận đủ đáp án ở các trang sau), và chỉ ra được đúng đoạn/trang đỡ lời hứa trong nguồn làm căn cứ.

---

## Bộ thử hồi quy biên tập (Fixtures chuẩn và phản ví dụ)

Dùng bộ 5 tập thực tế + 2 ca luồng dưới đây để kiểm định mỗi khi sửa skill hoặc nghi ngờ một kiểu đặt câu mới.

### A. Năm ca chuẩn (`Pass`)

| Tập | Bìa / `title` chuẩn | Thể loại câu | Đoạn đỡ lời hứa + điều kiện trong `quote` | Lần vuốt đầu (Trang 2) | Lỗi bị chặn (phản ví dụ `Fail`) |
|---|---|---|---|---|---|
| `T72` | `Với người xuất gia, vui đúng pháp thì mỉm cười là đủ` | Tiêu đề biên tập (tương phản nhẹ) | Trang 3–6 đối chiếu ca vịnh/nhảy múa/cười quá đáng; trang 7 chốt hoan hỷ đúng pháp, mỉm cười là đủ | Xác nhận ngữ cảnh Thế Tôn dạy các Tỳ kheo ở Kosala | **Fail:** `Vui đến mấy cũng chỉ mỉm cười` (bỏ đối tượng xuất gia & điều kiện đúng pháp) hoặc thêm chữ `giải trí` từ Lời bàn |
| `T76` | `Tứ niệm xứ và tâm hướng về viễn ly` | Tiêu đề mộc | Trang 6–10: Tỳ kheo tu tập Tứ niệm xứ **sung mãn** không bị tài vật lôi hoàn tục vì tâm lâu ngày hướng viễn ly; trang 11 nêu 4 niệm xứ | Trang 2 đặt đúng người nói Tôn giả Anuruddha và các Tỳ kheo; trang 3 mở thí dụ sông Hằng | **Fail:** `Đức Phật dạy Tứ niệm xứ giúp không hoàn tục` (sai người nói, bỏ điều kiện sung mãn, biến thành đảm bảo tự động) |
| `T80` | `Vì sao Đức Phật ví tinh tấn với dây đàn?` | Câu hỏi sắc | Trang 2–4 Tôn giả Sona khởi ý hoàn tục; trang 5–8 ví dụ dây đàn căng/chùn/vừa; trang 9 đáp tinh tấn quá căng sinh dao động, quá thụ động sinh biếng nhác | Trang 2 mở cảnh Tôn giả Sona trong thiền định; trang 3–4 vào lời suy nghĩ hoàn tục | **Fail:** `Vì sao cố tu quá sức lại dễ muốn bỏ cuộc?` (tự suy quan hệ nhân quả không có trong kinh) |
| `T86` | `Năm uẩn không phải của mình` | Tiêu đề mộc | Trang 2–3 nêu sắc, thụ, tưởng, hành, thức không phải của ngươi; trang 4–6 ví cành lá Jetavana rồi kết lại lời dạy | Trang 2 vào thẳng lời dạy `cái gì không phải của ngươi, hãy từ bỏ nó`; trang 3 nêu đủ năm uẩn | **Fail:** `Cái gì không phải của ngươi, hãy từ bỏ nó` (trích cụt đối tượng năm uẩn, dễ hiểu nhầm là bỏ tài sản/chuyện người khác) |
| `T90` | `Năm uẩn qua hình ảnh bọt nước` | Tiêu đề mộc (kèm ảnh dụ) | Trang 3–4 quán sát đống bọt nước rỗng không lõi cứng; trang 5–6 đối chiếu năm uẩn (ba thời, nội/ngoại...); trang 7 nhàm chán, ly tham, giải thoát | Trang 2 đặt cảnh bên bờ sông Hằng và gọi các Tỳ kheo; trang 3 bắt đầu thí dụ đống bọt nước | **Fail:** `Thân này có gì thật sự bền chắc không?` hoặc `Đức Phật ví thân và tâm này như đống bọt nước` (thu hẹp năm uẩn thành thân/tâm này, lệch hạt nhân quán sát) |

### B. Hai ca luồng xuất bản bắt buộc

1. **Ca tiêu đề người dùng cố định và `request` bất biến:** Nếu người dùng chốt nguyên văn `episode.title`, chữ trang bìa (`slides[0].text`), hoặc cả hai với hai câu khác nhau, giữ đúng trường người dùng đã chốt; chỉ báo lại thay vì tự sửa nếu câu đó mâu thuẫn rõ với nguồn làm căn cứ hoặc `episode.title` vượt 90 ký tự. Dù người dùng có chốt tiêu đề hay không, `request` luôn giữ nguyên văn tuyệt đối (kể cả tên gốc, dòng nguồn và hashtag nếu đã có).
2. **Ca có / không `LỜI BÀN` và ngoại lệ trang kết:** Khi nguồn có `LỜI BÀN`, tuân theo [biên tập](../../../../docs/editorial.md) (mặc định không vẽ `commentary`, gắn ảnh cố định `closing-commentary.jpg` ở cuối); khi nguồn không có `LỜI BÀN`, kết trực tiếp ở trang Kinh cuối; khi người dùng yêu cầu vẽ cả `commentary` hoặc đưa nội dung `closing` riêng, làm theo đúng yêu cầu của người dùng thay vì cứng nhắc từ chối.
