import { createClient } from '@/lib/supabase/server'
import {
  DEFAULT_DELIVERY_SETTINGS,
  type DeliverySettings,
} from '@/lib/utils/delivery'

interface ShopSettingsRow {
  base_delivery_fee_sen: number
  included_km: number
  per_km_fee_sen: number
  max_auto_delivery_km: number
  road_distance_multiplier: number
}

/**
 * Fetches the single-row `shop_settings` (id = 1) from Supabase,
 * falling back to `DEFAULT_DELIVERY_SETTINGS` if unavailable.
 */
export async function getShopDeliverySettings(): Promise<DeliverySettings> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('shop_settings')
    .select(
      'base_delivery_fee_sen, included_km, per_km_fee_sen, max_auto_delivery_km, road_distance_multiplier'
    )
    .eq('id', 1)
    .maybeSingle()

  if (error || !data) {
    return DEFAULT_DELIVERY_SETTINGS
  }

  const row = data as ShopSettingsRow
  return {
    baseDeliveryFeeSen: row.base_delivery_fee_sen,
    includedKm: row.included_km,
    perKmFeeSen: row.per_km_fee_sen,
    maxAutoDeliveryKm: row.max_auto_delivery_km,
    roadDistanceMultiplier: row.road_distance_multiplier,
  }
}

/**
 * Reads server-only shop coordinates from environment variables.
 * Never call this from a Client Component.
 */
export function getShopCoordinates(): { shopLat: number; shopLng: number } {
  const lat = Number(process.env.SHOP_LAT)
  const lng = Number(process.env.SHOP_LNG)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('SHOP_LAT and SHOP_LNG must be configured on the server.')
  }

  return { shopLat: lat, shopLng: lng }
}
