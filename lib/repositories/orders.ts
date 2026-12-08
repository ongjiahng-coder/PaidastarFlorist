import { createClient } from '@/lib/supabase/server'
import {
  getShopCoordinates,
  getShopDeliverySettings,
} from '@/lib/repositories/shop-settings'
import { calculateDeliveryFee } from '@/lib/utils/delivery'
import {
  calculateCartSubtotalSen,
  calculateLineTotalSen,
} from '@/lib/utils/pricing'
import { generateOrderCode } from '@/lib/utils/order-code'
import type { CheckoutInput } from '@/lib/validation/checkout'

interface FlowerRow {
  id: string
  name: string
  price_sen: number
  is_available: boolean
}

export interface CreatedOrderSummary {
  orderId: string
  orderCode: string
  fulfillmentType: 'delivery' | 'pickup'
  paymentMethod: 'duitnow_qr' | 'cod'
  subtotalSen: number
  deliveryFeeSen: number
  deliveryFeeStatus: 'confirmed' | 'pending_review'
  deliveryDistanceKm: number | null
  totalSen: number
  deliveryDate: string
  deliveryTimeSlot: string
}

/**
 * Creates a catalog order on the server:
 * - Re-queries `flowers` to verify availability and authoritative unit prices
 * - Recomputes delivery fee from server-only `SHOP_LAT`/`SHOP_LNG` and `shop_settings`
 * - Generates order UUID server-side so anonymous guest inserts do not require `SELECT` RLS
 */
export async function createCatalogOrder(
  input: CheckoutInput
): Promise<CreatedOrderSummary> {
  const supabase = await createClient()

  // Aggregate duplicate flower IDs cleanly
  const quantityByFlowerId = new Map<string, number>()
  for (const item of input.items) {
    quantityByFlowerId.set(
      item.flowerId,
      (quantityByFlowerId.get(item.flowerId) ?? 0) + item.quantity
    )
  }

  const flowerIds = Array.from(quantityByFlowerId.keys())

  const { data: flowerRows, error: flowersError } = await supabase
    .from('flowers')
    .select('id, name, price_sen, is_available')
    .in('id', flowerIds)

  if (flowersError) {
    throw new Error(`Failed to verify catalog items: ${flowersError.message}`)
  }

  const flowerById = new Map<string, FlowerRow>(
    ((flowerRows ?? []) as FlowerRow[]).map((row) => [row.id, row])
  )

  const orderItemsToInsert: Array<{
    order_id: string
    flower_id: string
    item_name_snapshot: string
    unit_price_sen: number
    quantity: number
    line_total_sen: number
  }> = []

  const pricedItems: Array<{ priceSen: number; quantity: number }> = []
  const orderId = crypto.randomUUID()

  for (const [flowerId, quantity] of quantityByFlowerId.entries()) {
    const flower = flowerById.get(flowerId)
    if (!flower) {
      throw new Error('One or more selected items are no longer in the catalog.')
    }
    if (!flower.is_available) {
      throw new Error(`"${flower.name}" is currently sold out.`)
    }

    const lineTotalSen = calculateLineTotalSen(flower.price_sen, quantity)
    pricedItems.push({ priceSen: flower.price_sen, quantity })

    orderItemsToInsert.push({
      order_id: orderId,
      flower_id: flower.id,
      item_name_snapshot: flower.name,
      unit_price_sen: flower.price_sen,
      quantity,
      line_total_sen: lineTotalSen,
    })
  }

  const subtotalSen = calculateCartSubtotalSen(pricedItems)

  const [{ shopLat, shopLng }, settings, authResult] = await Promise.all([
    Promise.resolve(getShopCoordinates()),
    getShopDeliverySettings(),
    supabase.auth.getUser(),
  ])

  const deliveryQuote = calculateDeliveryFee({
    fulfillmentType: input.fulfillmentType,
    shopLat,
    shopLng,
    deliveryLat:
      input.fulfillmentType === 'delivery' ? (input.deliveryLat ?? null) : null,
    deliveryLng:
      input.fulfillmentType === 'delivery' ? (input.deliveryLng ?? null) : null,
    settings,
  })

  const totalSen = subtotalSen + deliveryQuote.deliveryFeeSen
  const orderCode = generateOrderCode()
  const userId = authResult.data.user?.id ?? null

  const formattedAddress =
    input.fulfillmentType === 'pickup'
      ? null
      : [input.addressNote?.trim(), input.deliveryAddress?.trim()]
          .filter((part): part is string => Boolean(part && part.length > 0))
          .join(', ')

  const { error: orderInsertError } = await supabase.from('orders').insert({
    id: orderId,
    order_code: orderCode,
    user_id: userId,
    source: 'website',
    order_type: 'catalog',
    fulfillment_type: input.fulfillmentType,
    subtotal_sen: subtotalSen,
    delivery_distance_km: deliveryQuote.deliveryDistanceKm,
    delivery_fee_sen: deliveryQuote.deliveryFeeSen,
    delivery_fee_status: deliveryQuote.deliveryFeeStatus,
    is_delivery_fee_overridden: false,
    delivery_fee_note: null,
    total_sen: totalSen,
    delivery_date: input.deliveryDate,
    delivery_time_slot: input.deliveryTimeSlot,
    is_for_other: input.isForOther,
    customer_name: input.customerName.trim(),
    customer_phone: input.customerPhone.trim(),
    recipient_name: input.isForOther ? input.recipientName?.trim() || null : null,
    recipient_phone: input.isForOther
      ? input.recipientPhone?.trim() || null
      : null,
    delivery_address: formattedAddress,
    delivery_lat:
      input.fulfillmentType === 'delivery' ? (input.deliveryLat ?? null) : null,
    delivery_lng:
      input.fulfillmentType === 'delivery' ? (input.deliveryLng ?? null) : null,
    card_message: input.cardMessage?.trim() || null,
    additional_notes: input.additionalNotes?.trim() || null,
    payment_method: input.paymentMethod,
    payment_status: 'unpaid',
    order_status: 'pending',
  })

  if (orderInsertError) {
    throw new Error(`Failed to create order: ${orderInsertError.message}`)
  }

  const { error: itemsInsertError } = await supabase
    .from('order_items')
    .insert(orderItemsToInsert)

  if (itemsInsertError) {
    throw new Error(`Failed to save order items: ${itemsInsertError.message}`)
  }

  return {
    orderId,
    orderCode,
    fulfillmentType: input.fulfillmentType,
    paymentMethod: input.paymentMethod,
    subtotalSen,
    deliveryFeeSen: deliveryQuote.deliveryFeeSen,
    deliveryFeeStatus: deliveryQuote.deliveryFeeStatus,
    deliveryDistanceKm: deliveryQuote.deliveryDistanceKm,
    totalSen,
    deliveryDate: input.deliveryDate,
    deliveryTimeSlot: input.deliveryTimeSlot,
  }
}
