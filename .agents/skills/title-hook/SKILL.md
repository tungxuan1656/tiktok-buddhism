---
name: title-hook
description: >-
  Đặt tiêu đề, câu hỏi, câu trích đắt hoặc tiêu đề mộc cho trang bìa (`cover`)
  và ô Tiêu đề TikTok (`title`) của tập slide Phật giáo. Kết hợp 5 hàng rào
  Chánh pháp với nguyên lý giữ chân ở lần nhìn đầu và cú vuốt đầu của carousel
  ngắn trên TikTok, giữ giọng tiếng Việt tự nhiên như người viết, tránh phòng
  thủ quá mức và không cố làm hook với bài thuần giáo lý. Dùng khi gọi
  /title-hook, khi chọn title/bìa cho tập mới, hoặc khi sửa/rà soát bìa tập cũ.
---

# Đặt tiêu đề và câu dẫn trang bìa (`title-hook`)

Soạn `episode.title` (điền vào ô Tiêu đề TikTok, tối đa 90 ký tự) và chữ trên trang bìa (`slides[0].text`, `role: "cover"`) sao cho người lướt TikTok hiểu ngay bài nói về điều gì và muốn vuốt sang trang 2, nhưng vẫn giữ trọn Chánh pháp, đủ điều kiện/phạm vi của lời kinh và nghe tự nhiên như tiếng Việt của người thật.

Skill này chắt lọc nguyên lý giữ chân, cấu trúc carousel và rà lỗi mở đầu cho ảnh trượt Phật giáo trên TikTok. Đây là hướng dẫn theo mẫu hình để nâng chất lượng biên tập, không hứa hẹn bài sẽ lên xu hướng.

## 1. Phạm vi, chế độ áp dụng và quyền ưu tiên

- **Phạm vi và nguồn làm căn cứ:** Với tập có `quote` (`verbatim` hoặc chuyển thể sát nguồn), dùng phần `quote` làm **nguồn làm căn cứ**. Với tập ở chế độ `original` hoặc `adaptation` không có phần `quote`, dùng brief người dùng, [biên tập](../../../docs/editorial.md), `evidence` và nội dung tập đã soạn làm **nguồn làm căn cứ** — không bịa `quote` và không gán lời tự viết thành lời Đức Phật.
- **Tuyệt đối không chỉnh sửa nội dung nguồn:** Không dùng skill này để sửa, rút gọn hay diễn đạt lại phần Kinh gốc (`quote`), phần `LỜI BÀN` (`commentary`) hay `request` nguyên văn của người dùng (kể cả hashtag đã có trong `request`). Không tự thêm hashtag hay sắp xếp lại `request` để làm SEO. `request` luôn bất biến dù người dùng có chốt tiêu đề hay không.
- **Ưu tiên chỉ định của người dùng:** Nếu người dùng chốt nguyên văn `episode.title`, chữ trang bìa (`slides[0].text`), hoặc cả hai bằng hai câu khác nhau, giữ đúng các trường người dùng đã chốt theo [biên tập](../../../docs/editorial.md) và [quy trình](../../../docs/workflow.md). Nếu câu người dùng chốt gây mâu thuẫn rõ với nguồn làm căn cứ hoặc `episode.title` vượt giới hạn kỹ thuật xuất bản (> 90 ký tự), báo rõ vấn đề để người dùng quyết định thay vì tự ý sửa.
- **Quy tắc dùng chung và ngoại lệ khi agent tự đề xuất tách `episode.title` với `slides[0].text`:**
  - **Mặc định dùng chung một câu** cho cả `episode.title` và chữ chính trên trang bìa (`slides[0].text`) để giữ nhất quán và gọn quy trình.
  - **Ba điều kiện sau chi phối khi agent tự đề xuất tách thành hai câu** (và ngay cả khi người dùng chỉ định hai câu khác nhau, hai trường vẫn cần giữ cùng trục ý và giữ rào chắn đối tượng bắt buộc trên ảnh bìa — nếu mâu thuẫn thì báo người dùng thay vì tự sửa):
    1. Tách ra mang lại lợi ích rõ rệt: chữ bìa gọn, dễ đọc nhanh trên khung ảnh hơn, còn `episode.title` giữ thuật ngữ Kinh chuẩn xác, pháp số hoặc tên nhân vật để định vị và tìm kiếm tốt hơn (ví dụ bìa `Năm uẩn như bọt nước`, `title` `Quán năm uẩn qua thí dụ bọt nước`).
    2. Cả hai câu đều đúng 100% nguồn làm căn cứ, hứa cùng một ý cốt lõi, không mâu thuẫn nhau; mọi rào chắn đối tượng bắt buộc (như `người xuất gia`, `Tỳ kheo` khi bỏ đi dễ làm người xem hiểu sai đạo Phật cực đoan) vẫn phải hiện rõ ngay trên ảnh bìa, không đẩy hết sang `episode.title`.
    3. Không sửa `request` nguyên văn.
  - Không tách chỉ vì có hai trường; khi câu dùng chung đã gọn và đúng, luôn chọn dùng chung.
- **Nguồn trích sách trên ảnh:** Theo [biên tập](../../../docs/editorial.md) và [phong cách](../../../docs/visual-style.md), mặc định không vẽ dòng `Trích sách: ...` lên ảnh bìa hay trang cuối; chỉ ghi nguồn ở trang bìa đầu tập khi người dùng yêu cầu rõ. Khi có yêu cầu đó, dòng nguồn chỉ thuộc phần ảnh bìa (đặt tách riêng gọn dưới tiêu đề chính), không nhập vào `episode.title` và không tính chung vào mốc 90 ký tự của `episode.title`.

## 2. Năm nguyên lý cốt lõi

1. **Đúng nghĩa trước, lực hút sau.** Không bao giờ lấy độ ngắn hay độ bắt mắt để bù cho một lỗi làm lệch ý kinh, rơi điều kiện hay đánh tráo khái niệm.
2. **Rõ nghĩa ngay lần nhìn đầu thắng sự bóng bẩy.** Nếu người lướt phải giải mã ẩn dụ lơ lửng mới hiểu bài nói chuyện gì, họ sẽ vuốt qua. Nhưng rõ nghĩa không có nghĩa là làm phẳng hay bóp méo thuật ngữ cốt lõi.
3. **Tiêu đề là lời hứa phải trả bằng chính nguồn làm căn cứ.** Bìa gợi hỏi hay nêu vấn đề gì, các trang nội dung gốc bên trong (`quote` ở tập trích kinh, hoặc nội dung đã soạn theo brief/`evidence` ở tập không có `quote`) phải trực tiếp trả lời đúng điều đó, đúng điều kiện đó, không mượn ý từ `LỜI BÀN`.
4. **Cân bằng giữa rào chắn Chánh pháp và giọng người thật.** Tránh hai thái cực: một bên là giật tít/văn AI/bán hàng; bên kia là phòng thủ quá mức, nhét đủ mọi chủ ngữ và câu hỏi kiểu đề kiểm tra vào một dòng nặng nề.
5. **Tiêu đề mộc là một lựa chọn ngang hàng, không phải phương án hạng hai.** Với bài thuần giáo lý, liệt kê pháp số hay định học mà cố làm hook sẽ gượng hoặc sai nghĩa, chọn ngay Tiêu đề mộc gọn, sáng và đúng từ khóa.

## 3. Quy trình làm việc 4 bước

### Bước 1: Đọc trọn nguồn và ghi một dòng chốt trục nghĩa
Đọc hết từng câu của nguồn làm căn cứ (toàn bộ `quote` ở tập trích kinh, hoặc brief, `evidence` và nội dung đã soạn ở tập không có `quote`) trước khi nghĩ tiêu đề — không đặt từ tên bài cũ, trí nhớ hay `LỜI BÀN`. Chốt rõ 4 dữ kiện thành một dòng gọn trong đầu hoặc bản nháp:
- **Ai nói** (Thế Tôn, Tôn giả Anuruddha, Tôn giả Sāriputta, cư sĩ...)
- **Nói với ai** (Tỳ kheo, cư sĩ, một nhân vật cụ thể...) và **đối tượng đang được nói tới** (người xuất gia, bốn hạng người ở đời, năm uẩn...)
- **Mệnh đề cốt lõi kèm điều kiện** (thí dụ hay sự kiện, có điều kiện bắt buộc nào như *hoan hỷ đúng pháp*, *tu tập sung mãn*, *đoạn tận*, *như lý quán sát*...)
- **Câu đáp nằm ở đoạn/trang nào** trong nguồn làm căn cứ

### Bước 2: Quyết định chọn Tiêu đề mộc hay thử các góc đặt câu
Đối chiếu [references/dharma-guardrails.md](references/dharma-guardrails.md).
- Nếu bài thuần liệt kê pháp số, định học chuyên môn hoặc đã có một câu mộc rất sáng và đúng từ khóa, chọn thẳng **Tiêu đề mộc** — không cần ép đủ nhiều góc.
- Nếu bài có câu trích đắt đứng độc lập được, có tình huống/thí dụ rõ hình ảnh, có câu hỏi sắc hoặc có tương phản nằm ngay trong lời kinh, mở [references/hook-archetypes.md](references/hook-archetypes.md) và nháp **2 đến 3 góc thật sự khác nhau** (không viết nhiều câu chỉ đổi vài từ của cùng một khuôn).
- **Phân biệt rõ hai loại câu:**
  - *Trích nguyên văn:* phải chép đúng từng chữ, dấu thanh, dấu câu và hoa/thường của bản trích, không cắt mất mệnh đề điều kiện chi phối; chỉ khi đó mới gọi là trích nguyên văn.
  - *Tiêu đề biên tập:* diễn đạt lại dựa trên nguồn làm căn cứ, không đặt trong dấu ngoặc kép để giả làm nguyên văn lời kinh.

### Bước 3: Kiểm bằng hai phép thử cốt lõi và bảng kiểm
Mở [references/anti-patterns-and-voice.md](references/anti-patterns-and-voice.md) và [assets/hook-checklist.md](assets/hook-checklist.md), chạy lần lượt hai phép thử:
1. **Phép thử "Bìa đứng một mình":** Đọc riêng chữ bìa (và nhìn riêng tranh bìa ở kích thước nhỏ) mà chưa thấy Trang 2. Người xem có hiểu đúng bài nói về gì không? Có nguy cơ hiểu lầm sang quy phạm sai, điều kiện bị rơi, biến thí dụ thành sự kiện lịch sử, hay hiểu lầm đạo Phật cực đoan không? Nếu đọc riêng bìa đã lệch nghĩa, Trang 2 không cứu được — phải sửa bìa ngay.
2. **Phép thử "Trang 2 xác nhận và chỉ đúng câu đáp":** Vuốt từ Trang 1 sang Trang 2, người xem có thấy ngay bối cảnh hoặc tuyến chuyện liên quan khi nguồn cho phép (dù câu đáp trọn vẹn có thể nằm ở trang sau) và xác minh được câu đáp nằm đúng trong nguồn làm căn cứ không? Đọc to chữ bìa lên: có tự nhiên trong một hơi, không nghe giống văn dịch hay câu hỏi kiểm tra bài cũ? Và kiểm riêng `episode.title` có nằm gọn trong **≤ 90 ký tự** (ô Tiêu đề TikTok) không?

### Bước 4: Đồng bộ với hình ảnh bìa, Trang 2 và luồng xuất bản
Đối chiếu [references/tiktok-carousel-packaging.md](references/tiktok-carousel-packaging.md) và [biên tập](../../../docs/editorial.md):
- Phối hợp **chữ bìa + tranh bìa** theo phép thử che chữ / che tranh để hai lớp bổ trợ nhau và không sinh ra cách hiểu sai thứ hai.
- Sắp xếp nhịp từ Trang 2 trở đi theo mạch ý tự nhiên của nguyên văn (không đảo câu kinh, không cắt câu dẫn bắt buộc, không nhét thêm câu re-hook/CTA ngoài nguồn).
- Với cấu trúc phần `LỜI BÀN`, trang kết cố định và ô Mô tả TikTok, tuân theo đúng quy định hiện hành trong [biên tập](../../../docs/editorial.md), [quy trình](../../../docs/workflow.md) và [tiktok-schedule](../tiktok-schedule/SKILL.md).

## 4. Chế độ phản hồi (Modes)

- **Chế độ độc lập (`/title-hook` kèm đoạn kinh, mã tập hoặc tệp nguồn):**
  - Chỉ đọc và đề xuất/nhận xét, **không** tự ý `reopen` hay sửa artifact của tập.
  - Nếu bài nên để Tiêu đề mộc đã rõ, nói thẳng lý do và đưa 1 đề cử chính + 1 phương án dự phòng gọn.
  - Nếu bài mở được nhiều góc, đưa **1 đề cử chính** kèm **1 đến 2 phương án dự phòng khác góc thật sự đáng cân nhắc** (ghi rõ thể loại: *trích nguyên văn / tiêu đề biên tập / tiêu đề mộc*, và chỉ rõ đoạn/trang đỡ lời hứa trong nguồn làm căn cứ).
  - Nếu là chế độ góp ý tiêu đề nháp (**Critique mode**): gọi đích danh lỗi nghĩa hoặc lỗi văn theo `references/`, đưa 1 đề cử sửa tốt nhất và tối đa 2 phương án dự phòng khác góc.
- **Chế độ tích hợp (khi chạy trong `/new-episode` hoặc `/edit-episode`):**
  - Thực hiện đầy đủ 4 bước ở nội bộ rồi chọn thẳng 1 phương án chắc tay nhất cho `episode.title` và `slides[0].text` (theo quyền và quy trình sẵn có của `/new-episode` hoặc `/edit-episode`). Không mở đọc thêm các tập cũ chỉ để kiểm tra trùng công thức; chỉ rà đa dạng khuôn câu khi đang làm cùng lúc một lô (batch) nhiều tập.

## 5. Tài liệu tham khảo và bảng kiểm đi kèm

Đọc đúng tệp khi cần chiều sâu và ví dụ đối chiếu:

- [references/dharma-guardrails.md](references/dharma-guardrails.md): nguồn chuẩn duy nhất về 5 hàng rào Chánh pháp, tách 3 lớp người nói / người nghe / đối tượng nói tới, kiểm điều kiện và tiền giả định.
- [references/hook-archetypes.md](references/hook-archetypes.md): bảng chọn kiểu tiêu đề (Tiêu đề mộc và 4 góc tiếp cận phù hợp kinh Phật), phân biệt trích nguyên văn với tiêu đề biên tập, kèm các khuôn phương Tây bị loại bỏ.
- [references/anti-patterns-and-voice.md](references/anti-patterns-and-voice.md): các bẫy làm mất giữ chân, giọng đề thi/phòng thủ quá mức, dấu vết văn AI và bảng đối chiếu câu lỗi với câu sửa đã kiểm chứng trên Kinh gốc.
- [references/tiktok-carousel-packaging.md](references/tiktok-carousel-packaging.md): phối hợp Bìa (chữ + tranh) → Trang 2 → thông tin bài đăng TikTok, phép thử che chữ/che tranh, nhịp đọc nguyên văn và cách theo dõi số liệu trung thực.
- [assets/hook-checklist.md](assets/hook-checklist.md): bảng kiểm nhanh 10 mục và bảng thử hồi quy biên tập trên 5 ca thực tế (`T72`, `T76`, `T80`, `T86`, `T90`) cùng các phản ví dụ fail rõ ràng.
