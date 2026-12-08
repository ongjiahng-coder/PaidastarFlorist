import Link from 'next/link'
import { buildTelHref, normalizeMalaysianPhone } from '@/lib/utils/links'

export function SiteFooter() {
  const shopPhone = process.env.NEXT_PUBLIC_SHOP_PHONE?.trim() ?? ''
  const telHref = shopPhone ? buildTelHref(shopPhone) : ''

  const igUsername =
    process.env.NEXT_PUBLIC_INSTAGRAM_USERNAME?.trim().replace(/^@/, '') ?? ''
  const igHref = igUsername ? `https://ig.me/m/${igUsername}` : ''

  const whatsappRaw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ?? ''
  const whatsappDigits = whatsappRaw
    ? normalizeMalaysianPhone(whatsappRaw)
    : ''
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits}` : ''

  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-base text-rose-700">
                ✿
              </span>
              <span className="text-base font-bold text-stone-900">
                Paidastar Florist
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-stone-600">
              Family-run Malaysian florist crafting fresh hand-tied bouquets,
              graduation flowers, and thoughtful gift add-ons.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-stone-400 uppercase">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-stone-600 transition hover:text-rose-700"
                >
                  Flower Catalog
                </Link>
              </li>
              <li>
                <Link
                  href="/custom-order"
                  className="text-stone-600 transition hover:text-rose-700"
                >
                  Custom Bouquet Request
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-stone-600 transition hover:text-rose-700"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="text-stone-600 transition hover:text-rose-700"
                >
                  Delivery &amp; Payment FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-stone-400 uppercase">
              Get in Touch
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                >
                  <span aria-hidden="true">📞</span>
                  <span>Call {shopPhone}</span>
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  WhatsApp
                </a>
              )}
              {igHref && (
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-semibold text-pink-800 transition hover:bg-pink-100"
                >
                  Instagram DM
                </a>
              )}
            </div>
            <p className="mt-3 text-xs text-stone-500">
              Accepting DuitNow QR, Cash on Delivery (COD), and self-pickup.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-stone-100 pt-6 text-center text-xs text-stone-400">
          &copy; 2026 Paidastar Florist. Crafted with care in Malaysia.
        </div>
      </div>
    </footer>
  )
}
