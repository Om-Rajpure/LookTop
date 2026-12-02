# LookTop — Project Context & Master Specification Baseline

**Document Version:** 1.0  
**Date:** 29 November 2026  
**Status:** Active Master Context  
**Domain:** https://looktop.in

---

## 1. Executive Summary & Business Model

**LookTop** is an India-first, premium, mobile-first fashion and lifestyle e-commerce retail platform. LookTop operates under a **curated owned-inventory retail model** (not an open marketplace, not drop-shipping). All products sold on LookTop are procured, quality-inspected, warehoused, and fulfilled directly by LookTop from central inventory.

### Core Business Pillars:

1. **Target Audience:** Style-conscious, quality-seeking Indian consumers across Tier 1, 2, and 3 cities, driven by mobile browsing and social discovery.
2. **Acquisition Engine:** High-converting, direct-to-product landing pages from Meta (Instagram & Facebook) advertising, paid search, SEO, and organic social channels.
3. **Core Brand Identity:** Refined, understated luxury and editorial minimalism. Warm, tactile, and uncluttered.
4. **Trust & Operational Reliability:** Strict prevention of overselling, zero duplicate charges/orders, transparent pricing, verified GST invoicing, full Legal Metrology compliance, and controlled, risk-managed Cash on Delivery (COD).
5. **Two Application Surfaces (Document v1.2 Authority):**
   - **Customer Storefront:** Public mobile-first e-commerce experience for shoppers.
   - **Unified LookTop Dashboard:** One shared internal application for all authorised staff, supporting three switchable work roles (**Support**, **Operations**, **Admin**) under a single staff authentication system. No separate dashboards, panels, or login systems.

---

## 2. Product Categories & Taxonomy

LookTop launches with six core lifestyle categories, supported by gender taxonomy (Men, Women, Unisex) where applicable:

| #   | Category              | Slug            | Primary Sub-types / Attributes                       | Key Specifications / Legal Declarations                                |
| --- | --------------------- | --------------- | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | **Watches**           | `/watches`      | Analogue, Chronograph, Minimalist, Quartz, Automatic | Case diameter, strap material, water resistance, movement, warranty    |
| 2   | **Sunglasses**        | `/sunglasses`   | Aviator, Wayfarer, Round, Square, Cat-Eye            | Frame material, lens category, UV400 protection, polarized status      |
| 3   | **Belts**             | `/belts`        | Formal Leather, Casual Leather, Reversible, Canvas   | Width, waist size range, buckle finish, genuine/top-grain leather      |
| 4   | **Purses / Handbags** | `/purses`       | Totes, Shoulder Bags, Crossbody, Clutches, Wallets   | Dimensions, compartment count, strap drop, closure type, material      |
| 5   | **Hoodies**           | `/hoodies`      | Pullover, Zip-up, Oversized, Heavyweight Fleece      | Fabric composition (GSM, cotton/poly blend), fit, care instructions    |
| 6   | **Sports Shoes**      | `/sports-shoes` | Running, Training/Gym, Walking, Casual Athleisure    | Upper mesh, sole material (EVA/Rubber), closure type, Indian/UK sizing |

### Secondary Taxonomy:

- **Gender:** `/men`, `/women`, `/unisex`
- **Collections & Campaigns:** Curated edits (e.g. _Everyday Essentials_, _Minimal Monochrome_, _Weekend Getaway_, _New Arrivals_) and dedicated ad campaign landing pages.

---

## 3. Brand Identity & Visual Design System

LookTop's visual presentation follows the approved official brand identity:

### 3.1 Color Palette

- **Jet Black / Canvas Dark (`#0A0A0A` / `#000000`):** Primary storefront and app dark canvas, text headlines, primary dark buttons, borders.
- **Pure White (`#FFFFFF`):** High-contrast display copy on dark, crisp light card backgrounds on product listing pages (PLP), form fields, modal containers.
- **Electric Orange (`#FF7202` / `#FF7A00`):** Core brand accent, CTA buttons, active state indicators, wishlist/cart badges, discount tags, orange detailing in the wolf logo and the wordmark 'K'.
- **Charcoal Surface (`#141414`):** Secondary cards, elevated dark surfaces, category shortcut capsules.
- **Border Stroke (`#27272A` / `#1F1F23`):** Subtle dividers, hairline card borders, input borders.
- **Warm Studio Cream (`#F5EBE1`):** Category contrast cards, editorial background accents.
- **Slate Grey (`#A1A1AA` / `#71717A`):** Secondary body text, captions, inactive states, subtitled meta.
- **Success Emerald (`#10B981`):** Discount badges, order placement success, stock availability indicators.

### 3.2 Typography

- **Headings & Display:** `Plus Jakarta Sans` (Clean geometric grotesque with high impact, matching the italicized modern brand typography).
- **Body, UI & Prices:** `Inter` (Neutral, tabular numerals for Indian Rupee `₹` currency formatting, excellent small-screen legibility).

### 3.3 UI/UX Experience Principles

- **Mobile-First Touch Architecture:** Minimum 44×44px interactive tap targets, sticky add-to-bag / buy-now bar on product detail pages, streamlined mobile checkout.
- **Zoomed-in Product Photography:** Strict portrait aspect ratio containers (`4:5` for PLP/grid, `3:4` for editorial, `1:1` for thumbnails), product occupying 75-85% of frame, macro-zoom focus, zero cumulative layout shift (CLS < 0.1).
- **Official Brand Assets:** Preserved artwork for the LookTop wolf emblem (glowing orange eye and throat plume) and LookTop wordmark (orange 'K' leg, sharp claw hook on 'P').
- **Ad Destination Performance:** Immediate sub-second perceived load for paid social clicks, direct deep-linking to variants, and persistent cart recovery.

---

## 4. Technical Architecture Overview

LookTop is designed as a **Modular Monolith** built on **Medusa v2** with a separate, high-performance **Next.js Storefront**.

```
[ Customer / Mobile Browser ]  <-->  [ CDN / Cloudflare WAF ]
                                              |
               +------------------------------+------------------------------+
               |                                                             |
    [ Next.js 14+ Storefront ]                                    [ Medusa v2 Commerce Core ]
    - App Router, React Server Comp.                              - Modular Monolith Backend
    - Tailwind CSS + Radix UI                                     - Custom Workflows & Steps
    - Client State (Cart, Wishlist)                               - Admin Dashboard UI
    - Analytics (Meta CAPI, GA4)                                  - LookTop Custom Modules
               |                                                             |
               +-----------------------> [ REST / JSON ] <--------------------+
                                              |
                +-----------------------------+-----------------------------+
                |                                                           |
     [ PostgreSQL 16+ ] (System of Record)                        [ Redis 7+ ] (Ephemeral)
     - Core Commerce Entities                                      - Distributed Locks (Redlock)
     - LookTop Extension Tables                                    - Short-lived TTL Reservations
     - Webhook Inbox & Idempotency Keys                            - BullMQ Background Queues
     - Financial Transactions & Audit Ledger                       - Session & Response Cache
```

### 4.1 System Components

1. **Storefront:** Custom Next.js (TypeScript, Tailwind CSS, SSR/SSG/ISR). Communicates with Medusa via Store API.
2. **Commerce Engine:** Medusa v2 self-hosted runtime providing native domains:
   - Product Catalog & Categories
   - Pricing & Tax Management (Indian GST)
   - Cart & Customer Management
   - Order & Fulfillment Lifecycle
   - Inventory & Stock Location Tracking
3. **LookTop Extension Schema (PostgreSQL):**
   - `checkout_intent`: Explicit tracking of customer intent and lock states.
   - `checkout_idempotency`: Prevents duplicate order placement or concurrent double submission.
   - `webhook_inbox`: Deduplicates external payment and courier webhooks before processing.
   - `outbox_event`: Transactional outbox for reliable event dispatch (notifications, CRM, analytics).
   - `cod_verification`: OTP generation, attempt limiting, and risk scores for Cash on Delivery.
   - `consent_ledger`: Privacy consent, DPDP compliance, marketing opt-ins/opt-outs.
   - `risk_flag`: Order risk scoring (pincode RTO rate, phone blacklist, anomalous checkout velocity).
   - `audit_log`: Tamper-evident admin action logging.
   - `product_attribute_value`: Category-specific attributes (GSM, lens UV category, leather grade, case size).

---

## 5. Checkout, Payments & Order Integrity

To eliminate duplicate orders, double billing, overselling, and ghost carts, LookTop implements strict engineering rules:

1. **Prepaid Checkout:**
   - Supports UPI (Intent & Collect), Credit/Debit Cards, Net Banking, and Wallets via standard Indian payment gateway (Razorpay / Cashfree).
   - Server-side Payment Session creation and verification.
   - Webhook processing with raw payload cryptographic signature verification, replay protection, and `webhook_inbox` deduplication.
   - Order confirmation strictly gated on verified payment authorization/capture—never on front-end browser redirects alone.
2. **Cash on Delivery (COD) Safeguards:**
   - Risk scoring based on delivery pincode, customer history, and cart value.
   - Configurable COD fee (e.g. ₹49) to offset high RTO risk.
   - Compulsory SMS/WhatsApp OTP verification prior to order creation.
   - Clear upper and lower order value boundaries (e.g., ₹499 minimum, ₹5,000 maximum).
3. **Inventory Reservation:**
   - Ephemeral inventory reservation occurs **only during Checkout Intent creation** (15-minute TTL backed by Redis distributed locks and DB constraints).
   - **Never** reserve inventory when adding items to the cart.
   - Automatic expiry and background reconciliation releases uncompleted locks.

---

## 6. Fulfilment, Logistics & Operations

1. **Logistics Integration:** Integrates with India's leading 3PL aggregators (Shiprocket / Delhivery) for:
   - Pincode serviceability & estimated delivery date (EDD) API checks on product and checkout pages.
   - Automated AWB generation, shipping label printing, and courier allocation based on service level.
   - Tracking webhooks providing near-real-time milestone updates.
   - Non-Delivery Report (NDR) automation (automated customer contact via WhatsApp/SMS to reschedule).
   - Return to Origin (RTO) tracking and reverse logistics management.
2. **Tax & Invoicing:**
   - Full Indian GST compliance: HSN classification per category, CGST + SGST (intra-state) or IGST (inter-state) calculation.
   - Automated sequential GST-compliant tax invoice generation with company GSTIN, buyer state code, and tax breakdown.
3. **Consumer & Legal Compliance:**
   - Consumer Protection (E-Commerce) Rules 2020: Grievance Officer details, clear returns policy, customer care contact.
   - Legal Metrology (Packaged Commodities) Rules: Mandatory declarations for country of origin, manufacturer/importer name and address, net quantity, consumer care email/phone, and MRP (inclusive of all taxes).
   - Digital Personal Data Protection (DPDP) Act 2023: Lawful processing consent, easy withdrawal, and data minimization.

---

## 7. Master Roadmap & Phasing Alignment

Development strictly follows **LookTop Document 17**:

- **Phase 0:** Project Intake & Specification Audit _(Current)_
- **Phase 1:** Repository, Tooling & Environment Foundation
- **Phase 2:** Architecture & Medusa Core
- **Phase 3:** Design System & Storefront Foundation
- **Phase 4:** Catalog, Collections & Product Experience
- **Phase 5:** Cart, Checkout & Payments
- **Phase 6:** Inventory, Orders & Fulfilment Operations
- **Phase 7:** Customer, Retention & Support
- **Phase 8:** SEO, Analytics & Marketing Readiness
- **Phase 9:** Security, Performance & Quality Hardening
- **Phase 10:** Production Deployment & Launch
- **Phase 11:** Post-Launch Stabilisation & Optimisation
