export interface GeocodeSuggestion {
  formatted: string
  lat: number
  lng: number
  postcode: string | null
  city: string | null
  state: string | null
}

interface GeoapifyJsonResult {
  formatted?: unknown
  lat?: unknown
  lon?: unknown
  postcode?: unknown
  city?: unknown
  town?: unknown
  village?: unknown
  county?: unknown
  state?: unknown
}

/**
 * Normalizes a single Geoapify `format=json` result into a clean client-safe suggestion.
 */
export function normalizeGeoapifyResult(
  raw: GeoapifyJsonResult
): GeocodeSuggestion | null {
  if (
    typeof raw.formatted !== 'string' ||
    typeof raw.lat !== 'number' ||
    typeof raw.lon !== 'number' ||
    !Number.isFinite(raw.lat) ||
    !Number.isFinite(raw.lon)
  ) {
    return null
  }

  const cityCandidate =
    typeof raw.city === 'string'
      ? raw.city
      : typeof raw.town === 'string'
        ? raw.town
        : typeof raw.village === 'string'
          ? raw.village
          : typeof raw.county === 'string'
            ? raw.county
            : null

  return {
    formatted: raw.formatted,
    lat: raw.lat,
    lng: raw.lon,
    postcode: typeof raw.postcode === 'string' ? raw.postcode : null,
    city: cityCandidate,
    state: typeof raw.state === 'string' ? raw.state : null,
  }
}
