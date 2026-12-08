const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generates an unpredictable human-friendly order code (e.g. `PSF-20261208-7K9P`).
 * Uses Web Crypto API so it works in both Node.js and Cloudflare Workers.
 */
export function generateOrderCode(now: Date = new Date()): string {
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')

  const randomBytes = new Uint8Array(4)
  crypto.getRandomValues(randomBytes)

  let suffix = ''
  for (let i = 0; i < randomBytes.length; i += 1) {
    suffix += CODE_ALPHABET[randomBytes[i] % CODE_ALPHABET.length]
  }

  return `PSF-${year}${month}${day}-${suffix}`
}
