import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { buildTelHref, normalizeMalaysianPhone } from '@/lib/utils/links'
import { formatSenToRm } from '@/lib/utils/pricing'

export const metadata: Metadata = {
  title: 'Order Request Received — Paidastar Florist',
  description:
    'Your Paidastar Florist order request is pending shop review and confirmation.',
}

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const readParam = (key: string): string => {
    const val = params[key]
    return typeof val === 'string' ? val : ''
  }

  const orderCode = readParam('code')
  const subtotalSen = Number(readParam('subtotal')) || 0
  const deliveryFeeSen = Number(readParam('fee')) || 0
  const totalSen = Number(readParam('total')) || 0
  const feeStatus = readParam('feeStatus')
  const fulfillment = readParam('fulfillment')
  const payment = readParam('payment')
  const deliveryDate = readParam('date')
  const deliverySlot = readParam('slot')

  const shopPhone = process.env.NEXT_PUBLIC_SHOP_PHONE?.trim() ?? ''
  const telHref = shopPhone ? buildTelHref(shopPhone) : ''

  const whatsappRaw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ?? ''
  const whatsappDigits = whatsappRaw
    ? normalizeMalaysianPhone(whatsappRaw)
    : ''
  const whatsappText = orderCode
    ? `Hi Paidastar Florist! I just placed order ${orderCode}.`
    : 'Hi Paidastar Florist! I have a question about my order.'
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappText)}`
    : ''

  if (!orderCode) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white px-6 py-14 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-stone-900">
          Order Confirmation
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          No order reference was found. If you just placed an order, please
          contact us directly.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-rose-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-rose-800"
        >
          Back to Catalog
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          ✓
        </div>
        <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
          Order Request Submitted
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">
          Your order request is pending review
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {fulfillment === 'pickup'
            ? 'No payment is required yet. Please wait for our shop to confirm stock availability and your pickup details via WhatsApp before making payment.'
            : 'No payment is required yet. Please wait for our shop to confirm stock availability and your final delivery fee via WhatsApp before making payment.'}
        </p>

        <div className="mt-5 inline-flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-3">
          <span className="text-xs font-medium text-stone-500">
            Order Reference
          </span>
          <span className="mt-0.5 font-mono text-xl font-bold tracking-wider text-rose-900">
            {orderCode}
          </span>
        </div>
      </div>

      {/* Summary Details */}
      <div className="mt-8 space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Fulfillment</span>
          <span className="font-semibold text-stone-900">
            {fulfillment === 'pickup' ? 'Self-Pickup (RM 0.00)' : 'Delivery'}
          </span>
        </div>
        {deliveryDate && (
          <div className="flex items-center justify-between">
            <span className="text-stone-600">Scheduled Date &amp; Slot</span>
            <span className="font-semibold text-stone-900">
              {deliveryDate} &middot; {deliverySlot}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Payment Method</span>
          <span className="font-semibold text-stone-900">
            {payment === 'duitnow_qr'
              ? 'DuitNow QR'
              : 'Cash on Delivery / Pickup'}
          </span>
        </div>

        <div className="border-t border-stone-200 pt-3 space-y-2">
          <div className="flex items-center justify-between text-stone-600">
            <span>Subtotal</span>
            <span>{formatSenToRm(subtotalSen)}</span>
          </div>
          <div className="flex items-center justify-between text-stone-600">
            <span>
              {fulfillment === 'pickup'
                ? 'Self-Pickup'
                : 'Estimated Delivery Fee'}
            </span>
            {fulfillment === 'pickup' ? (
              <span className="font-medium text-emerald-700">RM 0.00</span>
            ) : feeStatus === 'pending_review' ? (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Pending Manual Quote
              </span>
            ) : (
              <span>{formatSenToRm(deliveryFeeSen)}</span>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
            <span>Estimated Total</span>
            <span className="text-rose-800">{formatSenToRm(totalSen)}</span>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-700">
        <h2 className="font-semibold text-stone-900">What Happens Next</h2>
        {payment === 'duitnow_qr' ? (
          <p className="mt-1.5 leading-relaxed">
            Your order request (<strong>{orderCode}</strong>) is pending shop
            review. Please wait for our WhatsApp confirmation of flower
            availability and final total before transferring via{' '}
            <strong>DuitNow QR</strong>.
          </p>
        ) : (
          <p className="mt-1.5 leading-relaxed">
            Your order request (<strong>{orderCode}</strong>) is pending shop
            review. Once we confirm availability and your final total via
            WhatsApp, you may pay by{' '}
            <strong>Cash on Delivery / Pickup</strong> when receiving your
            flowers.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            WhatsApp Shop
          </a>
        )}
        {telHref && (
          <a
            href={telHref}
            className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
          >
            Call {shopPhone}
          </a>
        )}
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800"
        >
          Back to Catalog
        </Link>
      </div>
    </div>
  )
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense
        fallback={
          <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-3xl bg-stone-200" />
        }
      >
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
