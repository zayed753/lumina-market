-- Grant Admin Access
-- Run this in your Supabase SQL Editor to make a user an admin.
-- Replace 'your-email@example.com' with the actual email address.

UPDATE profiles
SET role = 'admin'
WHERE email = 'khanzayed197@gmail.com';

-- Verify it worked:
SELECT id, email, role FROM profiles WHERE email = 'your-email@example.com';

-- ─────────────────────────────────────────────────────────────────────────────
-- HOW TO ACCESS THE ADMIN PANEL
-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Open the Supabase dashboard → SQL Editor
-- 2. Run the UPDATE above with your email
-- 3. Log in to the site at /login
-- 4. Navigate to /admin  (or click the "Admin Panel" link in the account menu)
--
-- The admin panel is at: http://localhost:3001/admin
-- Main sections:
--   /admin/dashboard      — analytics & revenue overview
--   /admin/products       — manage products
--   /admin/orders         — view & manage orders
--   /admin/customers      — customer list
--   /admin/inventory      — stock levels
--   /admin/promotions     — coupons & promotions
--   /admin/sellers        — approve/reject seller applications
--   /admin/bookings       — booking management
--   /admin/hero-slides    — manage homepage carousel
-- ─────────────────────────────────────────────────────────────────────────────
