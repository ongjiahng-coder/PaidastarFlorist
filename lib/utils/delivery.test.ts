import { describe, expect, it } from 'vitest'
import {
  calculateDeliveryFee,
  DEFAULT_DELIVERY_SETTINGS,
  haversineDistanceKm,
} from './delivery'

// Kuala Lumpur City Centre (KLCC) as shop origin for tests
const SHOP_LAT = 3.1579
const SHOP_LNG = 101.7116

describe('haversineDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceKm(SHOP_LAT, SHOP_LNG, SHOP_LAT, SHOP_LNG)).toBe(0)
  })

  it('computes approximate distance between KLCC and Bukit Bintang (~1.4 km)', () => {
    const distance = haversineDistanceKm(SHOP_LAT, SHOP_LNG, 3.1466, 101.7101)
    expect(distance).toBeGreaterThan(1.0)
    expect(distance).toBeLessThan(1.8)
  })
})

describe('calculateDeliveryFee', () => {
  it('returns 0 sen and confirmed for self-pickup even without coordinates', () => {
    const result = calculateDeliveryFee({
      fulfillmentType: 'pickup',
      shopLat: SHOP_LAT,
      shopLng: SHOP_LNG,
      deliveryLat: null,
      deliveryLng: null,
      settings: DEFAULT_DELIVERY_SETTINGS,
    })

    expect(result).toEqual({
      deliveryFeeSen: 0,
      deliveryDistanceKm: 0,
      deliveryFeeStatus: 'confirmed',
      reason: 'pickup',
    })
  })

  it('flags pending_review when delivery coordinates are missing', () => {
    const result = calculateDeliveryFee({
      fulfillmentType: 'delivery',
      shopLat: SHOP_LAT,
      shopLng: SHOP_LNG,
      deliveryLat: null,
      deliveryLng: undefined,
      settings: DEFAULT_DELIVERY_SETTINGS,
    })

    expect(result).toEqual({
      deliveryFeeSen: 0,
      deliveryDistanceKm: null,
      deliveryFeeStatus: 'pending_review',
      reason: 'missing_coordinates',
    })
  })

  it('charges only base_delivery_fee_sen when within included_km', () => {
    // ~1.27 km straight line * 1.25 = ~1.59 km (within 3.0 included_km)
    const result = calculateDeliveryFee({
      fulfillmentType: 'delivery',
      shopLat: SHOP_LAT,
      shopLng: SHOP_LNG,
      deliveryLat: 3.1466,
      deliveryLng: 101.7101,
      settings: DEFAULT_DELIVERY_SETTINGS,
    })

    expect(result.deliveryFeeStatus).toBe('confirmed')
    expect(result.deliveryFeeSen).toBe(500)
    expect(result.deliveryDistanceKm).toBeLessThanOrEqual(3.0)
  })

  it('charges base fee plus per_km_fee_sen beyond included_km', () => {
    // Mid Valley Megamall (~6.3 km straight line * 1.25 = ~7.9 km)
    const result = calculateDeliveryFee({
      fulfillmentType: 'delivery',
      shopLat: SHOP_LAT,
      shopLng: SHOP_LNG,
      deliveryLat: 3.1177,
      deliveryLng: 101.6774,
      settings: DEFAULT_DELIVERY_SETTINGS,
    })

    expect(result.deliveryFeeStatus).toBe('confirmed')
    expect(result.deliveryDistanceKm).toBeGreaterThan(3.0)
    expect(result.deliveryFeeSen).toBeGreaterThan(500)
    // Verify integer sen precision
    expect(Number.isInteger(result.deliveryFeeSen)).toBe(true)
  })

  it('flags pending_review when estimated road distance exceeds max_auto_delivery_km', () => {
    // Putrajaya / Seremban (~50+ km away)
    const result = calculateDeliveryFee({
      fulfillmentType: 'delivery',
      shopLat: SHOP_LAT,
      shopLng: SHOP_LNG,
      deliveryLat: 2.7258,
      deliveryLng: 101.9424,
      settings: DEFAULT_DELIVERY_SETTINGS,
    })

    expect(result.deliveryFeeStatus).toBe('pending_review')
    expect(result.deliveryFeeSen).toBe(0)
    expect(result.deliveryDistanceKm).toBeGreaterThan(30.0)
    expect(result.reason).toBe('exceeds_max_distance')
  })
})
