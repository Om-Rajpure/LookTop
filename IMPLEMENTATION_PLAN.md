# LookTop — Phase-Wise Implementation Plan

**Document Version:** 1.0  
**Date:** 29 November 2026  
**Status:** In Progress (Phase 0 Audit)  
**Execution Sequence Authority:** LookTop Document 17 — Phase-Wise Development Roadmap

---

## 1. Master Phase Status Overview

| Phase        | Phase Name                                   | Status          | Prerequisites       | Target Exit Gate                                                          |
| ------------ | -------------------------------------------- | --------------- | ------------------- | ------------------------------------------------------------------------- |
| **Phase 0**  | Project Intake & Specification Audit         | **IN PROGRESS** | Reference documents | Founder baseline approval & open decision answers                         |
| **Phase 1**  | Repository, Tooling & Environment Foundation | NOT STARTED     | Phase 0 sign-off    | Clean repo setup, pnpm workspace, linter, formatting, CI baseline         |
| **Phase 2**  | Architecture & Medusa Core                   | NOT STARTED     | Phase 1 exit        | Medusa v2 backend boots, Postgres migrations pass, core APIs work         |
| **Phase 3**  | Design System & Storefront Foundation        | NOT STARTED     | Phase 2 exit        | LookTop editorial design tokens, shell, responsive layout passes review   |
| **Phase 4**  | Catalog, Collections & Product Experience    | NOT STARTED     | Phase 3 exit        | 6 categories live, PDP with attributes, filters, Pin check passed         |
| **Phase 5**  | Cart, Checkout & Payments                    | NOT STARTED     | Phase 4 exit        | Idempotent checkout, Razorpay/Cashfree & controlled COD verified          |
| **Phase 6**  | Inventory, Orders & Fulfilment Operations    | NOT STARTED     | Phase 5 exit        | Stock reservations, Shiprocket/Delhivery integration, GST invoices        |
| **Phase 7**  | Customer, Retention & Support                | NOT STARTED     | Phase 6 exit        | Accounts, wishlist, secure tracking, WhatsApp/SMS/Email notifications     |
| **Phase 8**  | SEO, Analytics & Marketing Readiness         | NOT STARTED     | Phase 7 exit        | Canonical URLs, sitemap, Meta CAPI & GA4 deduplicated purchase tracking   |
| **Phase 9**  | Security, Performance & Quality Hardening    | NOT STARTED     | Phase 8 exit        | Security scans, rate limiting, RBAC, load tests, test suites green        |
| **Phase 10** | Production Deployment & Launch               | NOT STARTED     | Phase 9 exit        | Production infra live, DNS configured, smoke tests pass, go-live approval |
| **Phase 11** | Post-Launch Stabilisation & Optimisation     | NOT STARTED     | Phase 10 exit       | Real order metrics monitoring, RTO tracking, operational stability        |

---

## 2. Detailed Phase Breakdown & Tasks

### Phase 0 — Project Intake & Specification Audit _(Current)_

- [x] Inspect complete `Reference docs` repository (14 specification documents).
- [x] Extract full document texts and conduct cross-specification consistency audit.
- [x] Create project execution base (`PROJECT_CONTEXT.md`, `REQUIREMENTS_TRACEABILITY.md`, `IMPLEMENTATION_PLAN.md`, `DECISION_LOG.md`, `OPEN_QUESTIONS.md`, `RISK_REGISTER.md`, `PROGRESS_LOG.md`).
- [ ] Present single consolidated set of essential questions to founder.
- [ ] Record answers, lock Phase 0 baseline, and exit gate approval.

### Phase 1 — Repository, Tooling & Environment Foundation

- [ ] Initialize Git repository with structured branch protection guidelines (`main`, `develop`, `feature/*`).
- [ ] Set up monorepo / workspace structure using `pnpm` (`apps/backend` for Medusa v2, `apps/storefront` for Next.js, `packages/config` for shared types/tokens).
- [ ] Configure TypeScript, ESLint, Prettier, and Husky / lint-staged git hooks.
- [ ] Create standardized `.env.template` files for backend and storefront.
- [ ] Configure GitHub Actions CI workflow for linting, type-checking, and build validation.

### Phase 2 — Architecture & Medusa Core

- [ ] Scaffold Medusa v2 (`@medusajs/medusa` latest stable v2 release).
- [ ] Configure PostgreSQL 16+ connection and initial core migrations.
- [ ] Configure Redis 7+ connection for BullMQ event queues and caching.
- [ ] Implement LookTop extension database schemas (`checkout_intent`, `checkout_idempotency`, `webhook_inbox`, `outbox_event`, `cod_verification`, `consent_ledger`, `risk_flag`, `audit_log`, `product_attribute_value`).
- [ ] Configure Store & Admin API boundaries, authentication tokens, and CORS.
- [ ] Verify database backup and restore in development/staging.

### Phase 3 — Design System & Storefront Foundation

- [ ] Scaffold Next.js 14+ / 15 with App Router, TypeScript, and Tailwind CSS.
- [ ] Implement LookTop design tokens:
  - Colors: Jet Black (`#0A0A0A` / `#000000`), Pure White (`#FFFFFF`), Electric Orange (`#FF7202` / `#FF7A00`), Charcoal Surface (`#141414`), Border (`#27272A`), Studio Cream (`#F5EBE1`).
  - Typography: Plus Jakarta Sans for headings/display, Inter for body, numbers, and currency (`₹`).
  - Official brand assets: Preserved LookTop wolf emblem and wordmark with orange detailing.
  - Photography guidelines: Macro-zoom, portrait ratios (4:5 / 3:4), occupying 75-85% of frame.
  - Typography: `Manrope` for display/headings, `Inter` for body/prices.
- [ ] Build global responsive storefront shell:
  - Editorial header with sticky navigation and search drawer.
  - Mobile bottom navigation bar with active state indicators.
  - Comprehensive footer with brand information, legal disclosures, and policy links.
- [ ] Implement atomic UI library: Buttons, Input fields, Badges, Modals, Drawers, Toast notifications, Skeleton loaders, and Empty states.
- [ ] Conduct mobile viewport and touch target (>= 44px) verification.

### Phase 4 — Catalog, Collections & Product Experience

- [ ] Seed official LookTop 6 categories: Watches, Sunglasses, Belts, Purses, Hoodies, Sports Shoes.
- [ ] Build category listing pages (`/collections/[handle]`) with responsive grid, sorting (price, popularity, newest), and category-specific facet filtering.
- [ ] Implement Product Detail Page (PDP):
  - High-resolution editorial image gallery with zoom/pinch support.
  - Variant selector (size, color, strap material, frame) with real-time stock availability.
  - Pincode serviceability & estimated delivery date (EDD) lookup widget.
  - Legal Metrology disclosure tab (Country of origin, Manufacturer/Importer, Net quantity, MRP).
  - Material, dimensions, and care instructions tabs.
  - Sticky mobile "Add to Bag" bar.
- [ ] Implement fast search with autocomplete and recent searches.

### Phase 5 — Cart, Checkout & Payments

- [ ] Implement high-performance sliding Cart Drawer and dedicated Cart page with server-side price/stock revalidation.
- [ ] Build mobile-first, distraction-free Checkout flow (Address, Shipping method, Payment method):
  - Guest checkout with phone/email verification.
  - Saved address management for returning users.
- [ ] Implement Checkout Intent & Ephemeral Stock Reservation (15-min TTL backed by Redis distributed locks).
- [ ] Implement Backend Idempotency Middleware (`checkout_idempotency`).
- [ ] Integrate Prepaid Payment Gateway (Razorpay / Cashfree):
  - UPI QR / Intent, Cards, Net Banking.
  - Webhook ingestion with cryptographic signature verification into `webhook_inbox`.
  - Durable reconciliation ensuring orders are created only upon verified capture.
- [ ] Implement Controlled Cash on Delivery (COD):
  - Risk engine evaluation (pincode blocklist, cart value range ₹499 - ₹5,000).
  - Mandatory SMS/WhatsApp OTP verification challenge before confirmation.
  - Configurable COD convenience fee addition.

### Phase 6 — Inventory, Orders & Fulfilment Operations

- [ ] Build Medusa Inventory & Stock Location management in Admin panel.
- [ ] Implement 3PL Logistics integration (Shiprocket / Delhivery API):
  - Automated AWB generation and courier assignment upon order confirmation.
  - Shipping label and manifest generation.
  - Inbound carrier tracking webhooks updating order milestones.
  - NDR (Non-Delivery Report) automated escalation workflow.
- [ ] Implement Indian GST compliant PDF Tax Invoice generation (with HSN codes, CGST/SGST/IGST breakdown, GSTIN).
- [ ] Build Admin Order Management UI (order timeline, refund triggers, cancelation reason logging).

### Phase 7 — Customer, Retention & Support

- [ ] Implement optional customer accounts with passwordless / OTP login.
- [ ] Build Customer Account dashboard (Order History, Download Invoices, Manage Addresses).
- [ ] Implement cross-device persistent Wishlist.
- [ ] Build public secure Order Tracking portal (`/track` route gated by order ID + phone number challenge).
- [ ] Implement transactional communication pipeline (Email, SMS, WhatsApp notifications for Order Confirmed, Dispatched, Out for Delivery, Delivered).
- [ ] Build Customer Support / WhatsApp chat floating widget with prefilled order context.

### Phase 8 — SEO, Analytics & Marketing Readiness

- [ ] Implement Technical SEO: Dynamic XML Sitemaps, robots.txt, OpenGraph/Twitter social cards, canonical link headers.
- [ ] Add Schema.org JSON-LD structured data (Product, AggregateOffer, BreadcrumbList, Organization).
- [ ] Integrate Meta Pixel (client-side) and Meta Conversions API (server-side) with shared `event_id` deduplication.
- [ ] Integrate Google Analytics 4 (GA4) with e-commerce event taxonomy (`view_item_list`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase`).
- [ ] Build high-converting, fast-loading ad campaign landing pages (`/c/[slug]`).

### Phase 9 — Security, Performance & Quality Hardening

- [ ] Implement Content Security Policy (CSP), CORS, secure HTTP headers (Helmet), and strict API rate limiting.
- [ ] Enforce Admin MFA and role-based permissions (RBAC) with tamper-evident `audit_log`.
- [ ] Conduct end-to-end automated testing (Playwright browser automation for full customer checkout journey).
- [ ] Run load testing simulating traffic spikes from social ad campaigns.
- [ ] Conduct vulnerability scanning (npm audit, OWASP top 10 checks, secret leakage audit).

### Phase 10 — Production Deployment & Launch

- [ ] Provision production cloud infrastructure (PostgreSQL on AWS RDS / Neon / Supabase, Redis on Upstash / ElastiCache, Backend container on Railway / AWS ECS / Render, Storefront on Vercel / Cloudflare).
- [ ] Configure custom domain `looktop.in`, SSL certificates, and Cloudflare CDN/WAF.
- [ ] Configure live payment gateway and shipping provider credentials.
- [ ] Perform live smoke testing with test transactions (under founder authorization).
- [ ] Formal Go-Live sign-off.

### Phase 11 — Post-Launch Stabilisation & Optimisation

- [ ] Monitor live order funnel, payment success rates, and webhook latency.
- [ ] Daily monitoring of COD confirmation rate, NDR resolution, and RTO percentage.
- [ ] Optimize Core Web Vitals based on real-user monitoring (RUM).
- [ ] Iterative bug fixes and performance improvements.
