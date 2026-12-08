'use server'

import {
  createCatalogOrder,
  type CreatedOrderSummary,
} from '@/lib/repositories/orders'
import { checkoutSchema, type CheckoutInput } from '@/lib/validation/checkout'

export type SubmitOrderResult =
  | {
      success: true
      order: CreatedOrderSummary
    }
  | {
      success: false
      error: string
      fieldErrors?: Record<string, string[]>
    }

export async function submitOrderAction(
  rawInput: CheckoutInput
): Promise<SubmitOrderResult> {
  const parsed = checkoutSchema.safeParse(rawInput)

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'form'
      if (!fieldErrors[key]) {
        fieldErrors[key] = []
      }
      fieldErrors[key].push(issue.message)
    }

    const firstMessage =
      parsed.error.issues[0]?.message ?? 'Please check your checkout details.'

    return {
      success: false,
      error: firstMessage,
      fieldErrors,
    }
  }

  try {
    const order = await createCatalogOrder(parsed.data)
    return { success: true, order }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to submit your order. Please try again.'
    return {
      success: false,
      error: message,
    }
  }
}
