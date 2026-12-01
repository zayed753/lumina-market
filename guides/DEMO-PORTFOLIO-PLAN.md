# Lumina Market — Portfolio Demo Plan

> **Goal:** Zero-Supabase portfolio demo. All data lives in seeded mock + `sessionStorage` (clears when the tab closes). Existing backend code stays in repo but is disconnected in demo mode.

## Brand

| Item | Value |
|------|--------|
| Name | **Lumina Market** |
| Tagline | Discover. Shop. Book. |
| Accent | Teal `#0d9488` · Slate `#0f172a` · Gold CTA `#d97706` |

## User types → demo buttons (3)

| Button | Role | Lands on |
|--------|------|----------|
| Demo Customer | `customer` | `/account` |
| Demo Seller | `seller` | `/seller/dashboard` |
| Demo Admin | `admin` | `/admin/dashboard` |

Guests browse the shop freely. Auth-required actions show a modal with the three demo buttons.

## Architecture

```
sessionStorage (lumina_demo_v1)  ← clears on tab close
        ↑
DemoProvider + fetch interceptor  ← client API calls never hit Supabase
        ↑
lib/demo/seed/*                   ← static catalog, orders, bookings, analytics
        ↑
services/* (isDemoMode branch)    ← SSR pages (home, products) use mock data
```

**Demo mode ON when:** `NEXT_PUBLIC_DEMO_MODE=true` OR Supabase env vars are missing.

## Guide files reference

| File | Purpose |
|------|---------|
| `guides/MASTER-PLAN.md` | Production roadmap: seller marketplace, loyalty, returns, gift cards, social |
| `guides/peppy-dazzling-blum.md` | Duplicate of master plan (implementation tracker) |
| `.github/copilot-instructions.md` | Code conventions; planning docs only in `guides/` |

**Social media** (`/api/social/instagram`, `facebook`): optional feeds when env vars set; demo returns curated mock posts.

**Booking** (`/services`, `/book/[slug]`): 12 bookable services, 14-day slot grid, session-persisted bookings.

---

## Phase 1 — Foundation ✅ (complete)

- [x] Demo config, brand constants, `isDemoMode()`
- [x] Large seed catalog (108 products, categories, hero slides, sellers)
- [x] `sessionStorage` store (cart, wishlist, orders, bookings, notifications)
- [x] `DemoProvider` + auth modal + fetch interceptor
- [x] Rebrand Header/Footer (Lumina Market)
- [x] Remove legacy `/dashboard` → redirect `/account`
- [x] Disconnect Supabase in layout/services/middleware when demo
- [x] Homepage + product catalog SSR from mock data
- [x] `npm run build` passes

## Phase 2 — Shop flow (customer) ✅ (complete)

- [x] Product detail + reviews + Q&A + recently viewed (`ProductViewTracker`)
- [x] Search API with pagination; compare uses `sessionStorage`
- [x] Cart (add/update/remove/clear) via demo API
- [x] Checkout: address → shipping → coupon `LUMINA10` → demo payment → success
- [x] Order tracking `/track/[orderNumber]` with timeline
- [x] Wishlist + reviews + Q&A auth modal for guests
- [x] Booking flow: services → calendar (14 days) → success
- [x] Stub pages: `/deals`, `/gift-cards`, `/registry`, `/support`

### Phase 2 demo flows (for client walkthrough)

1. **Guest shop:** Home → product → add to cart → checkout prompts Demo Customer
2. **Checkout:** Fill address → shipping auto-loads → `LUMINA10` coupon → pay with demo card
3. **Post-purchase:** Success page → Track order → timeline updates by status
4. **Book service:** `/services` → pick service → calendar slot → confirm
5. **Engagement:** Wishlist, write review, ask question (all gate with demo modal)

## Phase 3 — Customer account ✅ (complete)

- [x] `AccountShell` layout with sidebar nav + demo auth gate
- [x] `/account` hub + all sub-pages with rich session mock data
- [x] Orders (incl. demo invoice download), addresses CRUD, returns, support tickets + thread
- [x] Rewards (redeem → store credit), referrals, subscriptions (pause/resume/cancel)
- [x] Store credit, notification preferences, profile edit, 2FA stubs (session-only)
- [x] `lib/demo/seed/account.ts` — returns, tickets, subscriptions, loyalty txs

## Phase 4 — Seller dashboard ✅ (complete)

- [x] Seller layout with Lumina sidebar, demo auth gate, session logout
- [x] Dashboard stats + recent order items from seeded seller data
- [x] Products list (search, pagination, toggle active), add product page
- [x] Orders with status filters; bookings with service/customer details
- [x] Earnings summary + payout history; analytics charts by period
- [x] Storefront + settings profile PATCH persisted in session
- [x] Onboarding registers as Demo Seller with profile seed
- [x] `lib/demo/seed/seller.ts` — orders, bookings, payouts, analytics

## Phase 5 — Admin dashboard ✅ (complete)

- [x] `app/admin/layout.tsx` — dark admin sidebar + demo auth gate
- [x] Dashboard analytics (period KPIs, charts, recent orders feed in demo mode)
- [x] Orders, customers, sellers (approve/reject/suspend), bookings, returns
- [x] Inventory alerts, adjust stock, CSV report download
- [x] Hero slides CRUD, flash sales CRUD (session-persisted)
- [x] Admin support tickets list + detail thread
- [x] Products page uses demo API; `lib/demo/seed/admin.ts`

## Phase 6 — Polish & deploy ✅ (complete)

- [x] `ToastProvider` + cart/wishlist success toasts
- [x] `EmptyState` component; cart + catalog empty states
- [x] Route `loading.tsx` for shop + cart; skeletons on key dashboards
- [x] `MobileNavDrawer` — hamburger menu with categories + demo roles
- [x] `DemoBanner` — portfolio disclaimer strip
- [x] `vercel.json` + `.env.example` — deploy with zero env vars

### Vercel deploy (portfolio)

1. Push repo to GitHub and import in [Vercel](https://vercel.com)
2. **No environment variables required** — demo mode auto-enables when Supabase vars are absent
3. Optional: set `NEXT_PUBLIC_DEMO_MODE=true` to force demo even with Supabase configured
4. Build command: `npm run build` (default)
5. Share the live URL on Upwork — guests browse; use Demo Customer / Seller / Admin buttons

---

## What we are NOT deleting

Auth routes, Supabase clients, migrations, payment webhooks — kept for future production use. Demo mode bypasses them via `isDemoMode()` checks and client fetch interception.

## Key files (Phase 1–6)

| Path | Role |
|------|------|
| `lib/demo/api-router.ts` | Client-side API mock (shop, account, seller, admin, 2FA) |
| `lib/demo/store.ts` | `sessionStorage` session state |
| `lib/demo/seed/catalog.ts` | 108 products |
| `lib/demo/seed/account.ts` | Returns, tickets, subscriptions, loyalty, referrals |
| `lib/demo/seed/seller.ts` | Seller orders, bookings, payouts, analytics |
| `lib/demo/seed/admin.ts` | Admin analytics, sellers, inventory, flash sales |
| `components/account/AccountShell.tsx` | Account sidebar + demo auth gate |
| `app/seller/layout.tsx` | Seller sidebar + demo auth gate |
| `app/admin/layout.tsx` | Admin sidebar + demo auth gate |
| `components/demo/DemoProvider.tsx` | Demo auth + fetch patch |
| `components/checkout/DemoPaymentGateway.tsx` | Fake card checkout |
| `components/demo/DemoMarketingPage.tsx` | Deals / gift cards / registry shells |
| `components/ui/ToastProvider.tsx` | Global toast notifications |
| `components/layouts/MobileNavDrawer.tsx` | Mobile navigation drawer |
| `components/demo/DemoBanner.tsx` | Portfolio demo disclaimer |
| `vercel.json` | Zero-config Vercel deployment |
