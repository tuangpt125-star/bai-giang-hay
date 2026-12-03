# Phòng thí nghiệm ảo

Đường vào: `/phong-thi-nghiem/`. Hai trạm đầu tiên chạy trên dữ liệu giả lập: tốc độ phản ứng và giấy chỉ thị pH. Trạm tốc độ (Bài 7) đã dùng chung với bài học. Trạm pH đang đứng riêng, có liên kết tham khảo Bài 9; chưa thay phần thực hành hiện tại của Bài 9.

## Thêm một trạm

1. Thiết kế mục tiêu, các bước thao tác có phản hồi, cách đọc kết quả và giới hạn của mô hình. Không dùng chung một mô hình cho các bài không liên quan.
2. Khai báo trạm ở `src/science/lab-room.ts`: mã, slug, lớp, bài liên quan, thời lượng và câu hỏi. Khởi đầu với `inline: false` để thử ở phòng trước. Nếu mở rộng sang bộ sách khác, bổ sung mã bộ sách thay vì suy ra từ số bài.
3. Đăng ký component của trạm trong `LabStation.astro`. Dùng `LabPresentation.astro` bao quanh **một** bản DOM của bàn và sổ, có vùng `data-lab-workbench` và `data-lab-notebook`, với ID `<labId>-project-workbench` và `<labId>-project-notebook`. Mở/thoát chiếu không tạo lại trạng thái mô phỏng.
4. Dùng `lab-session.ts` với một khoá riêng để giữ sổ trong phiên tab; chỉ đọc lại dữ liệu hợp lệ. Dùng `trial-notebook.ts` xuất CSV và không gửi dữ liệu ra mạng.
5. Khi đã duyệt nội dung, bật `inline: true` để `ScienceReading.astro` chọn đúng trạm trong bài. Kiểm tra lối vào từ phòng và bài học; thử thao tác sai/đúng, tải CSV, lưu qua tải lại, màn hình 4:3 và 16:9, cùng thao tác chạm/bàn phím.

Sổ là của phiên tab hiện tại, không phải hệ thống quản lý lớp hoặc đồng bộ giữa các thiết bị. Luôn nhắc đây là mô phỏng và nêu phần kỹ năng thực hành thật mà mô hình không thay thế được.

## Ảnh lối vào và điểm bấm

`public/images/phong-thi-nghiem-goc-cua.webp` là ảnh minh họa do công cụ tạo ảnh dựng, không phải ảnh của một trường cụ thể. Đề bài tạo ảnh: góc nhìn từ cửa phòng Hóa THCS Việt Nam, ánh sáng thật, lối đi giữa, bàn thu khí ở trái và bàn giấy chỉ thị ở phải, không người, không chữ. Hai vùng bấm khai báo trong `src/pages/phong-thi-nghiem/index.astro` dựa trên vị trí bàn trong ảnh. Nếu đổi ảnh hay thêm bàn, kiểm tra lại tọa độ trên điện thoại và máy tính; luôn giữ liên kết văn bản bên dưới.
