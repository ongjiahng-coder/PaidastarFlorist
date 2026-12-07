export interface DeliverySettings {
  baseDeliveryFeeSen: number
  includedKm: number
  perKmFeeSen: number
  maxAutoDeliveryKm: number
  roadDistanceMultiplier: number
}

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  baseDeliveryFeeSen: 500,
  includedKm: 3.0,
  perKmFeeSen: 150,
  maxAutoDeliveryKm: 30.0,
  roadDistanceMultiplier: 1.25,
}

export interface CalculateDeliveryFeeInput {
  fulfillmentType: 'delivery' | 'pickup'
  shopLat: number
  shopLng: number
  deliveryLat?: number | null
  deliveryLng?: number | null
  settings: DeliverySettings
}

export interface DeliveryFeeResult {
  deliveryFeeSen: number
  deliveryDistanceKm: number | null
  deliveryFeeStatus: 'confirmed' | 'pending_review'
  reason?: 'pickup' | 'missing_coordinates' | 'exceeds_max_distance'
}

const EARTH_RADIUS_KM = 6371

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/**
 * Computes straight-line distance in kilometers between two WGS84 coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_KM * c
}

/**
 * Calculates delivery distance (with road multiplier) and integer sen fee.
 * Returns 0 sen for self-pickup and flags `pending_review` when coordinates
 * are missing or estimated road distance exceeds `maxAutoDeliveryKm`.
 */
export function calculateDeliveryFee(
  input: CalculateDeliveryFeeInput
): DeliveryFeeResult {
  const {
    fulfillmentType,
    shopLat,
    shopLng,
    deliveryLat,
    deliveryLng,
    settings,
  } = input

  if (fulfillmentType === 'pickup') {
    return {
      deliveryFeeSen: 0,
      deliveryDistanceKm: 0,
      deliveryFeeStatus: 'confirmed',
      reason: 'pickup',
    }
  }

  if (
    deliveryLat == null ||
    deliveryLng == null ||
    !Number.isFinite(deliveryLat) ||
    !Number.isFinite(deliveryLng)
  ) {
    return {
      deliveryFeeSen: 0,
      deliveryDistanceKm: null,
      deliveryFeeStatus: 'pending_review',
      reason: 'missing_coordinates',
    }
  }

  const straightLineKm = haversineDistanceKm(
    shopLat,
    shopLng,
    deliveryLat,
    deliveryLng
  )
  const estimatedRoadKm =
    Math.round(straightLineKm * settings.roadDistanceMultiplier * 100) / 100

  if (estimatedRoadKm > settings.maxAutoDeliveryKm) {
    return {
      deliveryFeeSen: 0,
      deliveryDistanceKm: estimatedRoadKm,
      deliveryFeeStatus: 'pending_review',
      reason: 'exceeds_max_distance',
    }
  }

  const extraKm = Math.max(0, estimatedRoadKm - settings.includedKm)
  const extraFeeSen = Math.round(extraKm * settings.perKmFeeSen)

  return {
    deliveryFeeSen: settings.baseDeliveryFeeSen + extraFeeSen,
    deliveryDistanceKm: estimatedRoadKm,
    deliveryFeeStatus: 'confirmed',
  }
}
