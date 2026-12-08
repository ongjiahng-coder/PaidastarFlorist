import { NextRequest, NextResponse } from 'next/server'
import { normalizeGeoapifyResult } from '@/lib/utils/geocode'

const GEOAPIFY_REVERSE_URL = 'https://api.geoapify.com/v1/geocode/reverse'

export async function GET(request: NextRequest) {
  const latRaw = request.nextUrl.searchParams.get('lat')
  const lngRaw = request.nextUrl.searchParams.get('lng')

  const lat = latRaw !== null ? Number(latRaw) : Number.NaN
  const lng = lngRaw !== null ? Number(lngRaw) : Number.NaN

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: 'Valid lat and lng query parameters are required.' },
      { status: 400 }
    )
  }

  const apiKey = process.env.GEOAPIFY_API_KEY?.trim()
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Geocoding service is not configured.' },
      { status: 500 }
    )
  }

  const url = new URL(GEOAPIFY_REVERSE_URL)
  url.searchParams.set('lat', String(lat))
  url.searchParams.set('lon', String(lng))
  url.searchParams.set('format', 'json')
  url.searchParams.set('apiKey', apiKey)

  try {
    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to reverse geocode coordinates.' },
        { status: 502 }
      )
    }

    const data = (await response.json()) as { results?: unknown[] }
    const first =
      Array.isArray(data.results) &&
      data.results.length > 0 &&
      typeof data.results[0] === 'object' &&
      data.results[0] !== null
        ? normalizeGeoapifyResult(data.results[0] as Record<string, unknown>)
        : null

    return NextResponse.json({ address: first })
  } catch {
    return NextResponse.json(
      { error: 'Unable to reach geocoding service.' },
      { status: 502 }
    )
  }
}
