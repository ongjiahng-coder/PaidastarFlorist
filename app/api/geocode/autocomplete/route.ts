import { NextRequest, NextResponse } from 'next/server'
import {
  normalizeGeoapifyResult,
  type GeocodeSuggestion,
} from '@/lib/utils/geocode'

const GEOAPIFY_AUTOCOMPLETE_URL =
  'https://api.geoapify.com/v1/geocode/autocomplete'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() ?? ''

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] as GeocodeSuggestion[] })
  }

  const apiKey = process.env.GEOAPIFY_API_KEY?.trim()
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Geocoding service is not configured.' },
      { status: 500 }
    )
  }

  const url = new URL(GEOAPIFY_AUTOCOMPLETE_URL)
  url.searchParams.set('text', q)
  url.searchParams.set('filter', 'countrycode:my')
  url.searchParams.set('limit', '5')
  url.searchParams.set('format', 'json')
  url.searchParams.set('apiKey', apiKey)

  try {
    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch address suggestions.' },
        { status: 502 }
      )
    }

    const data = (await response.json()) as { results?: unknown[] }
    const results = Array.isArray(data.results) ? data.results : []

    const suggestions = results
      .map((entry) =>
        typeof entry === 'object' && entry !== null
          ? normalizeGeoapifyResult(entry as Record<string, unknown>)
          : null
      )
      .filter((item): item is GeocodeSuggestion => item !== null)

    return NextResponse.json({ suggestions })
  } catch {
    return NextResponse.json(
      { error: 'Unable to reach geocoding service.' },
      { status: 502 }
    )
  }
}
