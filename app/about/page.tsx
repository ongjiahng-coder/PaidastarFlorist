import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'About Us — Paidastar Florist',
  description:
    'Learn about Paidastar Florist, a family-run Malaysian flower shop crafting fresh hand-tied bouquets and thoughtful gifts.',
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="rounded-3xl border border-rose-100 bg-white p-6 shadow-xs sm:p-10">
        <span className="inline-flex items-center rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
          Our Story
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          About Paidastar Florist
        </h1>
        <p className="mt-4 text-base leading-relaxed text-stone-600">
          Paidastar Florist is a family-run flower studio in Malaysia built on a
          simple promise: every bouquet should feel personal, fresh, and
          effortless to send. Whether you are celebrating a university
          graduation, surprising a loved one on their birthday, or marking an
          anniversary, our family hand-picks blooms and wraps each arrangement
          with care.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-[#fdfbf9] p-5">
            <h2 className="text-sm font-bold text-stone-900">
              Handcrafted Daily
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              Every bouquet is prepared fresh to order with quality wrapping,
              ribbons, and optional gift add-ons.
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-[#fdfbf9] p-5">
            <h2 className="text-sm font-bold text-stone-900">
              Direct Family Delivery
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              Our florists and drivers coordinate directly from prep to doorstep,
              keeping you updated along the way.
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-[#fdfbf9] p-5">
            <h2 className="text-sm font-bold text-stone-900">
              Custom Requests Welcome
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              Have a specific colour palette or inspiration photo? Send us a
              custom request and we will quote it for you.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800"
          >
            Browse Catalog
          </Link>
          <Link
            href="/custom-order"
            className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
          >
            Request Custom Bouquet
          </Link>
        </div>
      </section>
    </div>
  )
}
