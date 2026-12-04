#!/usr/bin/env python3
"""Regenerate the original PDFs for Bài 5 (default) or Bài 6."""
import argparse
import os
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--bai", type=int, choices=(5, 6), default=5)
number = parser.parse_args().bai
target = root / f"public/tai-lieu/hoa-8-bai-{number}"
target.mkdir(parents=True, exist_ok=True)
font_dir = Path(os.environ.get("DEJAVU_FONT_DIR", "/usr/share/fonts/truetype/dejavu"))
for font in ("DejaVuSans", "DejaVuSans-Bold"):
    pdfmetrics.registerFont(TTFont(font, font_dir / f"{font}.ttf"))

ink, teal, muted, pale = map(HexColor, ("#163044", "#00665F", "#42586A", "#E7F5F2"))
line = HexColor("#B1C0CA")
title = "Định luật bảo toàn khối lượng và phương trình hoá học"

def para(c, value, x, top, width, size=19, color=ink, bold=False):
    style = ParagraphStyle("body", fontName="DejaVuSans-Bold" if bold else "DejaVuSans",
                           fontSize=size, leading=size * 1.38, textColor=color)
    p = Paragraph(escape(value), style)
    _, h = p.wrap(width, 1000)
    p.drawOn(c, x, top - h)
    return top - h

def box(c, x, y, w, h, color=pale):
    c.setFillColor(color)
    c.roundRect(x, y, w, h, 12, fill=1, stroke=0)

def footer(c, w, text):
    c.setStrokeColor(line)
    c.line(40, 41, w-40, 41)
    para(c, text, 40, 34, w-80, 9, muted)

slides = [
    ("Khởi động", title, [
        ("Câu hỏi", "Một phản ứng sinh khí. Vì sao cân có thể chỉ ít hơn khi bình để hở?"),
        ("Sau bài này", "Giải thích được sự bảo toàn khối lượng và cân bằng được phương trình đơn giản."),
    ]),
    ("01 · Bảo toàn khối lượng", "Cân cả những chất không nhìn thấy", [
        ("Định luật", "Tổng khối lượng các chất tham gia bằng tổng khối lượng các sản phẩm."),
        ("Bình kín và bình hở", "Nếu cân cả hệ kín, khí vẫn nằm trong hệ. Nếu khí thoát ra khỏi phần đem cân, số chỉ có thể giảm."),
        ("Tính nhanh", "18 g chất tham gia tạo 14 g chất lỏng và khí. Khối lượng khí là 18 − 14 = 4 g, nếu đó là hai sản phẩm duy nhất."),
    ]),
    ("02 · Viết đúng công thức", "Chỉ đổi hệ số, không đổi chỉ số", [
        ("Sơ đồ phản ứng", "H₂ + O₂ → H₂O"),
        ("Hệ số và chỉ số", "Trong 2H₂O, hệ số 2 nhân cả công thức: tổng cộng 4 H và 2 O."),
        ("Lỗi hay gặp", "Đổi H₂O thành H₂O₂ là đổi chất. Khi cân bằng, giữ nguyên công thức từng chất."),
    ]),
    ("03 · Ví dụ từng bước", "Cân bằng phương trình tạo nước", [
        ("Bước 1 · Cân bằng O", "H₂ + O₂ → 2H₂O. Bên phải đã có 2 O, nhưng cũng có 4 H."),
        ("Bước 2 · Cân bằng H", "2H₂ + O₂ → 2H₂O. Hai vế đều có 4 H và 2 O."),
        ("Bước 3 · Kiểm tra", "Tỉ lệ hệ số là 2 : 1 : 2. Hệ số 1 không cần ghi."),
    ]),
    ("04 · Luyện tập nhanh", "Em thử trong 2 phút", [
        ("Câu 1", "Cân bằng: Mg + O₂ → MgO."),
        ("Câu 2", "Cân bằng: Fe + O₂ → Fe₂O₃."),
        ("Câu 3", "Một bình kín được cân trước và sau phản ứng sinh khí. Em dự đoán hai lần cân thế nào?"),
    ]),
    ("05 · Chốt bài", "Kiểm tra lại trước khi nộp", [
        ("Đáp án nhanh", "2Mg + O₂ → 2MgO; 4Fe + 3O₂ → 2Fe₂O₃."),
        ("Bình kín", "Nếu cân cả bình và không có chất ra vào, khối lượng trước và sau phản ứng bằng nhau."),
        ("Tự nhắc", "Viết đúng công thức → đặt hệ số → đếm nguyên tử mỗi nguyên tố ở hai vế."),
    ]),
]

questions = [
    ("1. Hiểu định luật", "Một phản ứng sinh khí xảy ra trong bình kín. So sánh khối lượng cả bình trước và sau phản ứng. Giải thích.", 2),
    ("2. Cân bằng phương trình", "a) Mg + O₂ → MgO.       b) Al + O₂ → Al₂O₃.", 2),
    ("3. Đọc hệ số", "Trong 3CO₂ có bao nhiêu nguyên tử carbon và oxygen? Vì sao không được đổi CO₂ thành CO để cân bằng?", 2),
    ("4. Tính khối lượng", "Tổng khối lượng chất tham gia là 25 g, tạo hai sản phẩm: 18 g chất lỏng và khí. Tính khối lượng khí.", 2),
    ("5. Sửa lỗi", "Một bạn viết H₂ + O₂ → H₂O₂ để cân bằng phản ứng tạo nước. Hãy giải thích lỗi và viết lại phương trình đúng.", 2),
]


answers = [
    ("1. Khối lượng không đổi", "Cân cả bình kín nên khí vẫn được tính vào khối lượng của hệ. Không có chất ra hay vào."),
    ("2. Hệ số tối giản", "a) 2Mg + O₂ → 2MgO. b) 4Al + 3O₂ → 2Al₂O₃. Mỗi ý đúng 1 điểm."),
    ("3. Nhân hệ số với cả công thức", "Có 3 C và 6 O. CO₂ và CO là hai chất khác nhau; không được đổi chỉ số trong công thức đã cho."),
    ("4. Khối lượng khí là 7 g", "Theo định luật bảo toàn khối lượng: 25 g = 18 g + khối lượng khí. Lấy 25 − 18 = 7 g."),
    ("5. Giữ nguyên công thức nước", "H₂O₂ không phải nước. Phương trình đúng: 2H₂ + O₂ → 2H₂O. Hai vế đều có 4 H và 2 O."),
]


if number == 6:
    from hoa8_bai6_material import answers, questions, slides, title

w, h = 960, 540
slide_file = "slide-bao-toan-khoi-luong.pdf" if number == 5 else "slide-tinh-theo-phuong-trinh.pdf"
c = Canvas(str(target / slide_file), pagesize=(w,h), invariant=True)
c.setTitle(f"Slide Hóa 8 · Bài {number}")
for i, (label, heading, parts) in enumerate(slides, 1):
    c.setFillColor(teal)
    c.rect(0, h - 10, w, 10, fill=1, stroke=0)
    para(c, label, 50, 500, 860, 16, teal, True)
    para(c, heading, 50, 462, 860, 32, ink, True)
    for j, (tag, body) in enumerate(parts):
        y = (270 if i == 1 else 308) - j * 98
        box(c, 50, y, 860, 89)
        top = para(c, tag, 70, y+84, 820, 15, teal, True)
        bottom = para(c, body, 70, top-5, 820, 18)
        assert bottom >= y + 5, (i, tag, bottom, y)
    footer(c, w, f"KHOA HỌC TỰ NHIÊN 8  /  BÀI {number}  /  {i:02d} / {len(slides):02d}")
    c.showPage()
c.save()

w, h = A4
def paper_heading(c, kicker, heading, sub):
    para(c, kicker, 40, h-37, w-80, 11, teal, True)
    y = para(c, heading, 40, h-62, w-80, 23, ink, True)
    return para(c, sub, 40, y-8, w-80, 11, muted) - 25

def ruled(c, y, count):
    c.setStrokeColor(line)
    for _ in range(count):
        y -= 22
        c.line(41, y, w-41, y)
    return y - 20

def question_sheet(c, footer_text):
    y = paper_heading(c, "PHIẾU HỌC TẬP  /  KHOA HỌC TỰ NHIÊN 8", title,
                      "Họ và tên: ............................................  Lớp: .............  Thời gian: khoảng 12 phút")
    for label, body, count in questions:
        y = para(c, label, 40, y, w-80, 12, ink, True)
        y = para(c, body, 40, y-4, w-80, 11)
        y = ruled(c, y, count)
    assert y > 40
    footer(c, w, footer_text)
    c.showPage()

c = Canvas(str(target / f"phieu-bai-tap-bai-{number}.pdf"), pagesize=A4, invariant=True)
c.setTitle(f"Phiếu bài tập Hóa 8 · Bài {number}")
question_sheet(c, "TRANG 1 / 2  ·  IN TRANG NÀY ĐỂ PHÁT CHO HỌC SINH")
y = paper_heading(c, f"DÀNH CHO GIÁO VIÊN  /  BÀI {number}", "Đáp án và gợi ý chữa bài",
                  "Mỗi câu 2 điểm. Chấp nhận cách giải thích tương đương, đúng khoa học.")
for label, body in answers:
    y = para(c, label, 40, y, w-80, 12, ink, True)
    y = para(c, body, 40, y-5, w-80, 11) - 22
footer(c, w, "TRANG 2 / 2  ·  ĐÁP ÁN, KHÔNG CẦN IN KÈM PHIẾU")
c.showPage()
c.save()

c = Canvas(str(target / f"phieu-hoc-sinh-bai-{number}.pdf"), pagesize=A4, invariant=True)
c.setTitle(f"Phiếu học sinh Hóa 8 · Bài {number}")
question_sheet(c, f"PHIẾU HỌC SINH  /  KHOA HỌC TỰ NHIÊN 8  /  BÀI {number}")
c.save()

