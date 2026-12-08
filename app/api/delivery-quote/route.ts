import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  getShopCoordinates,
  getShopDeliverySettings,
} from '@/lib/repositories/shop-settings'
import { calculateDeliveryFee } from '@/lib/utils/delivery'

const deliveryQuoteRequestSchema = z.object({
  fulfillmentType: z.enum(['delivery', 'pickup']).default('delivery'),
  lat: z.number().finite().min(-90).max(90).nullable().optional(),
  lng: z.number().finite().min(-180).max(180).nullable().optional(),
})

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    )
  }

  const parsed = deliveryQuoteRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid delivery quote parameters.' },
      { status: 400 }
    )
  }

  try {
    const [{ shopLat, shopLng }, settings] = await Promise.all([
      Promise.resolve(getShopCoordinates()),
      getShopDeliverySettings(),
    ])

    const result = calculateDeliveryFee({
      fulfillmentType: parsed.data.fulfillmentType,
      shopLat,
      shopLng,
      deliveryLat: parsed.data.lat ?? null,
      deliveryLng: parsed.data.lng ?? null,
      settings,
    })

    return NextResponse.json({
      distanceKm: result.deliveryDistanceKm,
      deliveryFeeSen: result.deliveryFeeSen,
      status: result.deliveryFeeStatus === 'confirmed' ? 'auto' : 'pending_review',
      reason: result.reason ?? null,
    })
  } catch {
    return NextResponse.json(
      { error: 'Failed to calculate delivery quote.' },
      { status: 500 }
    )
  }
}
