'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface Coordinates {
  lat: number
  lng: number
}

interface DeliveryMapProps {
  lat: number | null
  lng: number | null
  onLocationChange: (coords: Coordinates) => void
}

// Default map center in Penang (never expose SHOP_LAT/SHOP_LNG to the client)
const DEFAULT_CENTER: Coordinates = {
  lat: 5.4141,
  lng: 100.3288,
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'paidastar-map-pin',
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;transform:translate(-50%,-100%);">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="34" height="34" fill="#be123c" stroke="#ffffff" stroke-width="1.5">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>
        </svg>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

export function DeliveryMap({
  lat,
  lng,
  onLocationChange,
}: DeliveryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onChangeRef = useRef(onLocationChange)

  useEffect(() => {
    onChangeRef.current = onLocationChange
  }, [onLocationChange])

  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const hasInitialCoords =
      lat !== null &&
      lng !== null &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)

    const initialCenter: [number, number] = hasInitialCoords
      ? [lat, lng]
      : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]

    const map = L.map(container, {
      center: initialCenter,
      zoom: hasInitialCoords ? 16 : 12,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const placeOrMoveMarker = (nextLat: number, nextLng: number) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([nextLat, nextLng])
        return
      }

      const marker = L.marker([nextLat, nextLng], {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(map)

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        onChangeRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        })
      })

      markerRef.current = marker
    }

    if (hasInitialCoords) {
      placeOrMoveMarker(lat, lng)
    }

    map.on('click', (event: L.LeafletMouseEvent) => {
      const nextLat = Number(event.latlng.lat.toFixed(6))
      const nextLng = Number(event.latlng.lng.toFixed(6))
      placeOrMoveMarker(nextLat, nextLng)
      onChangeRef.current({ lat: nextLat, lng: nextLng })
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (
      lat === null ||
      lng === null ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }

    if (markerRef.current) {
      const current = markerRef.current.getLatLng()
      const moved =
        Math.abs(current.lat - lat) > 0.00001 ||
        Math.abs(current.lng - lng) > 0.00001
      if (moved) {
        markerRef.current.setLatLng([lat, lng])
      }
    } else {
      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(map)

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        onChangeRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        })
      })

      markerRef.current = marker
    }

    const currentZoom = map.getZoom()
    map.setView([lat, lng], currentZoom < 15 ? 16 : currentZoom, {
      animate: true,
    })
  }, [lat, lng])

  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
      <div
        ref={containerRef}
        className="h-64 w-full z-0"
        aria-label="Delivery location map"
      />
      <div className="border-t border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-500">
        {lat !== null && lng !== null
          ? `Pin placed (${lat.toFixed(5)}, ${lng.toFixed(5)}) — drag the pin or click the map to fine-tune.`
          : 'Select an address above or click anywhere on the map to drop your delivery pin.'}
      </div>
    </div>
  )
}
