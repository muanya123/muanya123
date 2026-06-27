# PRD — Success in Social Work (Premium Digital Resource Store)

## Original Problem Statement
Build a complete, conversion-optimised storefront for "Success in Social Work" (founder Mary Beth), selling DIGITAL DOWNLOADABLE therapy & social-work resources (CBT/DBT worksheets, cheat sheets, workbooks, LCSW/ASWB study guides, bundles). Source brand: Etsy shop SuccessInSocialWork (user holds resell rights; product details paraphrased). Brand colors: orange, cream, brown, charcoal. Tone: premium, clean, science-backed, personal. Deliver Step 1 (brand/design system), Step 2 (site architecture), Step 3 (homepage copy & layout) — implemented live in a working site.

## Architecture
- Frontend: React 19 (CRA/craco), Tailwind, shadcn/ui, framer-motion, react-router. Cart in localStorage via CartContext.
- Backend: FastAPI + MongoDB (motor). Server-side authoritative pricing.
- Payments: Stripe TEST via emergentintegrations (sk_test_emergent). Polling-based status confirmation + webhook.
- Pages: Home, Shop (filter+search), Product detail, Bundles, About/Founder, Cart, Checkout return.

## User Personas
- Licensed therapists/counsellors/social workers needing ready-to-use clinical tools.
- Students/exam-takers (LCSW/ASWB). School counsellors. Individuals for personal growth.

## STEP 1 — Brand & Design System (implemented)
- Palette: Terracotta orange #D96C4A (primary), cream #FDFBF7 (base), surface #F4EFE6, brown #8A5A44 (accent), charcoal #262626 (ink), muted #5C5C5C.
- Type: Cormorant Garamond (headings) + Outfit (body).
- Mood: warm, editorial, science-backed, trustworthy. Organic spacing, soft lifts, marquee social proof, grain texture on CTA.

## STEP 2 — Site Architecture (implemented)
Home → Shop (category pills + search) → Product detail → Cart (email + Stripe) → Checkout return (success). Plus Bundles (value comparison) and Our Story (founder trust). Nav guides: trust → browse → product value → low-friction checkout → instant delivery reassurance. Newsletter lead-magnet repeated across pages.

## STEP 3 — Homepage Copy (implemented in Home.jsx)
Hero, social-proof marquee, 4 benefits, featured bestsellers, founder story block, 3 testimonials, free-resource newsletter CTA.

## Implemented (2026-06-25)
- 16-product seeded catalog (paraphrased), 6 categories, idempotent upsert-by-slug seeder.
- Full storefront UI with brand design system + data-testid coverage.
- Stripe TEST checkout (server-side amount), payment_transactions records, status polling, webhook.
- Newsletter signup (stored, dedup).
- Verified: backend 13/13 pytest, frontend e2e incl. real Stripe test payment + cart clear.

## Backlog
- P1: Real digital file delivery (object storage + emailed download links via Resend/SendGrid).
- P1: Admin dashboard to manage products/orders.
- P2: Product reviews, related-products, discount codes, account/order history.
- P2: SEO meta, sitemap, blog for organic traffic.
