"""Render the Turkish project introduction with ReportLab and local TrueType fonts."""

from html import escape
from pathlib import Path
import os
import re

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate


def register_fonts():
    windows = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    linux = Path("/usr/share/fonts/truetype/dejavu")
    mac = Path("/System/Library/Fonts/Supplemental")
    pairs = [
        (windows / "arial.ttf", windows / "arialbd.ttf"),
        (linux / "DejaVuSans.ttf", linux / "DejaVuSans-Bold.ttf"),
        (mac / "Arial.ttf", mac / "Arial Bold.ttf"),
    ]
    for normal, bold in pairs:
        if normal.is_file() and bold.is_file():
            pdfmetrics.registerFont(TTFont("TaskFlow", normal))
            pdfmetrics.registerFont(TTFont("TaskFlowBold", bold))
            pdfmetrics.registerFontFamily("TaskFlow", normal="TaskFlow", bold="TaskFlowBold")
            return
    raise SystemExit("Install Arial or DejaVu Sans TrueType fonts to render the introduction.")


def inline(text):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(text)).replace("\n", "<br/>")


def footer(canvas, document):
    canvas.saveState()
    y = 42
    canvas.setStrokeColor(HexColor("#CCD8DA"))
    canvas.line(document.leftMargin, y + 13, A4[0] - document.rightMargin, y + 13)
    canvas.setFont("TaskFlow", 8)
    canvas.setFillColor(HexColor("#4B5B61"))
    canvas.drawString(document.leftMargin, y, "Backend Geliştirme Proje Envanteri")
    canvas.drawRightString(A4[0] - document.rightMargin, y, str(document.page))
    canvas.restoreState()


def render(source, output):
    register_fonts()
    ink = HexColor("#162833")
    accent = HexColor("#185E63")
    body = ParagraphStyle("Body", fontName="TaskFlow", fontSize=10.5, leading=15,
                          alignment=TA_LEFT, textColor=ink, spaceAfter=7)
    title = ParagraphStyle("Title", parent=body, fontName="TaskFlowBold", fontSize=31,
                           leading=35, textColor=ink, spaceAfter=6)
    subtitle = ParagraphStyle("Subtitle", parent=body, fontSize=13, leading=17,
                              textColor=accent, spaceAfter=15)
    meta = ParagraphStyle("Details", parent=body, fontSize=9.8, leading=15,
                          borderColor=HexColor("#CCD8DA"), borderWidth=0.6,
                          borderPadding=9, backColor=HexColor("#F4F8F8"), spaceAfter=13)
    heading = ParagraphStyle("Section", parent=body, fontName="TaskFlowBold", fontSize=11,
                             leading=15, textColor=accent, spaceBefore=5, spaceAfter=3,
                             keepWithNext=True)

    title_text, subtitle_text, metadata, *sections = source.read_text(encoding="utf-8").strip().split("\n\n")
    content = [Paragraph(escape(title_text.removeprefix("# ")), title),
               Paragraph(escape(subtitle_text), subtitle), Paragraph(inline(metadata), meta)]
    for block in sections:
        if block.startswith("## "):
            content.append(Paragraph(escape(block.removeprefix("## ")), heading))
        else:
            content.append(Paragraph(inline(block), body))

    document = SimpleDocTemplate(str(output), pagesize=A4, title="TaskFlow | Proje Tanıtımı",
                                 author="Emre Dönmez", leftMargin=49, rightMargin=49,
                                 topMargin=48, bottomMargin=69)
    document.build(content, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    docs = Path(__file__).resolve().parent.parent / "docs"
    name = "Backend-Gelistirme-Proje-Envanteri"
    render(docs / f"{name}.md", docs / f"{name}.pdf")
