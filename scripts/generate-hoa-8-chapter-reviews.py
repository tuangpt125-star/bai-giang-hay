#!/usr/bin/env python3
"""Export the chapter-end practice from its MDX source (ReportLab, DejaVu Sans)."""
from pathlib import Path
import os
import re
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / "content/ket-noi-tri-thuc/lop-08/khoa-hoc-tu-nhien/bai-hoc"
OUTPUT = ROOT / "public/tai-lieu/on-tap-hoa-8"
FONTS = Path(os.environ.get("DEJAVU_FONT_DIR", "/usr/share/fonts/truetype/dejavu"))
CHAPTERS = [
    ("I", "1", "Phản ứng hoá học", "toc-do-phan-ung-va-chat-xuc-tac"),
    ("II", "2", "Một số hợp chất thông dụng", "phan-bon-hoa-hoc"),
]

pdfmetrics.registerFont(TTFont("DejaVu", FONTS / "DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", FONTS / "DejaVuSans-Bold.ttf"))
pdfmetrics.registerFontFamily("DejaVu", normal="DejaVu", bold="DejaVu-Bold")
ink, green, light = map(colors.HexColor, ["#1a2e3d", "#125c51", "#a9baba"])
body = ParagraphStyle("body", fontName="DejaVu", fontSize=10.5, leading=16, spaceAfter=8, alignment=TA_LEFT, textColor=ink)
label = ParagraphStyle("label", parent=body, fontName="DejaVu-Bold", fontSize=11, leading=16, textColor=green, spaceAfter=4)
title = ParagraphStyle("title", parent=label, fontSize=19, leading=25, textColor=ink, spaceAfter=12)

def paragraph(text, style=body):
    return Paragraph(re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(text)), style)

def extract(chapter, slug):
    text = (BOOK / f"{slug}.mdx").read_text(encoding="utf8").split(f"## Ôn tập cuối Chương {chapter}\n", 1)[1]
    a, b = text.split("### Phần A. Chọn một đáp án (3 điểm)\n", 1)
    multiple, b = b.split("### Phần B. Trình bày lời giải (7 điểm)\n", 1)
    written, b = b.split('<details className="lesson-answer" data-review-answers>', 1)
    answers = b.split("</summary>", 1)[1].split("</details>", 1)[0]
    options = [line for line in multiple.splitlines() if line]
    written = [line for line in written.splitlines() if line]
    answer_lines = [line.removeprefix("- ") for line in answers.splitlines() if line]
    assert len(options) == 6 and len(written) == 3 and len(answer_lines) >= 5
    return a.strip().split("\n\n", 1)[0], options, written, answer_lines

def page_margin(canvas, doc):
    w, h = A4
    canvas.setStrokeColor(light)
    canvas.line(44, 40, w - 44, 40)
    canvas.setFillColor(green)
    canvas.setFont("DejaVu", 8)
    canvas.drawString(44, 25, "BÀI GIẢNG HAY  ·  KHOA HỌC TỰ NHIÊN 8")
    canvas.drawRightString(w - 44, 25, str(doc.page))

def render(name, info, items):
    doc = SimpleDocTemplate(
        str(OUTPUT / name), pagesize=A4, title=info,
        leftMargin=43, rightMargin=43, topMargin=49, bottomMargin=56,
        invariant=True,
    )
    doc.build(items, onFirstPage=page_margin, onLaterPages=page_margin)

def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for chapter, suffix, name, slug in CHAPTERS:
        intro, questions, written, answers = extract(chapter, slug)
        student = [
            paragraph("TỰ KIỂM TRA  ·  35 PHÚT  ·  THANG ĐIỂM 10", label),
            paragraph(f"Ôn Chương {chapter}: {name}", title),
            paragraph("Họ và tên: .....................................................................   Lớp: ............."),
            paragraph(intro.replace("**Tự kiểm tra 35 phút · Thang điểm 10.** ", "", 1)),
            paragraph("Phần A · Chọn một đáp án (3 điểm)", label),
        ]
        for q in questions:
            parts = re.split(r" (?=[ABCD]\. )", q)
            assert len(parts) == 5, q
            q1 = "<b>" + escape(parts[0]) + "</b>"
            opts = "<br/>".join(escape(x) for x in parts[1:])
            student.append(Paragraph(q1 + "<br/>" + opts, body))
        student.extend([PageBreak(), paragraph(f"Ôn Chương {chapter}: Phần B (7 điểm)", title)])
        for q in written:
            student.append(paragraph(q))
            for _ in range(5):
                student.append(paragraph(".............................................................................................................................."))
            student.append(Spacer(1, 4))
        key = [
            paragraph("DÀNH CHO GIÁO VIÊN", label),
            paragraph(f"Đáp án và thang điểm · Chương {chapter}", title),
        ] + [paragraph(line) for line in answers]
        render(f"de-on-chuong-{suffix}.pdf", f"Đề ôn Chương {chapter}", student)
        render(f"dap-an-chuong-{suffix}.pdf", f"Đáp án Chương {chapter}", key)

if __name__ == "__main__":
    main()
