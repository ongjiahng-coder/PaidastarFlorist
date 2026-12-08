import { createClient } from '@/lib/supabase/server'

export type FlowerCategory = 'Bouquet' | 'Add-on'

export interface Flower {
  id: string
  name: string
  description: string | null
  price_sen: number
  category: FlowerCategory
  image_url: string | null
  is_available: boolean
  created_at: string
}

/**
 * Fetches all currently available bouquets and add-ons for the public storefront.
 */
export async function getAvailableFlowers(): Promise<Flower[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('flowers')
    .select(
      'id, name, description, price_sen, category, image_url, is_available, created_at'
    )
    .eq('is_available', true)
    .order('category', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(`Failed to fetch available flowers: ${error.message}`)
  }

  return (data ?? []) as Flower[]
}

/**
 * Fetches a single flower or add-on by its UUID, or returns null if not found.
 */
export async function getFlowerById(id: string): Promise<Flower | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('flowers')
    .select(
      'id, name, description, price_sen, category, image_url, is_available, created_at'
    )
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to fetch flower (${id}): ${error.message}`)
  }

  return (data as Flower | null) ?? null
}
