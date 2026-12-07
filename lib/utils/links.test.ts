import { describe, expect, it } from 'vitest'
import {
  buildGoogleMapsUrl,
  buildTelHref,
  buildWazeUrl,
  buildWhatsAppNotificationUrl,
  normalizeMalaysianPhone,
  resolveNotificationPhone,
} from './links'

describe('normalizeMalaysianPhone', () => {
  it('normalizes local 01x numbers with dashes and spaces', () => {
    expect(normalizeMalaysianPhone('012-345 6789')).toBe('60123456789')
  })

  it('normalizes +60 numbers', () => {
    expect(normalizeMalaysianPhone('+6019-876 5432')).toBe('60198765432')
  })

  it('keeps already normalized 60 numbers', () => {
    expect(normalizeMalaysianPhone('601112345678')).toBe('601112345678')
  })

  it('adds 60 prefix if leading 0 was omitted', () => {
    expect(normalizeMalaysianPhone('123456789')).toBe('60123456789')
  })
})

describe('buildTelHref', () => {
  it('returns tel:+60... URI', () => {
    expect(buildTelHref('012-345 6789')).toBe('tel:+60123456789')
  })
})

describe('buildGoogleMapsUrl & buildWazeUrl', () => {
  it('prefers coordinates when both lat/lng and address are provided', () => {
    const loc = {
      lat: 3.1579,
      lng: 101.7116,
      address: 'Suria KLCC, Kuala Lumpur',
    }
    expect(buildGoogleMapsUrl(loc)).toBe(
      'https://www.google.com/maps/search/?api=1&query=3.1579,101.7116'
    )
    expect(buildWazeUrl(loc)).toBe(
      'https://waze.com/ul?ll=3.1579,101.7116&navigate=yes'
    )
  })

  it('falls back to encoded text address when coordinates are missing', () => {
    const loc = {
      lat: null,
      lng: null,
      address: '12 Jalan Ampang, Kuala Lumpur',
    }
    expect(buildGoogleMapsUrl(loc)).toBe(
      'https://www.google.com/maps/search/?api=1&query=12%20Jalan%20Ampang%2C%20Kuala%20Lumpur'
    )
    expect(buildWazeUrl(loc)).toBe(
      'https://waze.com/ul?q=12%20Jalan%20Ampang%2C%20Kuala%20Lumpur&navigate=yes'
    )
  })

  it('returns null when neither coordinates nor address are available', () => {
    expect(buildGoogleMapsUrl({})).toBeNull()
    expect(buildWazeUrl({})).toBeNull()
  })
})

describe('buildWhatsAppNotificationUrl', () => {
  it('targets customerPhone when recipientPhone is null', () => {
    const url = buildWhatsAppNotificationUrl({
      status: 'on_the_way',
      orderCode: 'PSF-20261207-7K9P',
      customerPhone: '012-345 6789',
      recipientPhone: null,
      customerName: 'Aina',
      trackUrl: 'https://paidastarflorist.com/track/PSF-20261207-7K9P',
    })

    expect(url.startsWith('https://wa.me/60123456789?text=')).toBe(true)
    const decoded = decodeURIComponent(url.split('?text=')[1])
    expect(decoded).toContain('Aina')
    expect(decoded).toContain('PSF-20261207-7K9P')
    expect(decoded).toContain('on the way')
    expect(decoded).toContain(
      'https://paidastarflorist.com/track/PSF-20261207-7K9P'
    )
  })

  it('targets recipientPhone when provided', () => {
    expect(resolveNotificationPhone('012-111 1111', '019-222 2222')).toBe(
      '019-222 2222'
    )

    const url = buildWhatsAppNotificationUrl({
      status: 'arrived',
      orderCode: 'PSF-20261207-7K9P',
      customerPhone: '012-111 1111',
      recipientPhone: '019-222 2222',
      customerName: 'Aina',
      recipientName: 'Siti',
    })

    expect(url.startsWith('https://wa.me/60192222222?text=')).toBe(true)
    const decoded = decodeURIComponent(url.split('?text=')[1])
    expect(decoded).toContain('Siti')
    expect(decoded).toContain('PSF-20261207-7K9P')
    expect(decoded).toContain('has arrived')
  })
})
