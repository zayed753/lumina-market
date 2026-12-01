# GitHub Copilot — Workspace Instructions

## Project
Next.js 16 + Supabase ecommerce + booking platform. TypeScript, Tailwind CSS, Stripe/PayPal/Razorpay, Resend, Zod.
Implementation plan is tracked in `guides/peppy-dazzling-blum.md`.

## Strict Rules — NEVER violate these

### Files you must NEVER create
- Any new `.md` files in the project root (the root already has `README.md` — do not create more)
- `PHASE-*.md`, `PLAN.md`, `SETUP-*.md`, `ARCHITECTURE.md`, `*-COMPLETE.md`, `QUICK-REFERENCE*.md` or any other documentation/notes .md files in the root
- `.env.local` — this file must be created by the developer manually from `.env` guidance only
- `.env.local.example` — do not recreate this file
- Any `.env*` files at all

### Markdown files that ARE allowed
- `guides/*.md` — the guides folder is the only place for planning docs
- `README.md` — already exists, only UPDATE it if explicitly asked

### Why this rule exists
These files were previously auto-created by Copilot during coding sessions and cluttered the root directory. They must not be recreated.

## Code conventions
- Always use `@/` path aliases
- API routes use `requireAuth()` from `@/lib/utils/auth`
- Supabase server client: `createClient()` from `@/lib/supabase/server`
- Supabase browser client: `createClient()` from `@/lib/supabase/client`
- All pages are `'use client'` unless they need server data, in which case they are async Server Components
- Zod validation on all API route inputs
- Tailwind + shadcn-style classes only (no inline styles except dynamic ones)
- lucide-react for icons

## Database
- All new tables go in `supabase/migrations/` as a new `.sql` file with date prefix
- Always use `IF NOT EXISTS` for CREATE TABLE/INDEX
- Always enable RLS and add policies
- Never use `any` in DB queries — use typed Supabase client where possible

## What NOT to do
- Do not create commit messages, changelogs, or release notes
- Do not create README updates unless explicitly asked
- Do not output shell scripts that write files to disk unless asked
- Do not run `npm install` for packages already in package.json
