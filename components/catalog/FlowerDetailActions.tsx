'use client'

import { useState } from 'react'
import type { Flower } from '@/lib/repositories/flowers'
import { useCart } from '@/components/cart/CartProvider'
import { formatSenToRm } from '@/lib/utils/pricing'

export function FlowerDetailActions({ flower }: { flower: Flower }) {
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()

  const handleAddToCart = () => {
    if (!flower.is_available) return
    addItem(
      {
        flowerId: flower.id,
        name: flower.name,
        priceSen: flower.price_sen,
        category: flower.category,
        imageUrl: flower.image_url,
      },
      quantity
    )
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm font-medium text-stone-700">Quantity</span>
        <div className="inline-flex items-center rounded-full border border-stone-300 bg-white">
          <button
            type="button"
            onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
            disabled={!flower.is_available || quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-10 w-10 items-center justify-center rounded-l-full text-base font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            &minus;
          </button>
          <span className="min-w-[2.5rem] text-center text-sm font-semibold text-stone-900">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((prev) => prev + 1)}
            disabled={!flower.is_available}
            aria-label="Increase quantity"
            className="flex h-10 w-10 items-center justify-center rounded-r-full text-base font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!flower.is_available}
        className="flex w-full items-center justify-center rounded-full bg-rose-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 sm:w-auto sm:min-w-[240px]"
      >
        {flower.is_available
          ? `Add to Cart — ${formatSenToRm(flower.price_sen * quantity)}`
          : 'Currently Unavailable'}
      </button>
    </div>
  )
}
