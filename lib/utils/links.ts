/**
 * Normalizes a Malaysian phone number to international digits without '+'
 * (e.g., '012-345 6789' -> '60123456789', '+60123456789' -> '60123456789').
 */
export function normalizeMalaysianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''

  if (digits.startsWith('60')) {
    return digits
  }
  if (digits.startsWith('0')) {
    return `60${digits.slice(1)}`
  }
  return `60${digits}`
}

/**
 * Formats a phone number into a `tel:` URI for 1-tap calling.
 */
export function buildTelHref(phone: string): string {
  const normalized = normalizeMalaysianPhone(phone)
  return normalized ? `tel:+${normalized}` : ''
}

export interface NavigationLocation {
  lat?: number | null
  lng?: number | null
  address?: string | null
}

function hasValidCoordinates(
  lat?: number | null,
  lng?: number | null
): lat is number {
  return (
    lat != null &&
    lng != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  )
}

/**
 * Builds a Google Maps deep link using coordinates first, falling back to encoded text address.
 */
export function buildGoogleMapsUrl(location: NavigationLocation): string | null {
  if (
    hasValidCoordinates(location.lat, location.lng) &&
    location.lng != null
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`
  }

  const trimmed = location.address?.trim()
  if (trimmed) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`
  }

  return null
}

/**
 * Builds a Waze deep link using coordinates first, falling back to encoded text address.
 */
export function buildWazeUrl(location: NavigationLocation): string | null {
  if (
    hasValidCoordinates(location.lat, location.lng) &&
    location.lng != null
  ) {
    return `https://waze.com/ul?ll=${location.lat},${location.lng}&navigate=yes`
  }

  const trimmed = location.address?.trim()
  if (trimmed) {
    return `https://waze.com/ul?q=${encodeURIComponent(trimmed)}&navigate=yes`
  }

  return null
}

export interface WhatsAppNotificationInput {
  status: 'on_the_way' | 'arrived'
  orderCode: string
  customerPhone: string
  recipientPhone?: string | null
  customerName?: string
  recipientName?: string | null
  trackUrl?: string
}

/**
 * Resolves the delivery contact phone, preferring recipientPhone over customerPhone.
 */
export function resolveNotificationPhone(
  customerPhone: string,
  recipientPhone?: string | null
): string {
  const trimmedRecipient = recipientPhone?.trim()
  return trimmedRecipient ? trimmedRecipient : customerPhone
}

/**
 * Builds a WhatsApp `wa.me` deep link for "On the Way" or "Arrived" notifications,
 * targeting `recipient_phone ?? customer_phone`.
 */
export function buildWhatsAppNotificationUrl(
  input: WhatsAppNotificationInput
): string {
  const targetPhone = resolveNotificationPhone(
    input.customerPhone,
    input.recipientPhone
  )
  const normalizedPhone = normalizeMalaysianPhone(targetPhone)

  const targetName =
    input.recipientName?.trim() || input.customerName?.trim() || 'there'

  const trackSuffix = input.trackUrl ? ` Track live: ${input.trackUrl}` : ''

  const message =
    input.status === 'on_the_way'
      ? `Hi ${targetName}, your PaidaStarFlorist order (${input.orderCode}) is on the way!${trackSuffix}`
      : `Hi ${targetName}, your PaidaStarFlorist order (${input.orderCode}) has arrived!${trackSuffix}`

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`
}
