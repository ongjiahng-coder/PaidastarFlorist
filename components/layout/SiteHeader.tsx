'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCart } from '@/components/cart/CartProvider'
import { buildTelHref, normalizeMalaysianPhone } from '@/lib/utils/links'

const NAV_LINKS = [
  { href: '/', label: 'Catalog' },
  { href: '/custom-order', label: 'Custom Order' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
] as const

function NavLinks({
  variant,
  onNavigate,
}: {
  variant: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <>
      {NAV_LINKS.map((link) => {
        const isActive =
          link.href === '/'
            ? pathname === '/'
            : pathname.startsWith(link.href)

        if (variant === 'desktop') {
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-rose-50 text-rose-800'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {link.label}
            </Link>
          )
        }

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-rose-50 text-rose-800'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            {link.label}
          </Link>
        )
      })}
    </>
  )
}

function NavLinksFallback({ variant }: { variant: 'desktop' | 'mobile' }) {
  return (
    <>
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={
            variant === 'desktop'
              ? 'rounded-full px-3.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900'
              : 'rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100'
          }
        >
          {link.label}
        </Link>
      ))}
    </>
  )
}

export function SiteHeader() {
  const { itemCount, toggleDrawer } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-stone-900 transition hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-lg text-rose-700">
            ✿
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-stone-900">
              Paidastar Florist
            </span>
            <span className="hidden text-[11px] font-medium text-stone-500 sm:block">
              Fresh Bouquets &amp; Gifts
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          <Suspense fallback={<NavLinksFallback variant="desktop" />}>
            <NavLinks variant="desktop" />
          </Suspense>
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {telHref && (
            <a
              href={telHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
              aria-label="Call Paidastar Florist"
            >
              <span aria-hidden="true">📞</span>
              <span className="hidden sm:inline">Call Us</span>
            </a>
          )}

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 lg:inline-flex"
            >
              WhatsApp
            </a>
          )}

          {igHref && (
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-semibold text-pink-800 transition hover:bg-pink-100 lg:inline-flex"
            >
              Instagram
            </a>
          )}

          <button
            type="button"
            onClick={toggleDrawer}
            aria-label={`Open cart (${itemCount} items)`}
            className="relative inline-flex items-center gap-2 rounded-full bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-800"
          >
            <span aria-hidden="true">🛍</span>
            <span>Cart</span>
            {itemCount > 0 && (
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-rose-700">
                {itemCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-700 transition hover:bg-stone-100 md:hidden"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {mobileMenuOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-3 md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1"
          >
            <Suspense fallback={<NavLinksFallback variant="mobile" />}>
              <NavLinks
                variant="mobile"
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </Suspense>
          </nav>

          {(whatsappHref || igHref) && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800"
                >
                  WhatsApp Us
                </a>
              )}
              {igHref && (
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full border border-pink-200 bg-pink-50 px-3.5 py-1.5 text-xs font-semibold text-pink-800"
                >
                  Instagram DM
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  )
}
