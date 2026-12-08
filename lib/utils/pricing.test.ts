import { describe, expect, it } from 'vitest'
import {
  calculateCartItemCount,
  calculateCartSubtotalSen,
  calculateLineTotalSen,
  formatSenToRm,
} from './pricing'

describe('formatSenToRm', () => {
  it('formats zero sen as RM 0.00', () => {
    expect(formatSenToRm(0)).toBe('RM 0.00')
  })

  it('pads single-digit sen with a leading zero', () => {
    expect(formatSenToRm(505)).toBe('RM 5.05')
    expect(formatSenToRm(50)).toBe('RM 0.50')
  })

  it('formats standard Malaysian ringgit amounts', () => {
    expect(formatSenToRm(8500)).toBe('RM 85.00')
    expect(formatSenToRm(12850)).toBe('RM 128.50')
  })

  it('handles negative and non-finite inputs safely', () => {
    expect(formatSenToRm(-500)).toBe('-RM 5.00')
    expect(formatSenToRm(Number.NaN)).toBe('RM 0.00')
  })
})

describe('calculateLineTotalSen', () => {
  it('multiplies unit price in sen by quantity', () => {
    expect(calculateLineTotalSen(9800, 2)).toBe(19600)
    expect(calculateLineTotalSen(500, 3)).toBe(1500)
  })

  it('clamps negative quantities or prices to zero', () => {
    expect(calculateLineTotalSen(9800, -1)).toBe(0)
    expect(calculateLineTotalSen(-100, 2)).toBe(0)
  })
})

describe('calculateCartSubtotalSen', () => {
  it('returns 0 for an empty cart', () => {
    expect(calculateCartSubtotalSen([])).toBe(0)
  })

  it('sums multiple bouquets and add-ons in integer sen', () => {
    const subtotal = calculateCartSubtotalSen([
      { priceSen: 9800, quantity: 1 },
      { priceSen: 2500, quantity: 2 },
      { priceSen: 500, quantity: 1 },
    ])
    expect(subtotal).toBe(15300)
  })
})

describe('calculateCartItemCount', () => {
  it('sums quantities across items', () => {
    expect(
      calculateCartItemCount([{ quantity: 2 }, { quantity: 3 }])
    ).toBe(5)
  })
})
