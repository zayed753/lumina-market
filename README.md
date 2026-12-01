# Lumina Market

A portfolio demo of a full-stack marketplace: shop a product catalog, complete checkout, book service appointments, and explore customer, seller, and admin dashboards.

The app is designed to run **with zero environment variables**. All catalog, order, booking, and dashboard data is seeded and stored in the browser session (`sessionStorage`). Closing the tab resets the session. No real payments are processed.

## Tech stack

- **App:** Next.js (App Router) and TypeScript
- **UI:** React, Tailwind CSS
- **Demo data:** in-memory / `sessionStorage` seed (108 products, including 12 bookable services)
- **Optional production path (not required for the demo):** Supabase, Stripe, PayPal, Razorpay, Resend, Upstash Redis

## Features

- Product catalog with search, filters, and sorting
- Cart, coupons (`LUMINA10` for 10% off), shipping options, and a demo payment form
- Order tracking and downloadable demo invoices
- Service booking with a 14-day slot calendar
- Customer account: orders, bookings, wishlist, addresses, returns, rewards, referrals, store credit
- Seller dashboard: products, orders, bookings, earnings, analytics
- Admin dashboard: orders, products, customers, sellers, bookings, promotions
- Gift cards, deals, and a complete set of legal / help pages
- Multi-currency display and language switcher (EN / ES / FR / AR)

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file is required.

To force demo mode even when Supabase keys are present, create `.env.local`:

```bash
NEXT_PUBLIC_DEMO_MODE=true
```

Build:

```bash
npm run build
npm start
```

## Demo accounts

Use the header buttons, or the sign-in modal when a page requires auth:

| Role | Button | Lands on |
|------|--------|----------|
| Customer | **Demo Customer** | `/account` (Alex Morgan) |
| Seller | **Demo Seller** | `/seller/dashboard` (Jordan Blake) |
| Admin | **Demo Admin** | `/admin/dashboard` (Taylor Reed) |

Guests can browse the shop freely. Checkout, bookings that need a name, and account pages prompt you to pick a demo role.

Suggested walkthrough:

1. Browse a product, add it to the cart, and check out with any address. Choose a shipping method, optionally apply `LUMINA10`, and pay with the demo card form.
2. Open `/services`, pick a service, choose a time slot, and confirm the booking.
3. Switch to **Demo Seller** and **Demo Admin** to inspect the back office.

## Project layout

```
app/            Routes (shop, booking, account, seller, admin, API)
components/     UI (layout, checkout, booking, dashboards)
lib/demo/       Demo mode, seed catalog, and API mocks
services/       Server services (demo-aware)
```

Production integrations (Supabase, Stripe, and related webhooks) remain in the repo for a future live deployment, but they are bypassed automatically when env vars are missing.

## Notes

This is a portfolio project, not a live store. Do not enter real payment card numbers or sensitive personal data.
