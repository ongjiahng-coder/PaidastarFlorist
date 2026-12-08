'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { Flower, FlowerCategory } from '@/lib/repositories/flowers'
import { useCart } from '@/components/cart/CartProvider'
import { formatSenToRm } from '@/lib/utils/pricing'

type FilterTab = 'All' | FlowerCategory

const FILTER_TABS: FilterTab[] = ['All', 'Bouquet', 'Add-on']

export function CatalogGrid({ flowers }: { flowers: Flower[] }) {
  const [activeCategory, setActiveCategory] = useState<FilterTab>('All')
  const { addItem } = useCart()

  const counts = useMemo(() => {
    const bouquetCount = flowers.filter((f) => f.category === 'Bouquet').length
    const addonCount = flowers.filter((f) => f.category === 'Add-on').length
    return {
      All: flowers.length,
      Bouquet: bouquetCount,
      'Add-on': addonCount,
    }
  }, [flowers])

  const filteredFlowers = useMemo(() => {
    if (activeCategory === 'All') return flowers
    return flowers.filter((flower) => flower.category === activeCategory)
  }, [flowers, activeCategory])

  return (
    <section aria-labelledby="catalog-heading" className="py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="catalog-heading"
            className="text-2xl font-bold tracking-tight text-stone-900"
          >
            Fresh Catalog
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Select a handcrafted bouquet and pair it with thoughtful add-ons.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter catalog by category"
          className="inline-flex w-full rounded-full border border-stone-200 bg-white p-1 sm:w-auto"
        >
          {FILTER_TABS.map((tab) => {
            const isSelected = activeCategory === tab
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(tab)}
                className={`flex-1 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:flex-initial ${
                  isSelected
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            )
          })}
        </div>
      </div>

      {filteredFlowers.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <p className="text-base font-medium text-stone-900">
            No items available in this category yet.
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Looking for something specific? Try a{' '}
            <Link
              href="/custom-order"
              className="font-semibold text-rose-700 underline underline-offset-2"
            >
              Custom Bouquet Request
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredFlowers.map((flower) => (
            <article
              key={flower.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Link
                href={`/flowers/${flower.id}`}
                className="relative aspect-square w-full overflow-hidden bg-rose-50"
              >
                {flower.image_url ? (
                  <Image
                    src={flower.image_url}
                    alt={flower.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl text-rose-300">
                    ✿
                  </div>
                )}
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-stone-700 backdrop-blur-xs">
                  {flower.category}
                </span>
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/flowers/${flower.id}`}
                    className="text-base font-semibold text-stone-900 transition hover:text-rose-700"
                  >
                    {flower.name}
                  </Link>
                </div>

                {flower.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
                    {flower.description}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <span className="text-base font-bold text-rose-800">
                    {formatSenToRm(flower.price_sen)}
                  </span>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/flowers/${flower.id}`}
                      className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        addItem({
                          flowerId: flower.id,
                          name: flower.name,
                          priceSen: flower.price_sen,
                          category: flower.category,
                          imageUrl: flower.image_url,
                        })
                      }
                      className="rounded-full bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-800"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
