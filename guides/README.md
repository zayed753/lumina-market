# Ecommerce + Booking Platform

## Phase 1: Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Copy your project URL and anon key
3. Create `.env.local` file:

```bash
cp .env.local.example .env.local
```

4. Add your Supabase credentials to `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Run Database Schema

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Copy the contents of `supabase-schema.sql`
4. Paste and run it

This will create:

- 15+ database tables
- Row Level Security policies
- Indexes for performance
- Triggers for auto-updates
- Functions for business logic

### 4. Create Storage Buckets

In Supabase Dashboard → Storage, create these buckets:

- `product-images` (public)
- `avatars` (public)
- `documents` (private)

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
/app                   # Next.js App Router
/components
  /ui                  # Reusable UI components
  /forms               # Form components
  /layouts             # Layout components
/lib
  /supabase            # Supabase client/server utilities
  /stripe              # Stripe integration (Phase 7)
  /utils               # Helper functions
/types                 # TypeScript types
/public                # Static assets
```

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth
- **Storage:** Supabase Storage
- **Payments:** Stripe, PayPal, Razorpay (Phase 7)

## Next Steps

Phase 2 will cover:

- Authentication flows
- User profiles
- Admin role system
- Protected routes
