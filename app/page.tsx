import { Suspense } from 'react'
import Link from 'next/link'
import { getAvailableFlowers } from '@/lib/repositories/flowers'
import { CatalogGrid } from '@/components/catalog/CatalogGrid'

async function CatalogSection() {
  const flowers = await getAvailableFlowers()
  return <CatalogGrid flowers={flowers} />
}

function CatalogSkeleton() {
  return (
    <section className="py-10" aria-label="Loading catalog">
      <div className="flex items-center justify-between">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-stone-200" />
        <div className="h-9 w-64 animate-pulse rounded-full bg-stone-200" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-stone-200 bg-white p-4"
          >
            <div className="aspect-square w-full animate-pulse rounded-2xl bg-stone-200" />
            <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-stone-200" />
            <div className="mt-2 h-4 w-full animate-pulse rounded bg-stone-100" />
            <div className="mt-5 flex justify-between">
              <div className="h-6 w-20 animate-pulse rounded bg-stone-200" />
              <div className="h-8 w-24 animate-pulse rounded-full bg-stone-200" />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Hero */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-amber-50/70 px-6 py-10 sm:px-10 sm:py-14">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
            ✿ Handcrafted in Malaysia
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            Fresh Bouquets &amp; Thoughtful Gifts, Delivered with Care
          </h1>
          <p className="mt-3 text-base leading-relaxed text-stone-600">
            From classic roses and graduation sunflowers to chocolates and
            handwritten cards—order online for doorstep delivery or RM0
            self-pickup.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#catalog-heading"
              className="inline-flex items-center justify-center rounded-full bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800"
            >
              Shop Bouquets
            </a>
            <Link
              href="/custom-order"
              className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              Request Custom Bouquet
            </Link>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogSection />
      </Suspense>
    </div>
  )
}
