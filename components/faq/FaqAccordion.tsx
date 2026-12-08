'use client'

import { useState } from 'react'

export interface FaqItem {
  id: string
  category: string
  question: string
  answer: string
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null)

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-stone-200 bg-white transition"
          >
            <button
              type="button"
              onClick={() => toggleItem(item.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-stone-50"
            >
              <div>
                <span className="block text-[11px] font-semibold tracking-wide text-rose-700 uppercase">
                  {item.category}
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-stone-900 sm:text-base">
                  {item.question}
                </span>
              </div>
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-200 text-sm font-semibold text-stone-600 transition-transform ${
                  isOpen ? 'rotate-45 bg-rose-50 text-rose-700' : ''
                }`}
              >
                +
              </span>
            </button>

            {isOpen && (
              <div
                id={`faq-panel-${item.id}`}
                className="border-t border-stone-100 px-5 py-4 text-sm leading-relaxed text-stone-600"
              >
                {item.answer}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
