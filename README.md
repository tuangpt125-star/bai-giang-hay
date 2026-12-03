# Bài Giảng Hay

Website học **Khoa học tự nhiên lớp 7–8**, gồm Vật lí, Hóa học và Sinh học theo bộ sách *Kết nối tri thức với cuộc sống*. Bài học có mục kiến thức, hoạt động trực quan và câu tự kiểm tra tùy nội dung. Kho Tài liệu dạy học gom slide và phiếu Bài 5–6, 12 phiếu luyện tập và đề ôn Hóa 8 có đáp án tách tệp.

## Chạy trên máy

Cần Node.js 22.12 trở lên.

```sh
npm ci
npm run dev
npm run build
```

Astro xuất website tĩnh vào `dist/`. Sau khi build, chạy `npm run check:downloads` để kiểm tra các liên kết bài học, liên kết tải và tệp PDF trong kho tài liệu trong bản xuất. `npm run check:lab-routes` kiểm tra đường giữa bài học, trạm, Góc giáo viên, phiếu, đáp án và bộ in. GitHub Actions chạy cả hai bước và bộ kiểm tra trình duyệt trên pull request với tiền tố `/bai-giang-hay` để kiểm tra đường dẫn kiểu GitHub Pages.

Để kiểm tra luồng Chiếu lớp, đo mẫu và chọn bộ in bằng Chromium sau khi build:

```sh
npx playwright install chromium
npm run test:browser
```

Dùng cùng `ASTRO_BASE` khi build và khi chạy các kiểm tra.

## Cấu trúc nội dung

```text
content/ket-noi-tri-thuc/lop-{07,08}/khoa-hoc-tu-nhien/
├── book.json
└── bai-hoc/
src/
├── content.config.ts
├── layouts/
└── pages/
```

`book.json` lưu các chương, thứ tự bài, slug và khoảng trang in. Khi có tệp `bai-hoc/<slug>.mdx`, trang bài sẽ hiện bản đọc HTML. Tệp MDX cần có trường `title` trong frontmatter. Hình, công thức và bảng của bài được đặt trực tiếp trong nội dung. Các bài Hóa và Sinh tự biên soạn cũng có thể lấy nội dung từ `src/science/`. Trang hiển thị trạng thái chuẩn bị nếu chưa có nội dung từ cả hai nguồn.

Bản xem riêng tư chứa các bài đọc HTML cùng hình và bảng trong bài. Repo GitHub công khai chứa giao diện, cấu hình, mục lục và các bài đọc tự biên soạn đã được bổ sung.

[Nguồn mục lục lớp 7](https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-khoa-hoc-tu-nhien.4492017677) · [Nguồn mục lục lớp 8](https://online.pubhtml5.com/ngvcn/wlly/#p=5)

## Bài đọc theo sách giáo khoa

Bài 1–12 Hóa 8 có bản đọc chi tiết tự biên soạn, gồm toàn bộ mạch kiến thức cốt lõi, ví dụ từng bước, luyện tập có lời giải và gợi ý dạy. Các mục đối chiếu từng trang nằm trong [bảng rà soát nội dung](docs/coverage-hoa-8.md). Không dùng slide hay phiếu rút gọn để thay bản bài dạy hoặc chép nguyên văn sách.

## Mở bài mẫu trong Soạn bài

Chọn Bài 5 hoặc 6 Hóa 8 rồi bấm **Dùng bài mẫu**. Mỗi bài có mẫu slide và giáo án. Bản mẫu chỉnh sửa được lưu riêng theo từng bài và chế độ trên trình duyệt đang dùng. **Về bản đang soạn** mở lại bản nháp cũ mà không ghi đè.

Mục **Sao lưu bản nháp** cho phép tải tệp JSON có nội dung chỉnh sửa được. Khi mở lại tệp, chọn cùng bài, chế độ và bản cá nhân hoặc bản mẫu.

## Tạo lại slide và phiếu bài tập Hóa 8

Các tệp PDF tĩnh được lưu trong `public/tai-lieu/`; không cần Python để build hoặc chạy website. Nội dung Bài 5 nằm trong trình tạo PDF, còn nội dung Bài 6 nằm trong `scripts/hoa8_bai6_material.py`. Sau khi chỉnh nội dung, chạy:

```sh
python -m pip install reportlab
python scripts/generate-hoa-8-bai-5-pdfs.py --bai 5
python scripts/generate-hoa-8-bai-5-pdfs.py --bai 6
```

Cần font DejaVu Sans và DejaVu Sans Bold. Nếu font không nằm ở `/usr/share/fonts/truetype/dejavu`, đặt biến `DEJAVU_FONT_DIR` thành đường dẫn thư mục chứa hai tệp TTF.

Để đưa bộ tài liệu mới lên kho và trang bài, thêm mục tương ứng trong `src/materials/lessons.json`. Dùng trường `studentWorksheet` cho tệp riêng chỉ có đề để phát cho học sinh. Thử lại bằng `npm run build` rồi `npm run check:downloads`.
