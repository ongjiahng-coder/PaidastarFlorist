import { describe, expect, it } from 'vitest'
import { checkoutSchema, getMalaysiaTomorrowDateString } from './checkout'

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
    deliveryDate: getMalaysiaTomorrowDateString(),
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

  it('rejects today and past dates with 1-day advance notice message', () => {
    const malaysiaNow = new Date(Date.now() + 8 * 60 * 60 * 1000)
    const todayMalaysia = malaysiaNow.toISOString().slice(0, 10)

    for (const badDate of [todayMalaysia, '2020-01-01']) {
      const result = checkoutSchema.safeParse({
        ...buildValidDeliveryInput(),
        deliveryDate: badDate,
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        const dateIssue = result.error.issues.find(
          (issue) => issue.path.join('.') === 'deliveryDate'
        )
        expect(dateIssue?.message).toBe(
          'Orders require at least 1 day advance notice. Please choose tomorrow or later, or WhatsApp us for urgent same-day requests.'
        )
      }
    }
  })

  it('accepts tomorrow and future dates in Malaysia time', () => {
    const tomorrow = getMalaysiaTomorrowDateString()
    const futureDate = getMalaysiaTomorrowDateString(
      new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
    )

    expect(
      checkoutSchema.safeParse({
        ...buildValidDeliveryInput(),
        deliveryDate: tomorrow,
      }).success
    ).toBe(true)

    expect(
      checkoutSchema.safeParse({
        ...buildValidDeliveryInput(),
        deliveryDate: futureDate,
      }).success
    ).toBe(true)
  })

  it('computes tomorrow in Asia/Kuala_Lumpur across UTC day boundaries', () => {
    // 2026-12-08 16:30 UTC is 2026-12-09 00:30 MYT -> tomorrow in MYT is 2026-12-10
    const utcAfterMytMidnight = new Date('2026-12-08T16:30:00Z')
    expect(getMalaysiaTomorrowDateString(utcAfterMytMidnight)).toBe(
      '2026-12-10'
    )
  })
})
