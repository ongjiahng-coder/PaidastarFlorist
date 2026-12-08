import type { Metadata } from 'next'
import Link from 'next/link'
import { FaqAccordion, type FaqItem } from '@/components/faq/FaqAccordion'

export const metadata: Metadata = {
  title: 'FAQ — Paidastar Florist',
  description:
    'Frequently asked questions about flower delivery, custom bouquet orders, DuitNow QR, Cash on Delivery (COD), and self-pickup at Paidastar Florist.',
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'delivery-fees',
    category: 'Delivery',
    question: 'How are delivery fees calculated?',
    answer:
      'Delivery fees are calculated automatically at checkout based on the estimated road distance from our studio to your pinned delivery location. If your address is outside our standard auto-delivery radius or lacks a map pin, our team will review and confirm the fee with you before preparation.',
  },
  {
    id: 'delivery-schedule',
    category: 'Delivery',
    question: 'Can I choose a delivery date and time slot?',
    answer:
      'Yes! At checkout, you can pick your preferred delivery date and time slot. Please place orders early during peak seasons such as Graduation ceremonies, Valentine’s Day, and Mother’s Day, as certain dates may have limited slots.',
  },
  {
    id: 'custom-orders',
    category: 'Custom Orders',
    question: 'How do custom bouquet orders work?',
    answer:
      'Visit our Custom Order page to upload 1 to 3 reference photos, share your target budget, preferred date, and notes. Your request enters our queue as a pending quote—our florist will review it, confirm the final price in RM, and notify you before we begin crafting.',
  },
  {
    id: 'payment-methods',
    category: 'DuitNow QR & COD',
    question: 'What payment methods do you accept?',
    answer:
      'We accept DuitNow QR and Cash on Delivery / Pickup (COD). When paying via DuitNow QR, you can view our QR code and exact RM total on your order confirmation or tracking page and upload your bank transfer receipt for verification.',
  },
  {
    id: 'self-pickup',
    category: 'Self-Pickup',
    question: 'Is self-pickup available and how much does it cost?',
    answer:
      'Yes, self-pickup is completely free (RM 0.00 delivery fee). Simply select Self-Pickup at checkout, choose your pickup date and time slot, and we will have your bouquet ready for collection.',
  },
  {
    id: 'gift-recipient',
    category: 'Gifts & Surprises',
    question: 'Can I send a bouquet directly to someone else?',
    answer:
      'Of course! At checkout, toggle "Send to another recipient" to enter the recipient’s name and phone number separately from your buyer contact details, and include a personal card message at no extra effort.',
  },
]

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <span className="inline-flex items-center rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
          Help Center
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-stone-900">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Everything you need to know about delivery, custom bouquets, DuitNow
          QR / COD payments, and self-pickup.
        </p>
      </div>

      <FaqAccordion items={FAQ_ITEMS} />

      <div className="mt-10 rounded-3xl border border-rose-100 bg-rose-50/60 p-6 text-center">
        <p className="text-sm font-semibold text-stone-900">
          Still have a question or want a custom arrangement?
        </p>
        <p className="mt-1 text-xs text-stone-600">
          You can reach us directly via the Call, WhatsApp, or Instagram buttons
          in the header, or submit a custom request online.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link
            href="/custom-order"
            className="rounded-full bg-rose-700 px-5 py-2 text-xs font-semibold text-white transition hover:bg-rose-800"
          >
            Request Custom Order
          </Link>
          <Link
            href="/"
            className="rounded-full border border-stone-300 bg-white px-5 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
          >
            Back to Catalog
          </Link>
        </div>
      </div>
    </div>
  )
}
