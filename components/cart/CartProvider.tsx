'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { FlowerCategory } from '@/lib/repositories/flowers'
import {
  calculateCartItemCount,
  calculateCartSubtotalSen,
} from '@/lib/utils/pricing'

export interface CartItem {
  flowerId: string
  name: string
  priceSen: number
  category: FlowerCategory
  imageUrl: string | null
  quantity: number
}

export type AddCartItemInput = Omit<CartItem, 'quantity'>

interface CartContextValue {
  items: CartItem[]
  itemCount: number
  subtotalSen: number
  isDrawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  toggleDrawer: () => void
  addItem: (item: AddCartItemInput, quantity?: number) => void
  removeItem: (flowerId: string) => void
  updateQuantity: (flowerId: string, quantity: number) => void
  clearCart: () => void
}

const STORAGE_KEY = 'paidastar_cart_v1'

const CartContext = createContext<CartContextValue | null>(null)

function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed.filter((entry): entry is CartItem => {
      if (typeof entry !== 'object' || entry === null) return false
      const item = entry as Record<string, unknown>
      return (
        typeof item.flowerId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.priceSen === 'number' &&
        Number.isFinite(item.priceSen) &&
        (item.category === 'Bouquet' || item.category === 'Add-on') &&
        (typeof item.imageUrl === 'string' || item.imageUrl === null) &&
        typeof item.quantity === 'number' &&
        Number.isFinite(item.quantity) &&
        item.quantity >= 1
      )
    })
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isHydrated, setIsHydrated] = useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  useEffect(() => {
    const stored = parseStoredCart(window.localStorage.getItem(STORAGE_KEY))
    setItems(stored)
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [items, isHydrated])

  const openDrawer = useCallback(() => setIsDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), [])
  const toggleDrawer = useCallback(
    () => setIsDrawerOpen((prev) => !prev),
    []
  )

  const addItem = useCallback(
    (input: AddCartItemInput, quantity = 1) => {
      const safeQty = Math.max(1, Math.floor(quantity))
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.flowerId === input.flowerId
        )
        if (existingIndex === -1) {
          return [...prev, { ...input, quantity: safeQty }]
        }
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, ...input, quantity: item.quantity + safeQty }
            : item
        )
      })
      setIsDrawerOpen(true)
    },
    []
  )

  const removeItem = useCallback((flowerId: string) => {
    setItems((prev) => prev.filter((item) => item.flowerId !== flowerId))
  }, [])

  const updateQuantity = useCallback((flowerId: string, quantity: number) => {
    const nextQty = Math.floor(quantity)
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((item) => item.flowerId !== flowerId))
      return
    }
    setItems((prev) =>
      prev.map((item) =>
        item.flowerId === flowerId ? { ...item, quantity: nextQty } : item
      )
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const itemCount = useMemo(() => calculateCartItemCount(items), [items])
  const subtotalSen = useMemo(() => calculateCartSubtotalSen(items), [items])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotalSen,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotalSen,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return ctx
}
