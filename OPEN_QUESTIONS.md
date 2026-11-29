# LookTop — Open Questions & Gap Analysis Log

**Document Version:** 1.0  
**Date:** 29 November 2026  
**Status:** Under Review (Consolidated Initial Questions for Founder)

---

## 1. Consolidated Questions for Founder Decision

The following questions cover decisions that are genuinely necessary to establish the foundational architecture, external adapters, and business rules without inventing assumptions.

### Question 1: Payment Gateway Selection for India

- **Why this answer is needed:** LookTop requires prepaid payment capture (UPI Intent/Collect, Cards, Net Banking) and secure webhook reconciliation. The specific SDK and webhook verification logic differ between gateways.
- **Available Options:**
  - **Option A (Recommended): Razorpay** — Industry standard in India; excellent native Medusa v2 community / official plugins, robust UPI Intent flow, automatic refund APIs, and instant webhook delivery.
  - **Option B: Cashfree Payments** — Popular for low MDR, strong UPI stack, and fast settlements.
  - **Option C: PhonePe Payment Gateway** — High UPI conversion rate, but fewer turnkey Medusa v2 integrations.
  - **Option D: Stripe India** — Solid developer experience, but cards-heavy; UPI flow is less seamless for domestic Indian consumers.
- **Recommendation:** **Option A: Razorpay**. Proven reliability for Indian DTC brands and standard webhook signature verification. In Phase 0-2, we can build a modular adapter pattern using standard test mode keys.
- **Impact / Blocking Phase:** Does NOT block Phase 0 or Phase 1. Blocks Phase 5 (Payments integration). Needs gateway choice confirmation now to design the provider adapter interface.

---

### Question 2: Shipping & Logistics Aggregator Selection

- **Why this answer is needed:** Needed for real-time pincode serviceability checks on the product page, dynamic shipping rates, automated AWB generation, label printing, courier tracking webhooks, and NDR/RTO management.
- **Available Options:**
  - **Option A (Recommended): Shiprocket** — Most widely used aggregator in India; supports multiple couriers (Bluedart, Delhivery, Shadowfax, Xpressbees), standardized REST API for serviceability/AWB/NDR, and automated WhatsApp communication.
  - **Option B: Delhivery Direct** — Strong Tier 2/3 reach and own logistics fleet, but requires direct corporate contract.
  - **Option C: NimbusPost / Shipway** — Competitive aggregators with strong NDR management workflows.
- **Recommendation:** **Option A: Shiprocket**. Offers sandbox test environments, comprehensive carrier coverage across all Indian pincodes, and turnkey API documentation.
- **Impact / Blocking Phase:** Does NOT block Phase 0 or 1. Pincode lookup adapter needed in Phase 4; full AWB/tracking needed in Phase 6.

---

### Question 3: Transactional Communications Provider (SMS, WhatsApp, Email)

- **Why this answer is needed:** Essential for COD OTP verification, order confirmation notifications, dispatch/delivery updates, and abandoned cart recovery.
- **Available Options:**
  - **SMS/WhatsApp:**
    - **Option A (Recommended): Gupshup / Interakt / MSG91** — Native Indian DLT-compliant SMS + official WhatsApp Business API integration.
    - **Option B: Twilio** — Global standard, but higher per-message cost in India and complex DLT registration.
  - **Transactional Email:**
    - **Option A (Recommended): Resend / AWS SES** — Clean developer APIs, high deliverability, cost-effective for transactional receipts.
- **Recommendation:** **Interakt / Gupshup** for WhatsApp + DLT SMS; **Resend** for transactional email. During early development phases, we will use mock/console adapters so no credentials block development.
- **Impact / Blocking Phase:** Does NOT block Phase 0, 1, or 2. Blocks Phase 5 (COD OTP) and Phase 7 (Customer notifications).

---

### Question 4: Hosting & Infrastructure Deployment Target

- **Why this answer is needed:** The deployment topology affects Docker configuration, CI/CD pipeline, and connection pooling (e.g. PgBouncer).
- **Available Options:**
  - **Option A (Recommended): Storefront on Vercel + Backend (Medusa) on Railway / AWS ECS + Managed PostgreSQL (Neon / Supabase / AWS RDS) + Upstash Redis.**
    - High performance Edge CDN for Next.js storefront worldwide/India.
    - Simplified container management for Medusa v2.
    - Managed serverless Postgres with pooling and daily backups.
  - **Option B: Unified Single-Cloud on AWS (ECS Fargate + RDS PostgreSQL + ElastiCache Redis + CloudFront).**
    - Enterprise single-vendor solution, but higher initial DevOps overhead and cost for MVP.
  - **Option C: DigitalOcean App Platform / Render.**
    - Simple and cost-effective, but less edge performance than Vercel for the Next.js storefront.
- **Recommendation:** **Option A**. Unbeatable storefront speed for mobile social ads via Vercel, combined with managed container hosting on Railway / AWS for Medusa v2.
- **Impact / Blocking Phase:** Does NOT block Phase 0 or 1. Influences Phase 1 CI/CD scripts and blocks Phase 10 (Production launch).

---

### Question 5: Essential Business & Commercial Policies

- **Why this answer is needed:** Checkout rules, legal disclosures, and pricing calculations depend on these business numbers.
- **Policy Elements Needing Baseline Confirmation:**
  1. **COD Convenience Fee:** Is the recommended ₹49 fee approved?
  2. **Free Shipping Threshold:** What is the minimum cart total for free delivery (e.g., ₹999 or ₹1,499)? Below this, what is the flat shipping fee (e.g., ₹79 or ₹99)?
  3. **Return Window & Policy:** What is the return duration (e.g., 7 days from delivery)? Are all categories eligible for return, or are certain items (e.g. innerwear/hoodies or opened items) exchange-only?
  4. **GST Status & Legal Entity:** Is the LookTop legal entity and GSTIN already registered or currently in progress? (For development, standard mock GSTIN `27AAAAA0000A1Z5` and HSN codes will be used).
- **Recommendation:**
  - COD fee: ₹49 (non-refundable).
  - Free shipping on orders above ₹999; flat ₹79 shipping fee below ₹999.
  - 7-day hassle-free return/exchange policy for manufacturing defects or sizing issues.
- **Impact / Blocking Phase:** Does NOT block Phase 0, 1, or 2. Needed in Phase 4 (PDP returns badge) and Phase 5 (Checkout cart calculations).

---

### Question 6: Initial Product Catalog Data & Photography

- **Why this answer is needed:** Phase 4 requires building the catalog for the 6 categories.
- **Clarification:** Are real product images, SKUs, and specifications available now, or should we create realistic, high-quality development fixtures clearly labeled as test fixtures until real inventory arrives?
- **Recommendation:** We will build a structured fixture seeding system with realistic lifestyle imagery and complete attributes for all 6 categories, ensuring no fake claims are made for production.
- **Impact / Blocking Phase:** Does NOT block Phase 0, 1, 2, or 3. Needed during Phase 4.
