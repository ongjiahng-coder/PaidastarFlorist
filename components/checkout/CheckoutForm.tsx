'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart } from '@/components/cart/CartProvider'
import { submitOrderAction } from '@/app/checkout/actions'
import type { GeocodeSuggestion } from '@/lib/utils/geocode'
import { calculateLineTotalSen, formatSenToRm } from '@/lib/utils/pricing'
import { DELIVERY_TIME_SLOTS } from '@/lib/validation/checkout'

const DeliveryMap = dynamic(
  () => import('./DeliveryMap').then((mod) => mod.DeliveryMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-2xl border border-stone-200 bg-stone-100 text-sm text-stone-500">
        Loading interactive map...
      </div>
    ),
  }
)

interface DeliveryQuoteState {
  distanceKm: number | null
  deliveryFeeSen: number
  status: 'auto' | 'pending_review'
  reason: string | null
}

function getTomorrowDateInputValue(): string {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const year = tomorrow.getFullYear()
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
  const day = String(tomorrow.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function CheckoutForm() {
  const router = useRouter()
  const { items, subtotalSen, clearCart } = useCart()
  const [isSubmitting, startSubmitTransition] = useTransition()

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>(
    'delivery'
  )
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')

  const [isForOther, setIsForOther] = useState(false)
  const [recipientName, setRecipientName] = useState('')
  const [recipientPhone, setRecipientPhone] = useState('')

  const [addressQuery, setAddressQuery] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [addressNote, setAddressNote] = useState('')
  const [deliveryLat, setDeliveryLat] = useState<number | null>(null)
  const [deliveryLng, setDeliveryLng] = useState<number | null>(null)

  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([])
  const [isSearchingAddress, setIsSearchingAddress] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLocating, setIsLocating] = useState(false)

  const [quote, setQuote] = useState<DeliveryQuoteState>({
    distanceKm: null,
    deliveryFeeSen: 0,
    status: 'pending_review',
    reason: 'missing_coordinates',
  })
  const [isQuoting, setIsQuoting] = useState(false)

  const [minDate, setMinDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')

  useEffect(() => {
    const tomorrow = getTomorrowDateInputValue()
    setMinDate(tomorrow)
    setDeliveryDate((prev) => prev || tomorrow)
  }, [])
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState<string>(
    DELIVERY_TIME_SLOTS[0]
  )
  const [cardMessage, setCardMessage] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'duitnow_qr' | 'cod'>(
    'duitnow_qr'
  )

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const skipNextAutocompleteRef = useRef(false)

  const fetchDeliveryQuote = useCallback(
    async (
      nextFulfillment: 'delivery' | 'pickup',
      lat: number | null,
      lng: number | null
    ) => {
      if (nextFulfillment === 'pickup') {
        setQuote({
          distanceKm: 0,
          deliveryFeeSen: 0,
          status: 'auto',
          reason: 'pickup',
        })
        return
      }

      if (lat === null || lng === null) {
        setQuote({
          distanceKm: null,
          deliveryFeeSen: 0,
          status: 'pending_review',
          reason: 'missing_coordinates',
        })
        return
      }

      setIsQuoting(true)
      try {
        const res = await fetch('/api/delivery-quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fulfillmentType: nextFulfillment,
            lat,
            lng,
          }),
        })

        if (res.ok) {
          const data = (await res.json()) as DeliveryQuoteState
          setQuote(data)
        }
      } catch {
        // Keep previous quote state on transient network error
      } finally {
        setIsQuoting(false)
      }
    },
    []
  )

  // Update delivery quote when fulfillment type changes
  useEffect(() => {
    void fetchDeliveryQuote(fulfillmentType, deliveryLat, deliveryLng)
  }, [fulfillmentType, deliveryLat, deliveryLng, fetchDeliveryQuote])

  // Debounced (~350ms) Geoapify autocomplete search
  useEffect(() => {
    if (fulfillmentType !== 'delivery') return

    if (skipNextAutocompleteRef.current) {
      skipNextAutocompleteRef.current = false
      return
    }

    const trimmed = addressQuery.trim()
    if (trimmed.length < 3) {
      setSuggestions([])
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearchingAddress(true)
      try {
        const res = await fetch(
          `/api/geocode/autocomplete?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        )
        if (!res.ok) {
          setSuggestions([])
          return
        }
        const data = (await res.json()) as {
          suggestions?: GeocodeSuggestion[]
        }
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : [])
        setShowSuggestions(true)
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([])
        }
      } finally {
        setIsSearchingAddress(false)
      }
    }, 350)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [addressQuery, fulfillmentType])

  const handleSelectSuggestion = (suggestion: GeocodeSuggestion) => {
    skipNextAutocompleteRef.current = true
    setAddressQuery(suggestion.formatted)
    setDeliveryAddress(suggestion.formatted)
    setDeliveryLat(suggestion.lat)
    setDeliveryLng(suggestion.lng)
    setSuggestions([])
    setShowSuggestions(false)
  }

  const handleMapLocationChange = useCallback(
    async ({ lat, lng }: { lat: number; lng: number }) => {
      setDeliveryLat(lat)
      setDeliveryLng(lng)

      try {
        const res = await fetch(
          `/api/geocode/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
        )
        if (res.ok) {
          const data = (await res.json()) as {
            address?: GeocodeSuggestion | null
          }
          if (data.address?.formatted) {
            skipNextAutocompleteRef.current = true
            setAddressQuery(data.address.formatted)
            setDeliveryAddress(data.address.formatted)
          }
        }
      } catch {
        // Coordinates are still updated even if reverse geocoding fails
      }
    },
    []
  )

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setSubmitError('Geolocation is not supported by your browser.')
      return
    }

    setIsLocating(true)
    setSubmitError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        setIsLocating(false)
        void handleMapLocationChange({ lat, lng })
      },
      () => {
        setIsLocating(false)
        setSubmitError(
          'Unable to access your location. Please type your address or click the map.'
        )
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const effectiveDeliveryFeeSen =
    fulfillmentType === 'pickup' ? 0 : quote.deliveryFeeSen
  const estimatedTotalSen = subtotalSen + effectiveDeliveryFeeSen

  const shopAddress = process.env.NEXT_PUBLIC_SHOP_ADDRESS?.trim() ?? ''
  const shopMapsUrl = process.env.NEXT_PUBLIC_SHOP_MAPS_URL?.trim() ?? ''

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    setFieldErrors({})

    const effectiveAddress =
      fulfillmentType === 'delivery'
        ? (deliveryAddress || addressQuery).trim()
        : null

    startSubmitTransition(async () => {
      const result = await submitOrderAction({
        fulfillmentType,
        customerName,
        customerPhone,
        isForOther,
        recipientName: isForOther ? recipientName : null,
        recipientPhone: isForOther ? recipientPhone : null,
        deliveryAddress: effectiveAddress,
        addressNote: fulfillmentType === 'delivery' ? addressNote : null,
        deliveryLat: fulfillmentType === 'delivery' ? deliveryLat : null,
        deliveryLng: fulfillmentType === 'delivery' ? deliveryLng : null,
        deliveryDate,
        deliveryTimeSlot,
        cardMessage,
        additionalNotes,
        paymentMethod,
        items: items.map((item) => ({
          flowerId: item.flowerId,
          quantity: item.quantity,
        })),
      })

      if (!result.success) {
        setSubmitError(result.error)
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
        return
      }

      clearCart()

      const params = new URLSearchParams({
        code: result.order.orderCode,
        total: String(result.order.totalSen),
        subtotal: String(result.order.subtotalSen),
        fee: String(result.order.deliveryFeeSen),
        feeStatus: result.order.deliveryFeeStatus,
        fulfillment: result.order.fulfillmentType,
        payment: result.order.paymentMethod,
        date: result.order.deliveryDate,
        slot: result.order.deliveryTimeSlot,
      })

      router.push(`/checkout/success?${params.toString()}`)
    })
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white px-6 py-14 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-3xl text-rose-700">
          ✿
        </div>
        <h1 className="text-2xl font-bold text-stone-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Add a bouquet or gift add-on before heading to checkout.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-rose-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-rose-800"
        >
          Browse Catalog
        </Link>
      </div>
    )
  }

  const getFieldError = (name: string): string | undefined =>
    fieldErrors[name]?.[0]

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-8 lg:grid-cols-12 lg:items-start"
    >
      {/* Left Column: Checkout Form */}
      <div className="space-y-6 lg:col-span-7">
        {/* 1. Fulfillment Toggle */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-stone-900">
            1. Fulfillment Method
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFulfillmentType('delivery')}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                fulfillmentType === 'delivery'
                  ? 'border-rose-700 bg-rose-50/70 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span className="block text-sm font-semibold text-stone-900">
                Delivery
              </span>
              <span className="mt-0.5 block text-xs text-stone-500">
                Distance-based fee
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType('pickup')}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                fulfillmentType === 'pickup'
                  ? 'border-rose-700 bg-rose-50/70 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span className="block text-sm font-semibold text-stone-900">
                Self-Pickup
              </span>
              <span className="mt-0.5 block text-xs text-emerald-700 font-medium">
                RM 0.00 (Free)
              </span>
            </button>
          </div>

          {fulfillmentType === 'pickup' && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-stone-700">
              <p className="font-semibold text-emerald-900">Pickup Location</p>
              <p className="mt-1 leading-relaxed text-stone-700">
                {shopAddress ||
                  'Our florist will share the exact pickup address and collection instructions via WhatsApp once your order request is approved.'}
              </p>
              {shopMapsUrl && (
                <a
                  href={shopMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-rose-700 underline underline-offset-2 hover:text-rose-800"
                >
                  View on Google Maps &rarr;
                </a>
              )}
            </div>
          )}
        </section>

        {/* 2. Delivery Address & Map (Delivery only) */}
        {fulfillmentType === 'delivery' && (
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-stone-900">
                2. Delivery Address &amp; Map Pin
              </h2>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={isLocating}
                className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50"
              >
                {isLocating ? 'Locating...' : 'Use My Location'}
              </button>
            </div>

            <div className="relative mt-4">
              <label
                htmlFor="delivery-address-input"
                className="block text-xs font-medium text-stone-700"
              >
                Search Street / Building / Area (Malaysia)
              </label>
              <input
                id="delivery-address-input"
                type="text"
                value={addressQuery}
                onChange={(e) => {
                  setAddressQuery(e.target.value)
                  setDeliveryAddress(e.target.value)
                  setShowSuggestions(true)
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true)
                }}
                placeholder="Start typing an address in Malaysia..."
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              />
              {isSearchingAddress && (
                <p className="mt-1 text-xs text-stone-400">
                  Searching addresses...
                </p>
              )}
              {getFieldError('deliveryAddress') && (
                <p className="mt-1 text-xs font-medium text-rose-700">
                  {getFieldError('deliveryAddress')}
                </p>
              )}

              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-2xl border border-stone-200 bg-white py-1 shadow-lg">
                  {suggestions.map((suggestion, index) => (
                    <li key={`${suggestion.lat}-${suggestion.lng}-${index}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="w-full px-4 py-2.5 text-left text-sm text-stone-800 transition hover:bg-rose-50"
                      >
                        <span className="block font-medium">
                          {suggestion.formatted}
                        </span>
                        {(suggestion.city || suggestion.state) && (
                          <span className="block text-xs text-stone-500">
                            {[
                              suggestion.postcode,
                              suggestion.city,
                              suggestion.state,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="address-note-input"
                className="block text-xs font-medium text-stone-700"
              >
                Unit / Floor / Landmark Note (Optional)
              </label>
              <input
                id="address-note-input"
                type="text"
                value={addressNote}
                onChange={(e) => setAddressNote(e.target.value)}
                placeholder="e.g., Block B, Level 5, Unit 08 or near main lobby"
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              />
            </div>

            <div className="mt-4">
              <DeliveryMap
                lat={deliveryLat}
                lng={deliveryLng}
                onLocationChange={handleMapLocationChange}
              />
            </div>

            {/* Live Delivery Quote Banner */}
            <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs">
              {isQuoting ? (
                <p className="text-stone-600">
                  Calculating estimated delivery fee...
                </p>
              ) : quote.status === 'auto' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-stone-700">
                      Estimated road distance:{' '}
                      <strong className="text-stone-900">
                        {quote.distanceKm ?? 0} km
                      </strong>
                    </span>
                    <span className="font-semibold text-rose-800">
                      Est. {formatSenToRm(quote.deliveryFeeSen)}
                    </span>
                  </div>
                  <p className="text-stone-500">
                    Final delivery fee and stock availability will be confirmed
                    by our shop before payment.
                  </p>
                </div>
              ) : (
                <div className="text-amber-900">
                  <p className="font-semibold">Pending Manual Quote</p>
                  <p className="mt-0.5 text-amber-800">
                    {quote.reason === 'exceeds_max_distance'
                      ? `This pin is ${quote.distanceKm ?? ''} km away, which is outside our automatic delivery zone. Submit your order request and our florist will confirm the delivery fee before payment.`
                      : 'Select an address suggestion or drop a pin on the map for an estimated delivery fee, or submit as-is for a manual quote.'}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. Contact & Recipient Toggle */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-stone-900">
            {fulfillmentType === 'delivery' ? '3.' : '2.'} Contact &amp;
            Recipient
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsForOther(false)}
              className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                !isForOther
                  ? 'border-rose-700 bg-rose-50/70 text-rose-900 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
            >
              For Myself
            </button>
            <button
              type="button"
              onClick={() => setIsForOther(true)}
              className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                isForOther
                  ? 'border-rose-700 bg-rose-50/70 text-rose-900 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
            >
              Send to Someone Else
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-xs font-medium text-stone-700"
              >
                Your Name *
              </label>
              <input
                id="customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Aina Sofea"
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              />
              {getFieldError('customerName') && (
                <p className="mt-1 text-xs font-medium text-rose-700">
                  {getFieldError('customerName')}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="customer-phone"
                className="block text-xs font-medium text-stone-700"
              >
                Your Phone / WhatsApp *
              </label>
              <input
                id="customer-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g., 012-345 6789"
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              />
              {getFieldError('customerPhone') && (
                <p className="mt-1 text-xs font-medium text-rose-700">
                  {getFieldError('customerPhone')}
                </p>
              )}
            </div>
          </div>

          {isForOther && (
            <div className="mt-4 grid gap-4 rounded-2xl border border-rose-100 bg-rose-50/40 p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recipient-name"
                  className="block text-xs font-medium text-stone-700"
                >
                  Recipient Name *
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient full name"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
                {getFieldError('recipientName') && (
                  <p className="mt-1 text-xs font-medium text-rose-700">
                    {getFieldError('recipientName')}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="recipient-phone"
                  className="block text-xs font-medium text-stone-700"
                >
                  Recipient Phone *
                </label>
                <input
                  id="recipient-phone"
                  type="tel"
                  required
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="e.g., 019-876 5432"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
                {getFieldError('recipientPhone') && (
                  <p className="mt-1 text-xs font-medium text-rose-700">
                    {getFieldError('recipientPhone')}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 4. Schedule & Card Details */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-stone-900">
            {fulfillmentType === 'delivery' ? '4.' : '3.'} Schedule &amp; Gift
            Details
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="delivery-date"
                className="block text-xs font-medium text-stone-700"
              >
                {fulfillmentType === 'delivery'
                  ? 'Delivery Date *'
                  : 'Pickup Date *'}
              </label>
              <input
                id="delivery-date"
                type="date"
                required
                min={minDate}
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              />
              <p className="mt-1 text-xs text-stone-500">
                Online orders require at least 1 day notice. Need urgent
                same-day flowers? Message us on WhatsApp.
              </p>
              {getFieldError('deliveryDate') && (
                <p className="mt-1 text-xs font-medium text-rose-700">
                  {getFieldError('deliveryDate')}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="delivery-slot"
                className="block text-xs font-medium text-stone-700"
              >
                Preferred Time Slot *
              </label>
              <select
                id="delivery-slot"
                value={deliveryTimeSlot}
                onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
              >
                {DELIVERY_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="card-message"
              className="block text-xs font-medium text-stone-700"
            >
              Greeting Card Message (Optional)
            </label>
            <textarea
              id="card-message"
              rows={2}
              value={cardMessage}
              onChange={(e) => setCardMessage(e.target.value)}
              placeholder="Write a heartfelt note to include on the card..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
            />
            <p className="mt-1 text-xs text-stone-500">
              Optional — we&apos;ll write or print this message on the wish card
              attached to your bouquet.
            </p>
          </div>

          <div className="mt-4">
            <label
              htmlFor="additional-notes"
              className="block text-xs font-medium text-stone-700"
            >
              Special Instructions (Optional)
            </label>
            <textarea
              id="additional-notes"
              rows={2}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="e.g., Please call before arriving, leave with guardhouse..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
            />
          </div>
        </section>

        {/* 5. Payment Method */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-stone-900">
            {fulfillmentType === 'delivery' ? '5.' : '4.'} Payment Method
          </h2>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('duitnow_qr')}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                paymentMethod === 'duitnow_qr'
                  ? 'border-rose-700 bg-rose-50/70 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span className="block text-sm font-semibold text-stone-900">
                DuitNow QR
              </span>
              <span className="mt-0.5 block text-xs text-stone-500">
                Pay via DuitNow QR after shop approval
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('cod')}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                paymentMethod === 'cod'
                  ? 'border-rose-700 bg-rose-50/70 ring-1 ring-rose-700'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span className="block text-sm font-semibold text-stone-900">
                {fulfillmentType === 'delivery'
                  ? 'Cash on Delivery (COD)'
                  : 'Cash on Pickup'}
              </span>
              <span className="mt-0.5 block text-xs text-stone-500">
                Pay upon receiving your flowers
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Right Column: Order Summary */}
      <aside className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-stone-900">Order Summary</h2>

          <ul className="mt-4 divide-y divide-stone-100">
            {items.map((item) => (
              <li
                key={item.flowerId}
                className="flex items-start justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-stone-900">{item.name}</p>
                  <p className="text-xs text-stone-500">
                    Qty {item.quantity} &times; {formatSenToRm(item.priceSen)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-stone-900">
                  {formatSenToRm(
                    calculateLineTotalSen(item.priceSen, item.quantity)
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex items-center justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-medium text-stone-900">
                {formatSenToRm(subtotalSen)}
              </span>
            </div>

            <div className="flex items-center justify-between text-stone-600">
              <span>
                {fulfillmentType === 'pickup'
                  ? 'Self-Pickup'
                  : 'Estimated Delivery Fee'}
              </span>
              {fulfillmentType === 'pickup' ? (
                <span className="font-medium text-emerald-700">RM 0.00</span>
              ) : quote.status === 'auto' ? (
                <span className="font-medium text-stone-900">
                  {formatSenToRm(quote.deliveryFeeSen)}
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Pending Manual Quote
                </span>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-base font-bold text-stone-900">
              <span>Estimated Total</span>
              <span className="text-rose-800">
                {formatSenToRm(estimatedTotalSen)}
              </span>
            </div>

            <p className="pt-1 text-xs leading-relaxed text-stone-500">
              Final delivery fee and stock availability will be confirmed by the
              shop before payment.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-5 flex w-full items-center justify-center rounded-full bg-rose-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? 'Submitting Order Request...'
              : 'Submit Order Request'}
          </button>

          <p className="mt-3 text-center text-xs text-stone-500">
            No payment required now — pay only after we review and approve your
            order.
          </p>
        </div>
      </aside>
    </form>
  )
}
