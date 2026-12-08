import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'

export const metadata: Metadata = {
  title: 'Checkout — Paidastar Florist',
  description:
    'Complete your bouquet order with doorstep delivery or RM0 self-pickup.',
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="text-xs font-semibold tracking-wide text-rose-700 uppercase hover:text-rose-800"
          >
            &larr; Continue Shopping
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-900">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Choose delivery or free self-pickup, schedule your slot, and place
            your order.
          </p>
        </div>
      </div>

      <CheckoutForm />
    </div>
  )
}
