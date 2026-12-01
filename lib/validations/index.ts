import { z } from 'zod';
import { VALIDATION } from '@/lib/constants';

// Auth Schemas
export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(VALIDATION.MIN_PASSWORD_LENGTH, `Password must be at least ${VALIDATION.MIN_PASSWORD_LENGTH} characters`)
    .max(VALIDATION.MAX_PASSWORD_LENGTH, `Password must be less than ${VALIDATION.MAX_PASSWORD_LENGTH} characters`),
  fullName: z
    .string()
    .min(VALIDATION.MIN_NAME_LENGTH, `Name must be at least ${VALIDATION.MIN_NAME_LENGTH} characters`)
    .max(VALIDATION.MAX_NAME_LENGTH, `Name must be less than ${VALIDATION.MAX_NAME_LENGTH} characters`),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

// Profile Schema
export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .min(VALIDATION.MIN_NAME_LENGTH)
    .max(VALIDATION.MAX_NAME_LENGTH)
    .optional(),
  phone: z
    .string()
    .regex(VALIDATION.PHONE_REGEX, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
  avatarUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
});

// Product Schema
export const productSchema = z.object({
  name: z.string().min(2, 'Product name must be at least 2 characters'),
  slug: z.string().min(2, 'Slug is required'),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  basePrice: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional(),
  categoryId: z.string().uuid('Invalid category ID').optional(),
  sku: z.string().optional(),
  trackInventory: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  requiresShipping: z.boolean().default(true),
});

// Address Schema
export const addressSchema = z.object({
  line1: z.string().min(5, 'Address is required'),
  line2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State/Province is required'),
  zip: z.string().regex(VALIDATION.ZIP_CODE_REGEX, 'Invalid ZIP code'),
  country: z.string().min(2, 'Country is required'),
});

// Checkout Schema
export const checkoutSchema = z.object({
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  useSameAddress: z.boolean().default(true),
  customerNotes: z.string().max(500).optional(),
});

// Coupon Schema
export const couponSchema = z.object({
  code: z.string().min(3, 'Coupon code is required'),
});

// Booking Schema
export const bookingSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  slotId: z.string().uuid('Invalid slot ID'),
  customerName: z.string().min(2, 'Name is required'),
  customerEmail: z.string().email('Invalid email'),
  customerPhone: z.string().regex(VALIDATION.PHONE_REGEX, 'Invalid phone number'),
  notes: z.string().max(500).optional(),
});

// Review Schema
export const reviewSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  rating: z.number().min(1).max(5, 'Rating must be between 1 and 5'),
  title: z.string().max(100).optional(),
  comment: z.string().max(1000).optional(),
});

// Newsletter Schema
export const newsletterSchema = z.object({
  email: z.string().email('Invalid email address'),
});

// Contact Schema
export const contactSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email address'),
  subject: z.string().min(5, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

// Type exports
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type NewsletterInput = z.infer<typeof newsletterSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
