# Phòng thí nghiệm ảo

Đường vào: `/phong-thi-nghiem/`. Hai trạm đầu tiên chạy trên dữ liệu giả lập: tốc độ phản ứng và giấy chỉ thị pH. Trạm tốc độ (Bài 7) đã dùng chung với bài học. Bài 9 có lối vào trạm pH ở phần thực hành bổ sung, vẫn giữ mô phỏng biểu đồ cũ. Trạm đòn bẩy dùng cùng mô phỏng với Bài 19, thêm chế độ chiếu lớp và sổ so sánh khi mở từ phòng.

## Thêm một trạm

1. Thiết kế mục tiêu, các bước thao tác có phản hồi, cách đọc kết quả và giới hạn của mô hình. Không dùng chung một mô hình cho các bài không liên quan.
2. Khai báo trạm ở `src/science/lab-room.ts`: mã, slug, lớp, bài liên quan, thời lượng và câu hỏi. Khởi đầu với `inline: false` để thử ở phòng trước. Nếu mở rộng sang bộ sách khác, bổ sung mã bộ sách thay vì suy ra từ số bài.
3. Đăng ký component của trạm trong `LabStation.astro`. Dùng `LabPresentation.astro` bao quanh **một** bản DOM của bàn và sổ, có vùng `data-lab-workbench` và `data-lab-notebook`, với ID `<labId>-project-workbench` và `<labId>-project-notebook`. Mở/thoát chiếu không tạo lại trạng thái mô phỏng.
4. Dùng `lab-session.ts` với một khoá riêng để giữ sổ trong phiên tab; chỉ đọc lại dữ liệu hợp lệ. Dùng `trial-notebook.ts` xuất CSV và không gửi dữ liệu ra mạng.
5. Khi đã duyệt nội dung, bật `inline: true` để `ScienceReading.astro` chọn đúng trạm trong bài. Kiểm tra lối vào từ phòng và bài học; thử thao tác sai/đúng, tải CSV, lưu qua tải lại, màn hình 4:3 và 16:9, cùng thao tác chạm/bàn phím.

Sổ là của phiên tab hiện tại, không phải hệ thống quản lý lớp hoặc đồng bộ giữa các thiết bị. Bấm **Sao chép số liệu** để dán các hàng đã ghi vào bảng tính. Trạm thu khí chỉ chép yếu tố đang hiển thị; tải CSV nếu cần tất cả yếu tố. Nếu cần bắt đầu sổ mới, dùng **Xóa sổ đo…** rồi xác nhận. Dùng nút giữ số đo hoặc Esc để hủy xác nhận mà không thoát chiếu. Luôn nhắc đây là mô phỏng và nêu phần kỹ năng thực hành thật mà mô hình không thay thế được.

## Chiếu lớp

Trong **Chiếu lớp**, dùng **Bàn thí nghiệm** để chọn mẫu và xem hướng dẫn, **Cận cảnh** để ẩn cột chuẩn bị và phóng dụng cụ, **Sổ đo** để đối chiếu số liệu. **Hỏi lớp** hiện lần lượt câu Dự đoán, Quan sát hoặc Kết luận. Không đưa đáp án vào các câu chiếu; đáp án vẫn ở trang giáo viên. Chuyển màn trong lúc chạy không làm lại lượt. Xem cận cảnh vẫn kéo/thả và ghi số đo được. Khi thêm trạm, khai báo ba câu hỏi trong `src/science/lab-classroom.ts`. Kiểm tra đổi sang Hỏi lớp khi đang đo rồi quay về Cận cảnh, ghi sổ và thoát chiếu; thao tác, số đo và vị trí focus phải được giữ đúng. Chỉ đánh dấu `data-lab-closeup-hide` cho phần hướng dẫn hoặc chuẩn bị; giữ dụng cụ, trạng thái và biểu mẫu đo.

## Ảnh lối vào và điểm bấm

`public/images/phong-thi-nghiem-goc-cua.webp` là ảnh minh họa do công cụ tạo ảnh dựng, không phải ảnh của một trường cụ thể. Đề bài tạo ảnh: góc nhìn từ cửa phòng Hóa THCS Việt Nam, ánh sáng thật, lối đi giữa, bàn thu khí ở trái và bàn giấy chỉ thị ở phải, không người, không chữ. Hai vùng bấm khai báo trong `src/pages/phong-thi-nghiem/index.astro` dựa trên vị trí bàn trong ảnh. Nếu đổi ảnh hay thêm bàn, kiểm tra lại tọa độ trên điện thoại và máy tính; luôn giữ liên kết văn bản bên dưới.

## Bàn thu khí và đối chiếu thiết kế

Cách tương tác tham khảo [ChemCollective Virtual Lab](https://chemcollective.org/help/vlabWalkthrough): cầm dụng cụ, đưa vào chỗ cần dùng, nhận phản hồi khi khớp. Bố trí ống tiêm nằm ngang trên giá kẹp, đường dẫn tới bình và đồng hồ riêng đối chiếu [ảnh dụng cụ của RSC Education](https://edu.rsc.org/download?ac=515965#page=3). Đây là thiết kế độc lập, không dùng hình hay mã của hai nguồn. Nền WebP tạo riêng theo đề bài ảnh bàn Hóa THCS, góc nhìn ngang, mặt bàn trống phía trước, ánh sáng tự nhiên; bình và đường khí là lớp động. Không mô phỏng lực tay thật và không dùng làm hướng dẫn lắp ngoài đời.

Trạm pH dùng chung ảnh nền mặt bàn với trạm thu khí nhưng dùng dụng cụ riêng: hộp giấy, cốc mẫu và khay so màu. Luồng đo gồm kéo giấy sạch vào cốc, đợi que đổi màu rồi nhấc sang khay; thả sai không ghi dữ liệu. Bấm/chạm nguồn rồi đích hoặc dùng bàn phím cũng đi qua đủ các bước.

## Bàn Vật lý: Đòn bẩy

Bàn 03 nằm trong danh sách thực hành, không gán điểm bấm lên ảnh phòng Hóa. Chỉ ghi khi tải đang treo và đã chọn một mức lực tay. Bảng ghi lực, khoảng cách đến điểm tựa và xu hướng từ ngang theo chênh lệch hai moment. Sổ giữ 20 lượt gần nhất trong phiên tab và xuất CSV. Trong chế độ chiếu, bảng dài cuộn riêng và giữ hàng tiêu đề; các nút sao chép, CSV và xóa nằm sau khung cuộn, không phải cuộn toàn màn chiếu xuống cuối 20 lượt. Để so hiệu quả của vị trí đặt tay, giữ nguyên tải, vị trí treo tải và kiểu bố trí.
