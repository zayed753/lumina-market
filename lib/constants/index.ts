/**
 * Application Constants
 * Centralized configuration values for the application
 */

// API Configuration
export const API_CONFIG = {
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
} as const;

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  PRODUCTS_PER_PAGE: 24,
  ORDERS_PER_PAGE: 50,
  MAX_PAGE_SIZE: 100,
} as const;

// User Roles
export const USER_ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
} as const;

// Order Statuses
export const ORDER_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
} as const;

// Payment Statuses
export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
} as const;

// Payment Gateways
export const PAYMENT_GATEWAYS = {
  STRIPE: 'stripe',
  PAYPAL: 'paypal',
  RAZORPAY: 'razorpay',
  SQUARE: 'square',
} as const;

// Booking Statuses
export const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
} as const;

// Product Types
export const PRODUCT_TYPES = {
  PHYSICAL: 'physical',
  DIGITAL: 'digital',
  SERVICE: 'service',
  BOOKING: 'booking',
} as const;

// Tax Rates (example - should be configurable)
export const TAX_RATES = {
  DEFAULT: 0.10, // 10%
  REDUCED: 0.05, // 5%
  ZERO: 0,
} as const;

// Shipping
export const SHIPPING = {
  FREE_SHIPPING_THRESHOLD: 50, // USD
  DEFAULT_WEIGHT_UNIT: 'kg',
  DEFAULT_DIMENSION_UNIT: 'cm',
} as const;

// File Upload
export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'application/msword'],
} as const;

// Inventory
export const INVENTORY = {
  LOW_STOCK_THRESHOLD: 5,
  OUT_OF_STOCK_THRESHOLD: 0,
} as const;

// Cache Times (in seconds)
export const CACHE_TIME = {
  PRODUCTS: 300, // 5 minutes
  CATEGORIES: 600, // 10 minutes
  USER_PROFILE: 60, // 1 minute
  CART: 30, // 30 seconds
} as const;

// Validation
export const VALIDATION = {
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 100,
  PHONE_REGEX: /^\+?[1-9]\d{1,14}$/,
  ZIP_CODE_REGEX: /^\d{5}(-\d{4})?$/,
} as const;

// Routes
export const ROUTES = {
  HOME: '/',
  SHOP: '/products',
  CART: '/cart',
  CHECKOUT: '/checkout',
  LOGIN: '/login',
  SIGNUP: '/signup',
  PROFILE: '/profile',
  ORDERS: '/orders',
  BOOKINGS: '/bookings',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_PRODUCTS: '/admin/products',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_CUSTOMERS: '/admin/customers',
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  GENERIC: 'Something went wrong. Please try again.',
  UNAUTHORIZED: 'You must be logged in to access this.',
  FORBIDDEN: 'You do not have permission to access this.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN: 'Welcome back!',
  SIGNUP: 'Account created successfully!',
  LOGOUT: 'Logged out successfully.',
  PROFILE_UPDATED: 'Profile updated successfully.',
  ORDER_PLACED: 'Order placed successfully!',
  BOOKING_CONFIRMED: 'Booking confirmed!',
  ITEM_ADDED_TO_CART: 'Item added to cart.',
  PASSWORD_RESET_SENT: 'Password reset email sent. Check your inbox.',
} as const;

// Environment
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
export const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// Feature Flags (for gradual rollouts)
export const FEATURES = {
  SOCIAL_LOGIN: false,
  WISHLIST: true,
  REVIEWS: true,
  LIVE_CHAT: false,
  MULTI_CURRENCY: false,
  GIFT_CARDS: false,
} as const;
