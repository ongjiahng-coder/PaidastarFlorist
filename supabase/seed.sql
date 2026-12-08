-- Paidastar Florist — Idempotent Seed Data for Catalog (`public.flowers`)
-- Run this script in the Supabase SQL Editor after `supabase/schema.sql`.

insert into public.flowers (
  id,
  name,
  description,
  price_sen,
  category,
  image_url,
  is_available
)
values
  (
    '11111111-1111-4111-8111-000000000001',
    'Classic Red Rose Bouquet',
    'Hand-tied bouquet of 12 fresh red roses accented with eucalyptus foliage and signature matte Korean wrapping.',
    9800,
    'Bouquet',
    'https://placehold.co/800x800/fdf2f4/9f1239.png?text=Classic+Red+Rose+Bouquet',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000002',
    'Sunflower Graduation Bouquet',
    'Bright golden sunflowers paired with white chamomile and crisp ribbon wrap—a Malaysian convocation favourite.',
    7500,
    'Bouquet',
    'https://placehold.co/800x800/fefce8/854d0e.png?text=Sunflower+Graduation+Bouquet',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000003',
    'Dreamy Baby''s Breath Bouquet',
    'Cloud-like pastel-tinted gypsophila wrapped in soft translucent paper with satin ribbon.',
    6500,
    'Bouquet',
    'https://placehold.co/800x800/f5f3ff/5b21b6.png?text=Babys+Breath+Bouquet',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000004',
    'Pastel Tulip Bouquet',
    'Seasonal blush and cream tulips arranged for birthdays, anniversaries, and thoughtful surprises.',
    12800,
    'Bouquet',
    'https://placehold.co/800x800/fff1f2/be123c.png?text=Pastel+Tulip+Bouquet',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000005',
    'Hydrangea & Rose Medley',
    'Lush blue-violet hydrangea surrounded by cream roses and baby''s breath for grand celebrations.',
    14500,
    'Bouquet',
    'https://placehold.co/800x800/eff6ff/1e40af.png?text=Hydrangea+%26+Rose+Medley',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000006',
    'Ferrero Rocher Add-on (8 pcs)',
    'Box of 8 Ferrero Rocher hazelnut chocolates—pairs effortlessly with any bouquet.',
    2500,
    'Add-on',
    'https://placehold.co/800x800/fef3c7/92400e.png?text=Ferrero+Rocher+Add-on',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000007',
    'Mini Plush Bear Add-on',
    'Soft 18cm keepsake plush bear tucked neatly alongside your flower bouquet.',
    1800,
    'Add-on',
    'https://placehold.co/800x800/faf5ff/6b21a8.png?text=Mini+Plush+Bear',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000008',
    'Handwritten Greeting Card',
    'Thick textured keepsake card with your personal message handwritten by our florist.',
    500,
    'Add-on',
    'https://placehold.co/800x800/f0fdf4/166534.png?text=Greeting+Card',
    true
  )
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  price_sen = excluded.price_sen,
  category = excluded.category,
  image_url = excluded.image_url,
  is_available = excluded.is_available;
