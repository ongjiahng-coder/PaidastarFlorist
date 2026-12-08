import { z } from 'zod'

export const DELIVERY_TIME_SLOTS = [
  '10:00 AM - 1:00 PM',
  '2:00 PM - 5:00 PM',
  '5:00 PM - 8:00 PM',
] as const

const MALAYSIA_UTC_OFFSET_MS = 8 * 60 * 60 * 1000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

/**
 * Returns tomorrow's date string (`YYYY-MM-DD`) in Malaysia time (`Asia/Kuala_Lumpur`, UTC+8)
 * so server-side date validation remains accurate regardless of server timezone.
 */
export function getMalaysiaTomorrowDateString(now: Date = new Date()): string {
  const malaysiaTomorrow = new Date(
    now.getTime() + MALAYSIA_UTC_OFFSET_MS + ONE_DAY_MS
  )
  const year = malaysiaTomorrow.getUTCFullYear()
  const month = String(malaysiaTomorrow.getUTCMonth() + 1).padStart(2, '0')
  const day = String(malaysiaTomorrow.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const PHONE_REGEX = /^[+\d\s()-]{8,20}$/

function isValidPhone(value: string): boolean {
  const trimmed = value.trim()
  if (!PHONE_REGEX.test(trimmed)) return false
  const digits = trimmed.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15
}

export const checkoutItemSchema = z.object({
  flowerId: z.string().uuid('Invalid item identifier.'),
  quantity: z
    .number()
    .int('Quantity must be a whole number.')
    .min(1, 'Quantity must be at least 1.')
    .max(99, 'Quantity cannot exceed 99 per item.'),
})

export const checkoutSchema = z
  .object({
    fulfillmentType: z.enum(['delivery', 'pickup']),
    customerName: z
      .string()
      .trim()
      .min(1, 'Please enter your full name.')
      .max(120, 'Name is too long.'),
    customerPhone: z
      .string()
      .trim()
      .refine(isValidPhone, 'Please enter a valid Malaysian phone number.'),
    isForOther: z.boolean(),
    recipientName: z.string().trim().max(120).optional().nullable(),
    recipientPhone: z.string().trim().max(30).optional().nullable(),
    deliveryAddress: z.string().trim().max(500).optional().nullable(),
    addressNote: z.string().trim().max(200).optional().nullable(),
    deliveryLat: z.number().finite().min(-90).max(90).nullable().optional(),
    deliveryLng: z.number().finite().min(-180).max(180).nullable().optional(),
    deliveryDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a valid delivery date.'),
    deliveryTimeSlot: z
      .string()
      .trim()
      .min(1, 'Please select a preferred time slot.'),
    cardMessage: z.string().trim().max(500).optional().nullable(),
    additionalNotes: z.string().trim().max(500).optional().nullable(),
    paymentMethod: z.enum(['duitnow_qr', 'cod']),
    items: z
      .array(checkoutItemSchema)
      .min(1, 'Your cart is empty. Please add at least one item.'),
  })
  .superRefine((data, ctx) => {
    if (data.isForOther) {
      if (!data.recipientName || data.recipientName.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recipientName'],
          message: 'Please enter the recipient name.',
        })
      }

      if (!data.recipientPhone || !isValidPhone(data.recipientPhone)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recipientPhone'],
          message: 'Please enter a valid recipient phone number.',
        })
      }
    }

    if (data.fulfillmentType === 'delivery') {
      if (!data.deliveryAddress || data.deliveryAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deliveryAddress'],
          message: 'Please enter or select a delivery address.',
        })
      }
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(data.deliveryDate)) {
      const earliestDate = getMalaysiaTomorrowDateString()
      if (data.deliveryDate < earliestDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deliveryDate'],
          message:
            'Orders require at least 1 day advance notice. Please choose tomorrow or later, or WhatsApp us for urgent same-day requests.',
        })
      }
    }
  })

export type CheckoutCartItemInput = z.infer<typeof checkoutItemSchema>
export type CheckoutInput = z.infer<typeof checkoutSchema>
