# SPEC.md — PaidaStarFlorist (`paidastarflorist`)

## 1. Project Overview
A full-stack flower shop ordering and order-management web application for **PaidaStarFlorist** (`paidastarflorist`), a family business in Malaysia (currency: MYR / RM). It solves two core operational bottlenecks:
1. Eliminates the "Customer -> Family A (Instagram) -> Family B (Florist/Driver)" relay by putting website orders and manually logged Instagram orders into one shared, date-sorted queue.
2. Lets Family B directly notify ("On the Way" / "Arrived") or call the customer/recipient without going through Family A.

## 2. Tech Stack & Engineering Standards
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS) — follow project conventions in `AGENTS.md`.
- **Backend:** Supabase (PostgreSQL, Auth via `@supabase/ssr`, Row Level Security, Storage, Realtime).
- **Maps & Geocoding (RM0):** Geoapify Address Autocomplete (proxied via server-only `/api/geocode`, debounced 350ms, filtered to Malaysia `countrycode:my`) paired with Leaflet + OpenStreetMap for an interactive draggable minimap; native deep links for Google Maps & Waze navigation.
- **Notifications:** Telegram Bot API (server-side HTTP POST to shared family group on new orders/requests).
- **Testing:** Vitest for unit testing pure business logic (`lib/utils/`).
- **Deployment:** Local dev on Node.js -> Production on Cloudflare Workers (keep server code Workers-compatible; no local filesystem writes).
- **Core Principles & Design Patterns:**
  - **DRY:** Reusable UI components (`components/`), shared Zod schemas (`lib/validators/`), and shared pure helpers (`lib/utils/`).
  - **Repository Pattern:** All Supabase queries live inside `lib/repositories/`; UI components never query Supabase directly.
  - **Strategy Pattern:** Payment flows sit behind a `PaymentProvider` interface (`lib/payments/`) supporting COD, DuitNow QR, and future online gateways without rewriting checkout.
  - **Context / Provider Pattern:** Client-side multi-item shopping cart managed via `CartProvider` (`components/cart/`) synced with `localStorage`.
  - **Auth Guard Pattern:** Server-side role checks protecting `/admin/*` routes and admin Server Actions.
  - **Observer / Pub-Sub Pattern:** Supabase Realtime subscriptions for live `/admin` order updates.
  - **Currency Precision:** Store all monetary values as integer `sen` (e.g., RM85.00 = `8500`).

## 3. User Roles
1. **Guest Customer:** Browse catalog & add-ons, add multiple items to cart, checkout as guest, submit custom photo requests, track orders via `/track/[order_code]`, and call/PM the shop.
2. **Registered Customer (`role = 'customer'`):** Everything above + manage saved delivery addresses (`/account/addresses`) and select them during checkout.
3. **Family Admin (`role = 'admin'`):** Access `/admin` PWA, view Today's Prep Counter & urgency-sorted order queue, log manual Instagram DM orders, set custom quote prices, manually adjust delivery fees, verify DuitNow receipts, manage catalog/special dates/delivery rate settings, and trigger 1-tap GPS navigation, phone calls, and WhatsApp delivery notifications.

## 4. Feature Scope

### Phase 1 — Core MVP (V1)
- **Catalog, Add-ons & Multi-Item Cart (`/`, `/flowers/[id]`, Cart Drawer, `/checkout`):**
  - Browse available bouquets and add-ons (e.g., `Bouquet`, `Add-on`) with photo, name, category, and price (RM).
  - Add multiple different items and adjust quantities inside a persistent Cart Drawer before checkout.
  - **Checkout Screen:**
    - **Fulfillment Choice:** **Delivery** (auto-calculated distance-based fee) or **Self-Pickup** (RM0 fee, address optional).
    - **Address Autocomplete + Minimap:** Customer picks a saved address, taps "Use My Location", or types an address with Geoapify Autocomplete (`/api/geocode`, debounced 350ms, Malaysia `countrycode:my`). Selecting a suggestion centers the draggable Leaflet/OpenStreetMap minimap, fills `lat`/`lng`/postcode/city, and lets the customer edit their house/unit number or drag the pin to fine-tune. Includes graceful manual-entry fallback if autocomplete returns no match.
    - **Distance-Based Delivery Fee:** A Server Action calculates estimated road distance (`Haversine km * road_distance_multiplier`) against server-only `SHOP_LAT`/`SHOP_LNG` and returns the fee using `shop_settings`. If no pin is provided or distance exceeds `max_auto_delivery_km`, flag `delivery_fee_status = 'pending_review'` for admin confirmation.
    - **Delivery Schedule:** Date & time slot selector enforcing lead-time cutoff rules (`lib/utils/dates.ts`), displaying special-day notices and blocking dates marked `is_blocked = true`.
    - **Contact Toggle:** 2-option selector: **"Buy for myself"** (default — collects only `customer_name` and `customer_phone`) vs. **"Send to another recipient"** (`is_for_other = true` — reveals required `recipient_name` and `recipient_phone`, enforced conditionally via Zod `.superRefine()`).
    - **Gift & Notes:** Keep `card_message` and `additional_notes` available for both options (e.g., delivery instructions or surprise notes).
- **Custom Flower Requests (`/custom-order`):**
  - Upload 1–3 reference photos (JPG/PNG/WebP, max 5MB each) to Supabase Storage (`custom-requests` bucket), enter budget, delivery date/time, fulfillment/address pin details, contact toggle, and notes (saved as `order_type = 'custom'`, `order_status = 'quote_pending'`).
  - Optional direct PM button(s) to Instagram (`https://ig.me/m/<username>`) and/or WhatsApp (`https://wa.me/<number>`), shown automatically only when configured in `.env.local`.
- **Saved Addresses (`/account/addresses`):**
  - Logged-in customers add, edit, delete, and set a default address using the same Geoapify Autocomplete + draggable Leaflet minimap component (label, street/unit address, postcode, city, `lat`/`lng`, plus optional saved recipient name/phone).
- **Payment Options (V1):**
  - **Cash on Delivery / Pickup (COD):** Created with `payment_method = 'cod'`, `payment_status = 'unpaid'`.
  - **DuitNow QR:** Confirmation screen & `/track/[order_code]` show the shop DuitNow QR, exact RM total, 1-tap "Copy Order Code", an **Upload Payment Receipt** box (saves to `payment-receipts` bucket and sets `payment_status = 'pending_verification'`), plus optional IG/WhatsApp button.
- **Public Live Order Tracking (`/track/[order_code]`):**
  - Read-only status tracker (`Quote Pending` -> `Pending` -> `Preparing` -> `Out for Delivery` -> `Arrived` -> `Completed`) using unpredictable random order codes (e.g., `PSF-20261207-7K9P`).
- **Info & Contact (`/about`, `/faq`, Global Header/Footer):**
  - About Us page, FAQ accordion page, 1-tap Call Us (`tel:+60...`), and config-driven Instagram / WhatsApp buttons.
- **Admin Dashboard (`/admin` — PWA):**
  - Protected by Supabase Auth + `role = 'admin'` guard.
  - **Today's Prep Counter:** Top summary bar showing today's order count and total quantity per item to prepare.
  - **Urgency-Sorted Queue:** Sorted by `delivery_date ASC, delivery_time_slot ASC`. Filter tabs: *Today*, *Upcoming*, *Custom Quotes*, *Completed*. Highlights `pending_review` delivery fees clearly.
  - **Clean Contact Display:** Shows a single contact when `is_for_other = false`, and clearly separates **Buyer** (payment/quotes) vs. **Recipient** (delivery) when `is_for_other = true`.
  - **Manual Delivery Fee Adjustment:** On any order card, admin can edit `delivery_fee_sen` and add a `delivery_fee_note` (e.g., "Bridge toll" or "Free delivery promo"). Server Action sets `is_delivery_fee_overridden = true`, `delivery_fee_status = 'confirmed'`, and recalculates `total_sen = subtotal_sen + delivery_fee_sen`.
  - **Set Custom Quote Price:** On `quote_pending` orders, admin enters the agreed item price (RM) and confirms delivery fee, updating `total_sen` and moving the order to `pending`.
  - **Verify DuitNow Receipt:** View uploaded bank slip (via signed URL) inside the order card and tap **Mark as Paid**.
  - **Quick Add Manual IG Order (`+ Add Manual Order`):** Lets Family A log Instagram DM orders directly into Family B's queue (`source = 'instagram_manual'`).
  - **Real-Time Alerts:** Supabase Realtime live updates on `/admin` + Telegram Bot alert on every new catalog or custom order.
  - **1-Tap Delivery, Call & WhatsApp Notification Actions on Every Order Card:**
    - **Google Maps** & **Waze** deep links (`lat`/`lng` with encoded text address fallback).
    - **Call (`tel:`):** Single Call button when `is_for_other = false`; separate Call Buyer and Call Recipient buttons when `is_for_other = true`.
    - **Notify "On the Way" (WhatsApp):** Opens `https://wa.me/60...?text=...` targeting `recipient_phone ?? customer_phone` with a pre-filled message containing the order code and `/track/[order_code]` link.
    - **Notify "Arrived" (WhatsApp):** Opens `https://wa.me/60...?text=...` targeting `recipient_phone ?? customer_phone` with a pre-filled arrival message.
  - **Delivery Settings (`/admin/settings`):** Edit `shop_settings` (`base_delivery_fee_sen`, `included_km`, `per_km_fee_sen`, `max_auto_delivery_km`, `road_distance_multiplier`).
  - **Special Dates Manager (`/admin/special-dates`):** Mark special days (Graduation Ceremony, Valentine's Day, Mother's Day) with admin remarks, optional customer notice, and optional booking block.
  - **Catalog Manager (`/admin/flowers`):** Add, edit, toggle availability, or archive bouquets and add-ons.

### Phase 2 — Enhancements (V1.5)
- **Online Payment Gateway:** Plug Stripe FPX Test Mode or ToyyibPay/Billplz Sandbox into `lib/payments/` with server-side webhook verification.
- **PWA Web Push Notifications:** Optional lock-screen browser push alerts alongside Telegram.

## 5. Database Schema (Supabase PostgreSQL)
- **`profiles`:** `id` (uuid PK -> `auth.users`), `role` (`'customer' | 'admin'`, default `'customer'`), `full_name`, `phone`, `created_at`
- **`shop_settings`:** Single-row config (`id` int PK check `id = 1`), `base_delivery_fee_sen` (int, default `500`), `included_km` (double, default `3.0`), `per_km_fee_sen` (int, default `150`), `max_auto_delivery_km` (double, default `30.0`), `road_distance_multiplier` (double, default `1.25`), `updated_at`
- **`flowers`:** `id` (uuid PK), `name`, `description`, `price_sen` (int > 0), `category` (`'Bouquet' | 'Add-on'`), `image_url`, `is_available` (bool), `created_at`
- **`customer_addresses`:** `id` (uuid PK), `user_id` (FK -> `profiles.id`), `label`, `recipient_name` (nullable text), `recipient_phone` (nullable text), `address_line`, `postcode`, `city`, `lat`, `lng`, `is_default`, `created_at`
- **`orders`:**
  - `id` (uuid PK), `order_code` (unique unpredictable text, e.g., `PSF-20261207-7K9P`), `user_id` (nullable FK -> `profiles.id`)
  - `source` (`'website' | 'instagram_manual'`, default `'website'`), `order_type` (`'catalog' | 'custom'`), `fulfillment_type` (`'delivery' | 'pickup'`, default `'delivery'`)
  - `subtotal_sen` (nullable int), `delivery_distance_km` (nullable double), `delivery_fee_sen` (int, default `0`), `delivery_fee_status` (`'confirmed' | 'pending_review'`, default `'confirmed'`), `is_delivery_fee_overridden` (bool, default `false`), `delivery_fee_note` (nullable text), `total_sen` (nullable int)
  - `delivery_date` (date), `delivery_time_slot` (text)
  - `is_for_other` (bool, default `false`), `customer_name` (not null), `customer_phone` (not null), `recipient_name` (nullable text), `recipient_phone` (nullable text)
  - `delivery_address` (nullable text for pickup), `delivery_lat` (nullable double), `delivery_lng` (nullable double)
  - `card_message`, `additional_notes`, `custom_photo_urls` (text[], default `'{}'`)
  - `payment_method` (`'cod' | 'duitnow_qr' | 'online_gateway'`), `payment_status` (`'unpaid' | 'pending_verification' | 'paid'`), `payment_receipt_url` (nullable text)
  - `order_status` (`'quote_pending' | 'pending' | 'preparing' | 'out_for_delivery' | 'arrived' | 'completed' | 'cancelled'`)
  - `created_at`
- **`order_items`:**
  - `id` (uuid PK), `order_id` (FK -> `orders.id` ON DELETE CASCADE), `flower_id` (nullable FK -> `flowers.id` ON DELETE SET NULL)
  - `item_name_snapshot` (text, not null), `unit_price_sen` (int >= 0), `quantity` (int >= 1), `line_total_sen` (int >= 0)
- **`special_dates`:** `id` (uuid PK), `event_date` (unique date), `title`, `admin_remark`, `customer_notice`, `is_blocked` (bool), `created_at`

## 6. Security & RLS Rules
- `profiles`: Users can `SELECT` their own profile and `UPDATE` only `full_name` and `phone` — RLS prevents users from modifying their own `role`. First admin is promoted via Supabase SQL Editor.
- `shop_settings`, `flowers`, `special_dates`: Public `SELECT`; only `admin` can `INSERT/UPDATE/DELETE`.
- `customer_addresses`: Users can only read/write their own rows (`auth.uid() = user_id`).
- `orders` & `order_items`: Customers can `SELECT` their own orders/items; `admin` has full access; all catalog checkouts submit only `{ flowerId, quantity }` and delivery coordinates—item prices and distance-based delivery fees are computed exclusively on the server via Server Actions; public `/track/[order_code]` runs server-side and returns non-sensitive status/item/fee summaries only (no phone numbers or street addresses).
- Storage Buckets:
  - `custom-requests`: Restrict to `image/jpeg`, `image/png`, `image/webp`, max 5MB.
  - `payment-receipts`: Private bucket (admin views via signed URLs; restrict to images/PDF, max 5MB).
- Server-Only Secrets (NEVER use `NEXT_PUBLIC_` prefix): `SHOP_LAT`, `SHOP_LNG`, `GEOAPIFY_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, payment gateway secret keys.

## 7. Planned Folder Structure
- `app/` — Pages (`/`, `/flowers/[id]`, `/checkout`, `/custom-order`, `/track/[order_code]`, `/about`, `/faq`, `/account/addresses`, `/admin/*`), `app/api/geocode/route.ts`, and `app/actions/` (`'use server'`)
- `components/` — Reusable UI components, reusable Address Autocomplete + Leaflet Minimap picker, & `components/cart/CartProvider.tsx`
- `lib/supabase/` — SSR server & browser clients
- `lib/repositories/` — `flowers.ts`, `orders.ts`, `addresses.ts`, `specialDates.ts`, `settings.ts`
- `lib/validators/` — Zod validation schemas (including conditional `.superRefine()` checks)
- `lib/payments/` — `PaymentProvider` interface (`cod.ts`, `duitnow.ts`)
- `lib/utils/` — Pure testable helpers (`pricing.ts`, `delivery.ts`, `links.ts`, `dates.ts`, `orderCode.ts`) + `*.test.ts` unit tests

## 8. Build Milestones
1. **Milestone 1:** `SPEC.md`, Supabase setup & `.env.local` (including server-only `SHOP_LAT`, `SHOP_LNG`, `GEOAPIFY_API_KEY`), SQL schema (7 tables) + RLS policies, SSR Supabase clients, Vitest setup + first unit tests (`delivery.ts`, `links.ts`), push baseline to GitHub.
2. **Milestone 2:** Public storefront (`/`, `/flowers/[id]`, `/about`, `/faq`, global Call + optional IG/WhatsApp buttons) + seeded bouquets/add-ons + Multi-item Cart Drawer (`CartProvider`).
3. **Milestone 3:** Checkout Server Action (Zod + Geoapify Autocomplete & Leaflet minimap + server-side multi-item & distance-based delivery fee calculation + cutoff date rules + Buy for myself / Send to another recipient toggle + COD/DuitNow QR + Receipt Upload) + `/track/[order_code]` + Telegram Bot alerts.
4. **Milestone 4:** `/custom-order` with Supabase Storage photo upload + Customer Auth & Saved Addresses (`/account/addresses`).
5. **Milestone 5:** `/admin` PWA (Auth guard, Today's Prep Counter, urgency-sorted Realtime queue, Manual Delivery Fee Override, Set Custom Quote Price, Verify Receipt, `+ Add Manual Order` for IG DMs, 1-tap Maps/Waze/Call/WhatsApp "On the Way" & "Arrived" buttons, Delivery Settings, Special Dates & Catalog managers).
6. **Milestone 6:** Final Vitest suite pass, optional Payment Gateway sandbox adapter, and deploy to Cloudflare Workers.
6. **Billingual Polush milestone:** Bilingual Support (EN / Simplified Chinese)
