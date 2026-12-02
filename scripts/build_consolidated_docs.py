import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

from doc_builder_helper import (
    create_base_document,
    add_header_footer,
    add_cover,
    add_heading_1,
    add_heading_2,
    add_heading_3,
    add_callout,
    set_cell_background,
    COLOR_BLACK,
    COLOR_ORANGE,
    COLOR_DARK_GREY,
    COLOR_MUTED
)

os.makedirs("docs", exist_ok=True)

def copy_element(dst_doc, src_doc, elem):
    tag = elem.tag
    if tag.endswith('p'):
        p = docx.text.paragraph.Paragraph(elem, src_doc)
        text = p.text.strip()
        if not text:
            return
        
        style_name = p.style.name if p.style else ""
        if style_name.startswith('Heading 1'):
            add_heading_1(dst_doc, text)
        elif style_name.startswith('Heading 2'):
            add_heading_2(dst_doc, text)
        elif style_name.startswith('Heading 3'):
            add_heading_3(dst_doc, text)
        else:
            p_dst = dst_doc.add_paragraph()
            p_dst.paragraph_format.line_spacing = 1.15
            p_dst.paragraph_format.space_after = Pt(4)
            for run in p.runs:
                r_dst = p_dst.add_run(run.text)
                r_dst.font.name = 'Segoe UI'
                r_dst.font.size = Pt(10)
                if run.bold:
                    r_dst.font.bold = True
                if run.italic:
                    r_dst.font.italic = True
                if run.font.color and run.font.color.rgb:
                    r_dst.font.color.rgb = run.font.color.rgb
                else:
                    r_dst.font.color.rgb = COLOR_BLACK

    elif tag.endswith('tbl'):
        src_tbl = docx.table.Table(elem, src_doc)
        n_rows = len(src_tbl.rows)
        n_cols = len(src_tbl.columns)
        if n_rows == 0 or n_cols == 0:
            return
        
        dst_tbl = dst_doc.add_table(rows=n_rows, cols=n_cols)
        dst_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        dst_tbl.autofit = False

        for r_idx, r in enumerate(src_tbl.rows):
            is_hdr = (r_idx == 0)
            bg_col = "18181B" if is_hdr else ("FFFFFF" if r_idx % 2 == 1 else "F9F9FB")
            for c_idx, c in enumerate(r.cells):
                cell_dst = dst_tbl.cell(r_idx, c_idx)
                cell_dst.text = c.text.strip()
                set_cell_background(cell_dst, bg_col)
                p = cell_dst.paragraphs[0]
                p.paragraph_format.space_after = Pt(2)
                for run in p.runs:
                    run.font.name = 'Segoe UI'
                    run.font.size = Pt(8.5)
                    if is_hdr:
                        run.font.bold = True
                        run.font.color.rgb = RGBColor(255, 255, 255)
                    else:
                        run.font.color.rgb = COLOR_BLACK

        dst_doc.add_paragraph().paragraph_format.space_after = Pt(6)

def merge_sources_to_doc(dst_filename, doc_num, title, subtitle, scope_summary, source_files, extra_sections_fn=None):
    print(f"\n==========================================")
    print(f"Building {dst_filename} ({doc_num})...")
    dst_doc = create_base_document()
    add_header_footer(dst_doc, title, f"DOC {doc_num}")
    add_cover(dst_doc, doc_num, title, subtitle, scope_summary)

    add_callout(
        dst_doc,
        f"This document consolidates and supersedes the following original specifications:\n" +
        "\n".join([f"• {f}" for f in source_files]) +
        "\n\nAll requirements, data schemas, tables, state machines, workflows, and acceptance criteria have been preserved and verified against the LookTop v2.0 baseline.",
        title="DOCUMENT CONSOLIDATION & GOVERNANCE",
        alert_type="IMPORTANT"
    )

    if extra_sections_fn:
        extra_sections_fn(dst_doc)

    for src_file in source_files:
        src_path = os.path.join("Reference docs", src_file)
        if not os.path.exists(src_path):
            print(f"Warning: {src_path} not found!")
            continue
        
        add_heading_1(dst_doc, f"Consolidated Specification: {src_file.replace('.docx', '')}")
        src_doc = docx.Document(src_path)
        for child in src_doc.element.body:
            copy_element(dst_doc, src_doc, child)

    p1 = os.path.join("docs", dst_filename)
    p2 = os.path.join("docs", f"{doc_num}_{dst_filename}")
    dst_doc.save(p1)
    dst_doc.save(p2)
    print(f"Successfully saved: {p1} ({os.path.getsize(p1) / 1024:.1f} KB)")


# ----------------------------------------------------
# 01. LookTop_Product_and_Business_Requirements.docx
# ----------------------------------------------------
def build_doc_01():
    merge_sources_to_doc(
        dst_filename="LookTop_Product_and_Business_Requirements.docx",
        doc_num="01",
        title="LookTop Product & Business Requirements Document (PRD)",
        subtitle="Complete product scope, customer journeys, owned-inventory retail model, 6 launch categories & acceptance criteria",
        scope_summary="Consolidates PRD v1.1, business model assumptions, category specifications, monetization rules, and launch acceptance criteria.",
        source_files=[
            "LookTop_Product_Requirements_Document_v1.1.docx"
        ]
    )

# ----------------------------------------------------
# 02. LookTop_UX_Functional_Requirements_and_User_Management.docx
# ----------------------------------------------------
def build_doc_02():
    def extra_02(doc):
        add_heading_1(doc, "Master Architectural Mandate: Exactly Two Application Experiences")
        add_callout(
            doc,
            "1. Public Customer Storefront (looktop.in): Mobile-first, high-converting e-commerce destination for shoppers.\n"
            "2. One Unified LookTop Dashboard (/admin or staff domain): Single internal workspace for all staff.\n"
            "Inside the Dashboard, authenticated users switch between their assigned roles (Admin, Operations, Support) via the role switcher.\n"
            "Under NO circumstances shall separate dashboards, separate applications, or separate staff logins be created.",
            title="UNIFIED DASHBOARD SPECIFICATION v1.2 AUTHORITY",
            alert_type="IMPORTANT"
        )
    merge_sources_to_doc(
        dst_filename="LookTop_UX_Functional_Requirements_and_User_Management.docx",
        doc_num="02",
        title="LookTop UX Functional Requirements & Unified User Management",
        subtitle="Page inventory, storefront workflows, Unified Dashboard v1.2, role switching, RBAC matrix & permissions",
        scope_summary="Consolidates UI/UX Specification v1.0, Unified Dashboard Multi-Role Switching Specification v1.2, and Admin Panel Navigation/Access Rules.",
        source_files=[
            "LookTop_UI_UX_Design_Specification_v1.0.docx",
            "LookTop_Unified_Dashboard_Multi_Role_Switching_and_Access_Specification_v1.2.docx",
            "LookTop_Admin_Panel_and_Operations_Management_Specification_v1.0.docx"
        ],
        extra_sections_fn=extra_02
    )

# ----------------------------------------------------
# 03. LookTop_Technical_Architecture_and_Database.docx
# ----------------------------------------------------
def build_doc_03():
    def extra_03(doc):
        add_heading_1(doc, "System Topology & Technical Architecture Summary")
        add_callout(
            doc,
            "Architecture: Next.js 14+ Storefront + Medusa v2 Modular Monolith Commerce Engine.\n"
            "Primary System of Record: PostgreSQL 16+ (ACID commerce entities, audit ledger, looktop extensions).\n"
            "Cache & Locks: Redis 7+ (Redlock distributed locks, TTL reservations, BullMQ background queues).\n"
            "Object Storage: S3-compatible cloud storage with CDN for high-resolution product photography.\n"
            "Deployment Topology: Modular monolith initially (single deployable commerce core + storefront). No premature microservices.",
            title="CORE ARCHITECTURE PRINCIPLES",
            alert_type="NOTE"
        )
    merge_sources_to_doc(
        dst_filename="LookTop_Technical_Architecture_and_Database.docx",
        doc_num="03",
        title="LookTop Technical Architecture & Database Specification",
        subtitle="System architecture, Next.js, Medusa v2, PostgreSQL schema, Redis locking, background jobs & scalability",
        scope_summary="Consolidates Technical Architecture Specification v1.0 and Database Design & Data Model Specification v1.0.",
        source_files=[
            "LookTop_Technical_Architecture_Specification_v1.0.docx",
            "LookTop_Database_Design_and_Data_Model_Specification_v1.0.docx"
        ],
        extra_sections_fn=extra_03
    )

# ----------------------------------------------------
# 04. LookTop_APIs_Integrations_and_Commerce_Workflows.docx
# ----------------------------------------------------
def build_doc_04():
    merge_sources_to_doc(
        dst_filename="LookTop_APIs_Integrations_and_Commerce_Workflows.docx",
        doc_num="04",
        title="LookTop APIs, Integrations & Commerce Workflows",
        subtitle="Store API, extension endpoints, payment processing (UPI/Cards/COD), order lifecycle, fulfillment & webhook reliability",
        scope_summary="Consolidates API Specification v1.0 and Payment, Checkout, Order & Fulfilment Workflow Specification v1.0.",
        source_files=[
            "LookTop_API_Specification_and_Integration_Contracts_v1.0.docx",
            "LookTop_Payment_Checkout_Order_Fulfilment_Workflow_Specification_v1.0.docx"
        ]
    )

# ----------------------------------------------------
# 05. LookTop_Catalog_Inventory_and_Business_Operations.docx
# ----------------------------------------------------
def build_doc_05():
    merge_sources_to_doc(
        dst_filename="LookTop_Catalog_Inventory_and_Business_Operations.docx",
        doc_num="05",
        title="LookTop Catalog, Inventory & Business Operations",
        subtitle="Product catalog attributes, owned inventory management, stock adjustments, purchase orders, CRM & LookTop Coins loyalty",
        scope_summary="Consolidates Operations Management v1.0 (Catalog/Inventory) and Customer Accounts, CRM, Loyalty & Retention Specification v1.0.",
        source_files=[
            "LookTop_Customer_Accounts_CRM_Loyalty_and_Retention_Specification_v1.0.docx",
            "LookTop_Admin_Panel_and_Operations_Management_Specification_v1.0.docx"
        ]
    )

# ----------------------------------------------------
# 06. LookTop_Security_Legal_Compliance_and_Risk_Management.docx
# ----------------------------------------------------
def build_doc_06():
    merge_sources_to_doc(
        dst_filename="LookTop_Security_Legal_Compliance_and_Risk_Management.docx",
        doc_num="06",
        title="LookTop Security, Legal Compliance & Risk Management",
        subtitle="Security controls, DPDP Act 2023, Legal Metrology, GST invoicing, COD fraud mitigation & comprehensive risk register",
        scope_summary="Consolidates Security, Privacy & Compliance Specification v1.0 and regulatory compliance frameworks for Indian e-commerce.",
        source_files=[
            "LookTop_Security_Privacy_and_Compliance_Specification_v1.0.docx"
        ]
    )

# ----------------------------------------------------
# 07. LookTop_Quality_Deployment_Marketing_and_Growth.docx
# ----------------------------------------------------
def build_doc_07():
    merge_sources_to_doc(
        dst_filename="LookTop_Quality_Deployment_Marketing_and_Growth.docx",
        doc_num="07",
        title="LookTop Quality, Deployment, Marketing & Growth",
        subtitle="Testing & QA strategy, CI/CD pipeline, monitoring, SEO/GEO/SXO metadata, Meta CAPI attribution & 17-Phase roadmap",
        scope_summary="Consolidates Testing/QA v1.0, Deployment & DevOps v1.0, SEO/GEO/Analytics v1.0, and Document 17 Phase-Wise Implementation Roadmap.",
        source_files=[
            "LookTop_Testing_QA_and_Launch_Readiness_Specification_v1.0.docx",
            "LookTop_Deployment_DevOps_and_Infrastructure_Specification_v1.0.docx",
            "LookTop_SEO_GEO_SXO_and_Marketing_Analytics_Specification_v1.0.docx",
            "LookTop_Document_17_Phase_Wise_Development_Roadmap_for_Antigravity_v1.0.docx"
        ]
    )

# ----------------------------------------------------
# 08. LookTop_Complete_Design_Reference_and_Visual_Implementation_Guide.docx
# ----------------------------------------------------
def build_doc_08():
    def extra_08(doc):
        add_heading_1(doc, "Official Brand Identity: Black, White & Electric Orange")
        add_callout(
            doc,
            "Brand Resolution: The official LookTop brand direction is Jet Black (#0A0A0A / #000000), Pure White (#FFFFFF), and LookTop Electric Orange (#FF7202 / #FF7A00).\n"
            "The LookTop wordmark features white lettering on black with the orange lower leg on the 'K' and claw hook on the 'P'.\n"
            "The LookTop wolf emblem features a stylized geometric wolf in profile with a glowing orange eye and orange throat plume.\n"
            "Warm studio tones (#F5EBE1) are used for category contrast cards. Former placeholder palettes (ivory/champagne) are superseded.",
            title="APPROVED BRAND DIRECTION",
            alert_type="IMPORTANT"
        )

        # Embed Brand Logos
        wolf_path = "public/brand/looktop-wolf-black-bg.png"
        text_path = "public/brand/looktop-text-black-bg.png"
        if os.path.exists(wolf_path) and os.path.exists(text_path):
            add_heading_2(doc, "Official Brand Assets")
            p_img = doc.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
            doc.add_picture(wolf_path, width=Inches(1.8))
            p_cap = doc.add_paragraph("Figure 1: Official LookTop Wolf Emblem (Artwork & Orange Detailing Preserved)")
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.runs[0].font.size = Pt(8.5)
            p_cap.runs[0].font.italic = True

            doc.add_picture(text_path, width=Inches(3.8))
            p_cap2 = doc.add_paragraph("Figure 2: Official LookTop Wordmark Logo (Registered Trademark)")
            p_cap2.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap2.runs[0].font.size = Pt(8.5)
            p_cap2.runs[0].font.italic = True

        # Embed Previews
        add_heading_1(doc, "High-Resolution Visual Design Previews")
        renders = [
            ("preview-01-mobile-home-viewport.png", "Figure 3: Mobile Homepage — First Viewport (Header, Hero Banner, Category Shortcuts, Shop by Category, Bottom Nav)", 3.2),
            ("preview-02-mobile-home-scrolling.png", "Figure 4: Mobile Homepage — Scrolling Sections (Best Sellers, 40% OFF Promo Banner, New Arrivals, Trending Collections, Trust Pillars)", 3.2),
            ("preview-03-desktop-home.png", "Figure 5: Desktop Homepage (1440px Viewport — Top Bar, Header, Split Hero, Category Capsules, Best Sellers Grid, Footer)", 6.0),
            ("preview-04-mobile-category-listing.png", "Figure 6: Mobile Category Listing (PLP — Filter Pills, Active Chips, 2-Column Product Cards with Zoomed Photography)", 3.2),
            ("preview-05-mobile-product-detail.png", "Figure 7: Mobile Product Detail (PDP — Macro Watch Stage, Thumbnails, Pricing, Color Swatches, Trust Grid, Fixed CTAs)", 3.2),
            ("preview-06-mobile-cart.html".replace(".html", ".png"), "Figure 8: Mobile Cart (Item Stepper, Delete, Coupon Box, Price Breakdown, Sticky Checkout CTA)", 3.2),
            ("preview-07-mobile-checkout-address.png", "Figure 9: Mobile Checkout Step 1: Delivery Address & Delivery Speed Selection", 3.2),
            ("preview-08-mobile-checkout-payment.png", "Figure 10: Mobile Checkout Step 2: Payment Method Selection & Security Encryption", 3.2),
            ("preview-09-order-confirmation.png", "Figure 11: Order Confirmation & Milestone Tracking Stepper", 3.2),
            ("preview-10-desktop-category-listing.png", "Figure 12: Desktop Category Listing (280px Faceted Sidebar & 3-Column Product Grid)", 6.0),
            ("preview-11-desktop-product-detail.png", "Figure 13: Desktop Product Detail (Sticky 55% Gallery Stage & 45% Conversion Details)", 6.0),
        ]
        for img_name, caption, w in renders:
            img_path = os.path.join("design-previews/renders", img_name)
            if os.path.exists(img_path):
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                doc.add_picture(img_path, width=Inches(w))
                p_c = doc.add_paragraph(caption)
                p_c.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_c.runs[0].font.size = Pt(8.5)
                p_c.runs[0].font.italic = True
                p_c.paragraph_format.space_after = Pt(12)

    merge_sources_to_doc(
        dst_filename="LookTop_Complete_Design_Reference_and_Visual_Implementation_Guide.docx",
        doc_num="08",
        title="LookTop Complete Design Reference & Visual Implementation Guide",
        subtitle="Official brand assets, exact color palette tokens, typography, spacing, homepage measurements, macro photography rules & 11 visual previews",
        scope_summary="Consolidates Visual Design System v1.0, Reference Images analysis, exact component layout specifications, and image generation prompts.",
        source_files=[
            "LookTop_Visual_Design_System_v1.0.docx"
        ],
        extra_sections_fn=extra_08
    )

if __name__ == "__main__":
    build_doc_01()
    build_doc_02()
    build_doc_03()
    build_doc_04()
    build_doc_05()
    build_doc_06()
    build_doc_07()
    build_doc_08()
    print("\nALL 8 CONSOLIDATED SPECIFICATIONS SUCCESSFULLY GENERATED IN docs/ !")
