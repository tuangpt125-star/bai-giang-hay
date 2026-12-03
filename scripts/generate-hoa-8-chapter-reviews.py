#!/usr/bin/env python3
"""Export chapter reviews and lesson practice from their MDX sources (ReportLab, DejaVu Sans)."""
from pathlib import Path
import json
import os
import re
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Flowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer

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

class LessonBookmark(Flowable):
    """Give readers a clickable outline without changing printed layout."""

    def __init__(self, lesson, name):
        super().__init__()
        self.lesson = lesson
        self.name = name
        self.width = self.height = 0

    def draw(self):
        key = f"bai-{self.lesson}"
        self.canv.bookmarkPage(key)
        self.canv.addOutlineEntry(f"Bài {self.lesson}. {self.name}", key, level=0, closed=False)


def lesson_exercises(slug):
    text = (BOOK / f"{slug}.mdx").read_text(encoding="utf8")
    exercise = re.split(r"(?m)^## Luyện tập (?:và lời giải|từ cơ bản đến vận dụng)$", text, maxsplit=1)[1]
    questions, solutions = exercise.split("<details", 1)
    solutions = solutions.split("</summary>", 1)[1].split("</details>", 1)[0]
    rows = lambda block: re.findall(r"(?m)^\d+\. .+$", block)
    q, a = rows(questions), rows(solutions)
    assert len(q) == len(a) == 5, slug
    return q, a


def export_lesson_packs():
    catalog = json.loads((BOOK.parent / "book.json").read_text(encoding="utf8"))
    lessons = [item for chapter in catalog["chapters"] for item in chapter["lessons"]
               if chapter["subject"] == "hoa-hoc"]
    assert [item["number"] for item in lessons] == list(range(1, 13))
    questions, answers = [], []
    for item in lessons:
        no, name, slug = item["number"], item["title"], item["slug"]
        q, a = lesson_exercises(slug)
        for doc, kicker in ((questions, "PHIẾU LUYỆN TẬP  ·  HÓA 8"), (answers, "ĐÁP ÁN  ·  HÓA 8")):
            if doc:
                doc.append(PageBreak())
            doc.extend([LessonBookmark(no, name), paragraph(kicker, label),
                        paragraph(f"Bài {no}. {name}", title)])
        questions.append(paragraph("Họ và tên: ............................................................. Lớp: ............."))
        for exercise in q:
            questions.append(paragraph(exercise))
            for _ in range(3):
                questions.append(paragraph(".............................................................................................................................."))
            questions.append(Spacer(1, 3))
        answers.append(paragraph("Lời giải và gợi ý đối chiếu với bài đọc. Chấp nhận cách trình bày tương đương."))
        answers.extend(paragraph(answer) for answer in a)
    render("12-phieu-luyen-tap-hoa-8.pdf", "12 phiếu luyện tập Hóa 8", questions)
    render("dap-an-12-phieu-hoa-8.pdf", "Đáp án 12 phiếu Hóa 8", answers)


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
    export_lesson_packs()

if __name__ == "__main__":
    main()
