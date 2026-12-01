# Production-Level Ecommerce Platform — Master Plan

## Context
The project is a Next.js 16 + Supabase ecommerce + booking platform with 18 completed phases covering core shopping, payments (Stripe/PayPal/Razorpay), booking, admin panel, email, SEO, and social integration. It is a **single-seller** platform. This plan adds all systems required to reach **modern production-level** quality: multi-vendor/seller marketplace, customer engagement, operations, performance, and developer confidence.

Existing tech stack: Next.js, React 19, TypeScript, Supabase (PostgreSQL + Auth), Tailwind CSS, Stripe/PayPal/Razorpay, Resend, Zod.

---

## Phase A — Seller / Vendor Marketplace System
*Transforms the platform from single-admin to a multi-vendor marketplace.*

### A1 — Seller Accounts & Onboarding
- New `seller` user role (alongside `customer` and `admin`)
- Seller registration flow: business info, tax ID, bank/payout details
- Seller verification status (pending → approved → suspended)
- Seller profile page (public storefront: logo, banner, bio, rating, products)
- Admin: approve/reject seller applications, view seller list

### A2 — Seller Dashboard
- Sidebar layout separate from admin panel
- Overview: revenue, orders, pending payouts, active products
- My Products: CRUD with seller-scoped inventory
- My Orders: view & fulfill orders for own products only
- My Bookings: manage booking slots for own services
- Earnings & Payouts: payout history, pending balance, payout schedule
- Reviews received on seller's products
- Analytics: sales charts, best-selling products, traffic

### A3 — Seller Payouts & Commission
- Commission rate config per seller or global default (stored in DB)
- Platform fee deducted from each order item
- Payout queue: auto-calculate seller balance after order completion
- Payout via Stripe Connect (preferred) or manual bank transfer record
- Payout history table in DB and UI

### A4 — Multi-Vendor Product Association
- Products table gains `seller_id` FK
- RLS: sellers can only CRUD their own products
- Product detail page shows seller name + link to their storefront
- Cart can contain products from multiple sellers
- Orders split by seller for fulfillment tracking

---

## Phase B — Customer Engagement & Retention
*Features that keep customers coming back and increase conversion.*

### B1 — Product Reviews & Ratings
- `reviews` table: user_id, product_id, rating (1–5), title, body, images[], verified_purchase flag
- Only allow review if user has a completed order containing that product
- Review moderation: admin can hide/approve reviews
- Product listing shows average rating + review count
- Product detail page: full reviews section with pagination, sort by newest/rating
- Seller can respond to reviews (seller_response column)

### B2 — Wishlist / Saved Items
- `wishlists` table: user_id, product_id, added_at
- "Save for later" button on product cards and detail pages
- Dedicated `/account/wishlist` page
- Move wishlist item to cart
- Share wishlist via link (public wishlist option)
- Email reminder: "Items in your wishlist are low in stock / on sale"

### B3 — Loyalty & Rewards Program
- `loyalty_points` table: user_id, points_balance, lifetime_earned
- `loyalty_transactions` table: event type (purchase, review, referral, signup), points_delta, order_id
- Earn rules: X points per $1 spent, bonus for first order, bonus for review
- Redeem: points → discount at checkout (e.g., 100 pts = $1)
- Loyalty tier system: Bronze / Silver / Gold / Platinum with perks
- `/account/rewards` page showing balance, history, tier progress

### B4 — Referral & Affiliate System
- `referral_codes` table: user_id, code (unique), uses_count, earnings
- Each user gets a unique referral link
- When a referred user signs up and places first order, referrer earns store credit or points
- Admin: affiliate dashboard showing top referrers, conversion rates, total payouts
- Sellers can also have affiliate links for their store

### B5 — Advanced Coupon & Promotions
- Extend existing coupon system:
  - Coupon types: percentage, fixed amount, free shipping, BOGO
  - Eligibility rules: min order value, specific products/categories/sellers, new customers only
  - Usage limits: per user, total uses, date range
  - Stackable vs exclusive coupons flag
- Flash Sales: time-limited price overrides with countdown timers
- Bundle Deals: buy X + Y together at discount
- Admin promo management UI

### B6 — Product Q&A
- `product_questions` table: user_id, product_id, question, answered_by (admin/seller), answer, is_public
- Customers can ask questions on product pages
- Seller/admin notified by email to answer
- Approved Q&A shown publicly on product page

### B7 — Recently Viewed & Recommendations
- Store last 20 viewed products in localStorage + user DB record if logged in
- "Recently Viewed" section on home, cart, product pages
- "Customers also bought" — simple collaborative filter (orders co-occurrence)
- "More from this seller" section on product detail page

---

## Phase C — Order Operations & Customer Service
*End-to-end operations that a real business needs.*

### C1 — Returns & Refunds Flow
- `returns` table: order_id, items[], reason, status (requested → approved → received → refunded), tracking_number
- Customer: submit return request from order history page, select items + reason
- Admin/Seller: approve or reject, enter received confirmation
- Refund triggered via Stripe/PayPal refund API on approval
- Return shipping label generation (optional: EasyPost/ShipStation integration)
- Email notifications at each return status step

### C2 — Customer Support / Helpdesk
- `support_tickets` table: user_id, order_id (optional), subject, status, priority, messages[]
- `/account/support` — customer can open ticket, view history, reply
- Admin helpdesk panel: all tickets, assign to agent, reply, close, filter by status
- Email notification on new message
- Optional: integrate Crisp or Tidio live chat widget (config-based, no hard dependency)

### C3 — Real-Time Notifications (In-App)
- `notifications` table: user_id, type, message, read, link, created_at
- Supabase Realtime subscription on notifications table
- Bell icon in header with unread count badge
- Notification dropdown: mark as read, clear all
- Trigger notifications for: order status change, review reply, support ticket update, loyalty milestone, flash sale

### C4 — Order Tracking Enhancement
- Carrier tracking number field on orders (already partial)
- Webhook integration with AfterShip or ShipStation for live tracking events
- Tracking page: `/track/[orderNumber]` — public, no login required
- Map or timeline UI for shipment events
- Email + in-app notification on tracking updates

### C5 — Address Book
- `user_addresses` table: user_id, label, full address fields, is_default
- Manage multiple saved addresses in `/account/addresses`
- Quick-select saved address during checkout
- Default billing and shipping address

### C6 — Gift Cards & Store Credit
- `gift_cards` table: code, amount, balance, issued_to, expires_at
- Admin can generate gift cards in bulk
- Gift card as payment method at checkout (partial pay allowed)
- Store credit: issued on returns, referral rewards, manual admin grant
- `/account/store-credit` page

---

## Phase D — Discovery & Search
*Make finding products fast and relevant.*

### D1 — Advanced Search
- Full-text search using Supabase's built-in `tsvector` + GIN index on products
- Search suggestions / autocomplete (debounced API)
- Search results page with filters: price range, category, rating, seller, in-stock
- Sort: relevance, price asc/desc, newest, best-selling, rating
- Search analytics: log popular queries, no-result queries (admin view)

### D2 — Product Comparison
- "Compare" checkbox on product cards (max 4 products)
- Sticky comparison bar at bottom
- `/compare` page: side-by-side attribute, price, rating table

### D3 — Enhanced Filtering & Navigation
- Faceted filters (dynamic — generated from product attributes)
- Breadcrumb trails on all category/search pages (already partial)
- Mega menu for category navigation
- Brand / Manufacturer filter
- "In Stock Only" toggle

---

## Phase E — Payments & Financial
*Close gaps in payment and financial systems.*

### E1 — Subscription Products
- `subscriptions` table: user_id, product_id, plan (weekly/monthly/annual), status, next_billing_date
- Stripe Subscriptions / Recurring billing
- Manage subscription on `/account/subscriptions`: pause, cancel, change plan
- Billing history per subscription

### E2 — Multi-Currency Support
- Currency selector in header (stored in user preferences + localStorage)
- Exchange rates fetched daily from open API (e.g., exchangerate-api.com)
- Display prices in selected currency (conversion on client; charge in base currency)
- Currency stored on order for historical accuracy

### E3 — Buy Now Pay Later (BNPL)
- Stripe's Klarna / Afterpay integration at checkout
- Display BNPL messaging on product pages ("4 payments of $X")

### E4 — Invoice & Receipt Management
- PDF invoice generation per order (using a lightweight PDF lib)
- Download from order history page
- Auto-email invoice on order confirmation
- VAT/GST invoice fields for B2B customers

---

## Phase F — Seller & Admin Analytics
*Data visibility for decision-making.*

### F1 — Advanced Admin Analytics Dashboard
- Revenue: daily/weekly/monthly/yearly charts
- Orders: volume, AOV, fulfillment rate, return rate
- Customers: new vs returning, LTV distribution, geographic heatmap
- Products: bestsellers, low performers, low stock alerts
- Bookings: utilization rate, revenue, cancellation rate
- Marketing: coupon usage, referral conversion, newsletter CTR
- Export reports to CSV/PDF

### F2 — Seller Analytics (in Seller Dashboard)
- Revenue over time, by product
- Order conversion from product views
- Review average over time
- Payout history chart

### F3 — Real-Time Sales Feed
- Admin dashboard live feed: recent orders, new customers (Supabase Realtime)

---

## Phase G — Performance & Infrastructure
*Make the platform fast and reliable at scale.*

### G1 — Caching Layer
- Redis (Upstash) for:
  - Product catalog pages (5-min TTL)
  - Category listings
  - Session rate limiting
  - Social feed cache (already partial)
- Next.js `unstable_cache` / `revalidateTag` for static page caching
- Cache invalidation on product/order updates

### G2 — Image Optimization & CDN
- All product images through Supabase Storage with CDN-backed URLs
- Next.js `<Image>` with proper sizing, `priority` on above-fold images
- Lazy loading on product grids
- WebP/AVIF automatic conversion

### G3 — PWA & Push Notifications
- `next-pwa` or `@ducanh2912/next-pwa` for service worker
- App manifest: icons, theme color, standalone display
- Web Push Notifications: opt-in during checkout / account page
  - Notify: order shipped, flash sale, back-in-stock
- Offline fallback page

### G4 — Background Jobs & Queues
- Use Supabase Edge Functions + pg_cron (or Inngest / Trigger.dev) for:
  - Abandoned cart recovery emails (1hr, 24hr after cart abandonment)
  - Low stock alert emails to sellers/admin
  - Loyalty points expiry warnings
  - Daily analytics aggregation
  - Scheduled payout processing

### G5 — Rate Limiting & Security Hardening
- Rate limiting on all auth and payment API routes (Upstash Ratelimit)
- CSRF protection on all mutating endpoints
- Input sanitization with Zod on all API routes (extend existing)
- Content Security Policy headers via next.config
- Dependency audit (npm audit) + automated security updates

---

## Phase H — Internationalization & Accessibility
*Reach a global audience.*

### H1 — i18n / Multi-Language
- `next-intl` for routing and translations
- Initial languages: English + 2-3 additional (e.g., Arabic RTL, Spanish, French)
- RTL layout support
- Language selector in header
- Translated email templates

### H2 — Accessibility (WCAG 2.1 AA)
- Screen reader labels on all interactive elements
- Keyboard navigation audit: all flows completable without mouse
- Color contrast check across all UI components
- Skip-to-content link
- Focus management on modals, drawers, route changes
- `aria-live` regions for cart updates, notifications

---

## Phase I — Account & Security
*Customer account completeness and security.*

### I1 — Two-Factor Authentication (2FA)
- TOTP-based 2FA via Supabase Auth (authenticator app)
- Backup codes generation
- Enforce 2FA option for seller and admin accounts

### I2 — Social Login
- Google OAuth via Supabase Auth
- Facebook / Apple Sign-In (optional, config flag)
- Account linking: merge social login with existing email account

### I3 — Account Dashboard Completeness
- `/account` overview: recent orders, reward points, wishlist count, store credit
- Edit profile: name, avatar upload, phone number
- Notification preferences: email, push, SMS opt-in per category
- Delete account (GDPR right to erasure — soft delete + data anonymization)

### I4 — GDPR / Privacy Compliance
- Cookie consent banner (category-based: essential, analytics, marketing)
- Privacy policy & terms pages
- Data export request (download all personal data as JSON)
- Unsubscribe from all communications in one click

---

## Phase J — Testing & Quality Assurance
*Confidence to deploy.*

### J1 — Unit & Integration Tests
- Vitest for utility functions (tax engine, cart calculations, coupon logic)
- API route integration tests with Supabase test instance
- Payment webhook handler tests with mock Stripe events

### J2 — End-to-End Tests
- Playwright E2E suite covering critical paths:
  - Guest browse → add to cart → checkout → payment → order confirmation
  - Seller signup → product creation → order fulfillment
  - Admin: approve seller, manage order, issue refund
  - Customer: return request flow, review submission

### J3 — Performance Testing
- Lighthouse CI in GitHub Actions (target: Performance ≥ 90, A11y ≥ 95)
- Load test checkout and product pages with k6

---

## Phase K — Deployment & DevOps
*Production infrastructure.*

### K1 — CI/CD Pipeline
- GitHub Actions: lint → type-check → tests → build → deploy
- Preview deployments on Vercel for every PR
- Environment separation: dev / staging / production

### K2 — Monitoring & Observability
- Sentry for error tracking (frontend + API routes)
- Vercel Analytics + Speed Insights
- Uptime monitoring (BetterUptime or similar)
- Supabase database alerts (slow queries, connection limits)

### K3 — Database Migrations & Backup
- Supabase migrations tracked in `/supabase/migrations/`
- Automated daily backups (Supabase Pro handles this, document restore procedure)
- Schema versioning discipline for all new phases

### K4 — Documentation & Handover
- Update `/guides/README.md` with complete setup steps for all new services
- Environment variables reference document
- Seller onboarding guide (end-user facing)
- API documentation for any public-facing endpoints
- Runbook: common ops tasks (add seller, process refund manually, clear cache)

---

## Implementation Order (Recommended)

| Priority | Phases | Reason |
|----------|--------|--------|
| 1 — Critical | A (Seller System) | Core new user type, blocks phases B2/F2 |
| 2 — High | B1, B2, C1, C5 | Reviews, Wishlist, Returns, Address Book — expected by all ecommerce users |
| 3 — High | C2, C3, D1 | Support tickets, notifications, advanced search |
| 4 — Medium | B3, B4, B5 | Loyalty, referrals, promotions — drive retention |
| 5 — Medium | E1, E2, E4 | Subscriptions, multi-currency, invoices |
| 6 — Medium | F1, F2, F3 | Analytics dashboards |
| 7 — Infrastructure | G1–G5 | Caching, PWA, queues, security |
| 8 — Polish | H, I, B6, B7, D2, D3 | i18n, A11y, Q&A, comparison, recommendations |
| 9 — Confidence | J (Testing) | Full test suite before launch |
| 10 — Launch | K (DevOps) | CI/CD, monitoring, docs |

---

## Critical Files to Modify/Create

- `supabase/migrations/` — all new tables (sellers, reviews, wishlists, loyalty, returns, tickets, notifications, addresses, gift_cards, subscriptions, referrals)
- `middleware.ts` — add `seller` role route protection for `/seller/*`
- `app/(seller)/` — new route group for seller dashboard
- `app/api/seller/` — seller-scoped API endpoints
- `lib/db/` — new query files per domain (reviews, wishlist, loyalty, etc.)
- `components/` — new shared components (ReviewCard, WishlistButton, NotificationBell, LoyaltyBadge, etc.)
- `app/account/` — extend with wishlist, rewards, addresses, support, subscriptions pages
- `next.config.ts` — PWA plugin, CSP headers, i18n config
- `guides/PLAN.md` — update to reference this master plan

---

## Verification Approach (per phase)
- Run `npm run build` — zero TypeScript errors
- Run `npm run dev` — test all new UI flows manually
- Check Supabase dashboard — confirm new tables, RLS policies, and data flow correctly
- Stripe dashboard — verify payment/payout events for Phase A/E
- Playwright E2E — run critical path tests after Phase J
- Lighthouse CI — performance/accessibility scores before Phase K launch
