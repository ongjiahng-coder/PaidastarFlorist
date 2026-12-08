import { describe, expect, it } from 'vitest'
import { checkoutSchema } from './checkout'

const VALID_FLOWER_ID = '550e8400-e29b-41d4-a716-446655440000'

function buildValidDeliveryInput() {
  return {
    fulfillmentType: 'delivery' as const,
    customerName: 'Aina Sofea',
    customerPhone: '012-345 6789',
    isForOther: false,
    recipientName: null,
    recipientPhone: null,
    deliveryAddress: '12 Jalan Macalister, 10400 George Town, Pulau Pinang',
    addressNote: 'Level 3, Unit 3A',
    deliveryLat: 5.4164,
    deliveryLng: 100.3288,
    deliveryDate: '2026-12-15',
    deliveryTimeSlot: '10:00 AM - 1:00 PM',
    cardMessage: 'Happy Graduation!',
    additionalNotes: 'Call upon arrival',
    paymentMethod: 'duitnow_qr' as const,
    items: [{ flowerId: VALID_FLOWER_ID, quantity: 2 }],
  }
}

describe('checkoutSchema', () => {
  it('accepts a valid delivery checkout for self', () => {
    const result = checkoutSchema.safeParse(buildValidDeliveryInput())
    expect(result.success).toBe(true)
  })

  it('accepts a valid self-pickup checkout without delivery address', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      fulfillmentType: 'pickup',
      deliveryAddress: null,
      deliveryLat: null,
      deliveryLng: null,
      paymentMethod: 'cod',
    })
    expect(result.success).toBe(true)
  })

  it('requires recipientName and recipientPhone when isForOther is true', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      isForOther: true,
      recipientName: '',
      recipientPhone: '',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'))
      expect(paths).toContain('recipientName')
      expect(paths).toContain('recipientPhone')
    }
  })

  it('accepts isForOther when valid recipientName and recipientPhone are provided', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      isForOther: true,
      recipientName: 'Nurul Huda',
      recipientPhone: '+60198765432',
    })

    expect(result.success).toBe(true)
  })

  it('requires deliveryAddress when fulfillmentType is delivery', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      fulfillmentType: 'delivery',
      deliveryAddress: '',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'))
      expect(paths).toContain('deliveryAddress')
    }
  })

  it('rejects empty cart items', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      items: [],
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid flowerId or non-positive quantity', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      items: [{ flowerId: 'not-a-uuid', quantity: 0 }],
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid phone number', () => {
    const result = checkoutSchema.safeParse({
      ...buildValidDeliveryInput(),
      customerPhone: '123',
    })
    expect(result.success).toBe(false)
  })
})
