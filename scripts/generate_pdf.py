"""Gera o PDF consolidado a partir dos documentos e do código desta versão.

Requer reportlab e Pillow. Execute após render_diagrams.py e a captura das telas.
"""
from pathlib import Path
import html
import json
import re
import textwrap
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Image, LongTable, TableStyle, Preformatted, KeepTogether
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "entrega"
OUT.mkdir(exist_ok=True)
FONT = Path("/usr/share/fonts/truetype/dejavu")
pdfmetrics.registerFont(TTFont("DVS", str(FONT / "DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("DVS-Bold", str(FONT / "DejaVuSans-Bold.ttf")))
pdfmetrics.registerFont(TTFont("DVM", str(FONT / "DejaVuSansMono.ttf")))
pdfmetrics.registerFontFamily("DVS", normal="DVS", bold="DVS-Bold", italic="DVS", boldItalic="DVS-Bold")
styles = getSampleStyleSheet()
for name in ["Normal", "BodyText", "Heading1", "Heading2", "Heading3", "Title"]:
    styles[name].fontName = "DVS" if name in ["Normal", "BodyText"] else "DVS-Bold"
    styles[name].textColor = colors.HexColor("#111827")
styles["BodyText"].fontSize = 9
styles["BodyText"].leading = 14
styles["BodyText"].spaceAfter = 7
styles["Heading1"].fontSize = 19
styles["Heading1"].leading = 25
styles["Heading1"].spaceBefore = 14
styles["Heading2"].fontSize = 13
styles["Heading2"].leading = 18
styles["Heading3"].fontSize = 10
styles["Heading3"].leading = 15
styles.add(ParagraphStyle("Cell", fontName="DVS", fontSize=8, leading=12))
styles.add(ParagraphStyle("Caption", fontName="DVS", fontSize=8, leading=12, spaceAfter=10, textColor=colors.HexColor("#4b5563")))
styles.add(ParagraphStyle("CodeSmall", fontName="DVM", fontSize=6.8, leading=9.2, spaceAfter=10))
styles.add(ParagraphStyle("CoverSmall", fontName="DVS", fontSize=11, leading=17, alignment=TA_CENTER, spaceAfter=12))

WIDTH = A4[0] - 88
story = []
figures = json.loads((ROOT / "docs/figuras/index.json").read_text()) if (ROOT / "docs/figuras/index.json").exists() else []
figure_index = 0

def rich(text):
    text = html.escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`([^`]+)`", r"<font name='DVM'>\1</font>", text)
    text = re.sub(r"\[([^]]+)\]\(([^)]+)\)", r"\1", text)
    return text

def picture(path, caption=None, maxheight=500):
    p = Path(path)
    with PILImage.open(p) as im:
        w, h = im.size
    scale = min(WIDTH / w, maxheight / h)
    story.append(Image(str(p), width=w * scale, height=h * scale))
    if caption:
        story.append(Paragraph(rich(caption), styles["Caption"]))
    story.append(Spacer(1, 10))

def codeblock(code):
    wrapped = []
    for line in code.expandtabs(2).splitlines():
        wrapped += textwrap.wrap(line, width=110, replace_whitespace=False, drop_whitespace=False) or [""]
    story.append(Preformatted("\n".join(wrapped), styles["CodeSmall"]))

def markdown(path, newpage=True):
    global figure_index
    if newpage:
        story.append(PageBreak())
    lines = Path(path).read_text().splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line.startswith("```"):
            kind = line[3:].strip()
            buf = []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                buf.append(lines[i]); i += 1
            if kind in ["mermaid", "plantuml"] and figure_index < len(figures):
                picture(ROOT / figures[figure_index]["path"], f"Diagrama {figure_index + 1}. Fonte: implementação Larica desta versão.", maxheight=510)
                figure_index += 1
            elif kind not in ["mermaid", "plantuml"]:
                codeblock("\n".join(buf))
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r"[: -]+", c) for c in cells):
                    rows.append(cells)
                i += 1
            if rows:
                n = max(map(len, rows))
                rows = [r + [""] * (n - len(r)) for r in rows]
                if n == 3:
                    widths = [WIDTH * .25, WIDTH * .20, WIDTH * .55]
                elif n == 2:
                    widths = [WIDTH * .28, WIDTH * .72]
                else:
                    widths = [WIDTH / n] * n
                data = [[Paragraph(rich(c), styles["Cell"]) for c in row] for row in rows]
                table = LongTable(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
                table.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f3f4f6")),
                    ("GRID", (0, 0), (-1, -1), .4, colors.HexColor("#d9d9d9")),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                    ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ]))
                story.extend([table, Spacer(1, 12)])
            continue
        elif line.startswith("#"):
            level = min(len(line) - len(line.lstrip("#")), 3)
            story.append(Paragraph(rich(line.lstrip("# ")), styles[f"Heading{level}"]))
        elif line.startswith("!["):
            match = re.search(r"!\[([^]]*)\]\(([^)]+)\)", line)
            if match:
                picture(Path(path).parent / match.group(2), match.group(1), maxheight=330)
        else:
            if re.match(r"^[-*] ", line):
                line = "• " + line[2:]
            story.append(Paragraph(rich(line), styles["BodyText"]))
        i += 1

story.append(Spacer(1, 65))
picture(ROOT / "docs/assets/larica-logo.png", maxheight=145)
story.append(Spacer(1, 30))
story.append(Paragraph("Documentação final do projeto", styles["Title"]))
story.append(Paragraph("Luan de Sordi Rebuli<br/>Hiran Zanatta Filho", styles["CoverSmall"]))
story.append(Paragraph("Projetos Orientados a Objetos<br/>Prof. Carlos Magno Nunes<br/>IFPR Campus Paranaguá", styles["CoverSmall"]))
story.append(Spacer(1, 32))
story.append(Paragraph("Versão de demonstração<br/>25 de novembro de 2026", styles["CoverSmall"]))

for name in ["PLANEJAMENTO.md", "DIAGRAMAS.md", "RELATORIO-TESTES.md", "API-IMPLEMENTADA.md", "MANUAL-OPERACAO.md", "ENCERRAMENTO.md"]:
    path = ROOT / "docs" / name
    if path.exists():
        markdown(path)

story.append(PageBreak())
story.append(Paragraph("Código fonte comentado", styles["Heading1"]))
story.append(Paragraph("O apêndice registra os arquivos de implementação, testes e configuração da versão entregue. O pacote do projeto contém os mesmos arquivos editáveis, o catálogo e o arquivo de dependências para instalação.", styles["BodyText"]))
sources = [ROOT / "package.json"]
for app in ["api", "web"]:
    base = ROOT / "apps" / app
    sources.extend(sorted(p for p in base.rglob("*") if p.is_file() and p.suffix in [".ts", ".tsx", ".css", ".html", ".json"] and not any(x in p.relative_to(base).parts for x in ["node_modules", "dist", "public"]) and p.name not in ["pedidos.json", "tsconfig.tsbuildinfo"]))
for path in sources:
    story.append(Paragraph(html.escape(str(path.relative_to(ROOT))), styles["Heading2"]))
    codeblock(path.read_text())

def footer(canvas, doc):
    canvas.setFont("DVS", 7)
    canvas.setFillColor(colors.HexColor("#6b7280"))
    canvas.drawString(44, 25, "Larica • Projetos Orientados a Objetos • IFPR Paranaguá")
    canvas.drawRightString(A4[0] - 44, 25, str(doc.page))

target = OUT / "larica-documentacao.pdf"
SimpleDocTemplate(str(target), pagesize=A4, leftMargin=44, rightMargin=44, topMargin=40, bottomMargin=42, title="Larica Documentação final do projeto", author="Luan de Sordi Rebuli e Hiran Zanatta Filho").build(story, onFirstPage=footer, onLaterPages=footer)
print(target)
