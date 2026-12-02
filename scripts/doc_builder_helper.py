import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

# Colors
COLOR_BLACK = RGBColor(10, 10, 10)
COLOR_ORANGE = RGBColor(255, 114, 2)
COLOR_DARK_GREY = RGBColor(60, 60, 60)
COLOR_MUTED = RGBColor(113, 113, 122)

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_color)
    tcPr.append(shd)

def create_base_document():
    doc = docx.Document()
    # Set standard margins (0.75 in)
    for section in doc.sections:
        section.top_margin = Inches(0.75)
        section.bottom_margin = Inches(0.75)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
    
    # Configure Normal style
    style_normal = doc.styles['Normal']
    style_normal.font.name = 'Segoe UI'
    style_normal.font.size = Pt(10)
    style_normal.font.color.rgb = COLOR_BLACK
    style_normal.paragraph_format.line_spacing = 1.15
    style_normal.paragraph_format.space_after = Pt(4)

    return doc

def add_header_footer(doc, doc_title, doc_code):
    section = doc.sections[0]
    header = section.header
    p_head = header.paragraphs[0]
    p_head.text = f"LOOKTOP  |  {doc_code}  •  {doc_title}"
    p_head.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_head.runs[0].font.name = 'Segoe UI'
    p_head.runs[0].font.size = Pt(8.5)
    p_head.runs[0].font.color.rgb = COLOR_MUTED

    footer = section.footer
    p_foot = footer.paragraphs[0]
    p_foot.text = "Confidential  •  LookTop Retail Pvt. Ltd.  •  Consolidated Specification v2.0 (November 2026)"
    p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_foot.runs[0].font.name = 'Segoe UI'
    p_foot.runs[0].font.size = Pt(8)
    p_foot.runs[0].font.color.rgb = COLOR_MUTED

def add_cover(doc, doc_number, title, subtitle, scope_summary):
    # Brand logo if exists
    logo_path = "public/brand/looktop-wolf-black-bg.png"
    if os.path.exists(logo_path):
        p_logo = doc.add_paragraph()
        p_logo.alignment = WD_ALIGN_PARAGRAPH.LEFT
        doc.add_picture(logo_path, width=Inches(0.9))

    p_num = doc.add_paragraph()
    p_num.paragraph_format.space_before = Pt(12)
    p_num.paragraph_format.space_after = Pt(2)
    r_num = p_num.add_run(f"LOOKTOP SPECIFICATION SUITE  •  DOCUMENT {doc_number}")
    r_num.font.name = 'Segoe UI'
    r_num.font.size = Pt(10)
    r_num.font.bold = True
    r_num.font.color.rgb = COLOR_ORANGE

    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_after = Pt(4)
    r_title = p_title.add_run(title)
    r_title.font.name = 'Segoe UI'
    r_title.font.size = Pt(22)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_BLACK

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(14)
    r_sub = p_sub.add_run(subtitle)
    r_sub.font.name = 'Segoe UI'
    r_sub.font.size = Pt(12)
    r_sub.font.color.rgb = COLOR_DARK_GREY

    # Meta card / table
    table = doc.add_table(rows=4, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    meta = [
        ("Platform Version", "LookTop Core Monolith v2.0 (Consolidated & Rebuilt)"),
        ("Date / Effective", "29 November 2026"),
        ("Status / Governance", "Approved Baseline Specification"),
        ("Consolidation Scope", scope_summary)
    ]
    for i, (k, v) in enumerate(meta):
        cell_k, cell_v = table.rows[i].cells
        cell_k.width = Inches(2.0)
        cell_v.width = Inches(5.0)
        cell_k.text = k
        cell_v.text = v
        set_cell_background(cell_k, "F4F4F5")
        set_cell_background(cell_v, "FAFAFA")
        cell_k.paragraphs[0].runs[0].font.bold = True
        cell_k.paragraphs[0].runs[0].font.size = Pt(9)
        cell_v.paragraphs[0].runs[0].font.size = Pt(9)

    doc.add_paragraph().paragraph_format.space_after = Pt(16)

def add_heading_1(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.name = 'Segoe UI'
    r.font.size = Pt(15)
    r.font.bold = True
    r.font.color.rgb = COLOR_BLACK
    return p

def add_heading_2(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.name = 'Segoe UI'
    r.font.size = Pt(12)
    r.font.bold = True
    r.font.color.rgb = COLOR_ORANGE
    return p

def add_heading_3(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.name = 'Segoe UI'
    r.font.size = Pt(10.5)
    r.font.bold = True
    r.font.color.rgb = COLOR_DARK_GREY
    return p

def add_callout(doc, text, title=None, alert_type="IMPORTANT"):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    cell.width = Inches(7.0)
    set_cell_background(cell, "FFF7ED" if alert_type == "IMPORTANT" else "F4F4F5")
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    if title:
        r_t = p.add_run(f"[{alert_type}] {title}\n")
        r_t.font.bold = True
        r_t.font.size = Pt(9.5)
        r_t.font.color.rgb = COLOR_ORANGE if alert_type == "IMPORTANT" else COLOR_BLACK
    r_body = p.add_run(text)
    r_body.font.size = Pt(9)
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_table_data(doc, headers, rows_data, col_widths=None):
    tbl = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False

    # Header Row
    hdr_cells = tbl.rows[0].cells
    for i, h in enumerate(headers):
        hdr_cells[i].text = h
        set_cell_background(hdr_cells[i], "18181B")
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for r in p.runs:
            r.font.bold = True
            r.font.size = Pt(9)
            r.font.color.rgb = RGBColor(255, 255, 255)
        if col_widths and i < len(col_widths):
            hdr_cells[i].width = Inches(col_widths[i])

    # Data Rows
    for r_idx, row in enumerate(rows_data):
        row_cells = tbl.rows[r_idx + 1].cells
        bg_col = "FFFFFF" if r_idx % 2 == 0 else "F9F9FB"
        for c_idx, val in enumerate(row):
            row_cells[c_idx].text = str(val)
            set_cell_background(row_cells[c_idx], bg_col)
            p = row_cells[c_idx].paragraphs[0]
            for r in p.runs:
                r.font.size = Pt(8.5)
                r.font.color.rgb = COLOR_BLACK
            if col_widths and c_idx < len(col_widths):
                row_cells[c_idx].width = Inches(col_widths[c_idx])

    doc.add_paragraph().paragraph_format.space_after = Pt(8)

print("Doc builder helper successfully created!")
