'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCart } from './CartProvider'
import { calculateLineTotalSen, formatSenToRm } from '@/lib/utils/pricing'

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalSen,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart()

  useEffect(() => {
    if (!isDrawerOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isDrawerOpen, closeDrawer])

  if (!isDrawerOpen) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={closeDrawer}
        aria-label="Close cart"
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px] transition-opacity"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Your Cart
            </h2>
            <p className="text-xs text-stone-500">
              {itemCount === 0
                ? 'No items added yet'
                : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-rose-700"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close cart drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                &times;
              </span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-2xl text-rose-700">
                ✿
              </div>
              <p className="text-base font-medium text-stone-900">
                Your bouquet bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-stone-500">
                Browse our fresh bouquets and thoughtful add-ons to build your
                order.
              </p>
              <Link
                href="/"
                onClick={closeDrawer}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-rose-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose-800"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {items.map((item) => {
                const lineTotalSen = calculateLineTotalSen(
                  item.priceSen,
                  item.quantity
                )
                return (
                  <li key={item.flowerId} className="flex gap-3.5 py-4">
                    <Link
                      href={`/flowers/${item.flowerId}`}
                      onClick={closeDrawer}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-rose-50"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xl text-rose-400">
                          ✿
                        </div>
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/flowers/${item.flowerId}`}
                            onClick={closeDrawer}
                            className="block truncate text-sm font-semibold text-stone-900 hover:text-rose-700"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {item.category} &middot;{' '}
                            {formatSenToRm(item.priceSen)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.flowerId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-xs font-medium text-stone-400 transition hover:text-rose-700"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.flowerId, item.quantity - 1)
                            }
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-l-full text-sm font-semibold text-stone-700 transition hover:bg-stone-200"
                          >
                            &minus;
                          </button>
                          <span className="min-w-[2rem] text-center text-xs font-semibold text-stone-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.flowerId, item.quantity + 1)
                            }
                            aria-label={`Increase quantity of ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-r-full text-sm font-semibold text-stone-700 transition hover:bg-stone-200"
                          >
                            +
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-stone-900">
                          {formatSenToRm(lineTotalSen)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-stone-50/80 px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-stone-600">Subtotal</span>
              <span className="text-lg font-bold text-stone-900">
                {formatSenToRm(subtotalSen)}
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Delivery fee (or free self-pickup) is calculated at checkout.
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="mt-4 flex w-full items-center justify-center rounded-full bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  )
}
