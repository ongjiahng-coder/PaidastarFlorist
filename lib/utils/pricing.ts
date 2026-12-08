export interface PricedCartItem {
  priceSen: number
  quantity: number
}

/**
 * Formats an integer sen amount into Malaysian Ringgit display format (`RM XX.XX`).
 */
export function formatSenToRm(sen: number): string {
  if (!Number.isFinite(sen)) {
    return 'RM 0.00'
  }

  const rounded = Math.round(sen)
  const isNegative = rounded < 0
  const absSen = Math.abs(rounded)
  const ringgit = Math.floor(absSen / 100)
  const remainderSen = absSen % 100
  const formatted = `RM ${ringgit}.${remainderSen.toString().padStart(2, '0')}`

  return isNegative ? `-${formatted}` : formatted
}

/**
 * Calculates the integer sen line total for a single cart item.
 */
export function calculateLineTotalSen(
  unitPriceSen: number,
  quantity: number
): number {
  if (!Number.isFinite(unitPriceSen) || !Number.isFinite(quantity)) {
    return 0
  }
  const safePrice = Math.max(0, Math.round(unitPriceSen))
  const safeQuantity = Math.max(0, Math.floor(quantity))
  return safePrice * safeQuantity
}

/**
 * Calculates the total cart subtotal in integer sen across all items.
 */
export function calculateCartSubtotalSen(
  items: ReadonlyArray<PricedCartItem>
): number {
  return items.reduce(
    (sum, item) => sum + calculateLineTotalSen(item.priceSen, item.quantity),
    0
  )
}

/**
 * Calculates the total item count across all cart items.
 */
export function calculateCartItemCount(
  items: ReadonlyArray<Pick<PricedCartItem, 'quantity'>>
): number {
  return items.reduce((sum, item) => {
    if (!Number.isFinite(item.quantity)) return sum
    return sum + Math.max(0, Math.floor(item.quantity))
  }, 0)
}
