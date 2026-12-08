import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getFlowerById } from '@/lib/repositories/flowers'
import { formatSenToRm } from '@/lib/utils/pricing'
import { FlowerDetailActions } from '@/components/catalog/FlowerDetailActions'

async function FlowerDetailContent({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const flower = await getFlowerById(id)

  if (!flower) {
    notFound()
  }

  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-start lg:gap-12">
      {/* Image */}
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-stone-200 bg-rose-50">
        {flower.image_url ? (
          <Image
            src={flower.image_url}
            alt={flower.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-6xl text-rose-300">
            ✿
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
            {flower.category}
          </span>
          {!flower.is_available && (
            <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-semibold text-stone-700">
              Sold Out
            </span>
          )}
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900">
          {flower.name}
        </h1>

        <p className="mt-3 text-2xl font-bold text-rose-800">
          {formatSenToRm(flower.price_sen)}
        </p>

        <p className="mt-5 text-base leading-relaxed text-stone-600">
          {flower.description ||
            'Freshly arranged by Paidastar Florist with seasonal blooms and careful wrapping.'}
        </p>

        <FlowerDetailActions flower={flower} />

        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-4 text-xs leading-relaxed text-stone-600">
          <p className="font-semibold text-stone-800">
            Delivery &amp; Payment Options
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>Doorstep delivery or RM0 self-pickup selectable at checkout</li>
            <li>Pay via DuitNow QR or Cash on Delivery (COD)</li>
            <li>Optional handwritten greeting card message included at checkout</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function FlowerDetailSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
      <div className="aspect-square w-full animate-pulse rounded-3xl bg-stone-200" />
      <div className="space-y-4">
        <div className="h-6 w-24 animate-pulse rounded-full bg-stone-200" />
        <div className="h-9 w-3/4 animate-pulse rounded-lg bg-stone-200" />
        <div className="h-8 w-32 animate-pulse rounded-lg bg-stone-200" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-stone-100" />
        <div className="h-12 w-56 animate-pulse rounded-full bg-stone-200" />
      </div>
    </div>
  )
}

export default function FlowerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-rose-700"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Back to Catalog</span>
        </Link>
      </nav>

      <Suspense fallback={<FlowerDetailSkeleton />}>
        <FlowerDetailContent params={params} />
      </Suspense>
    </div>
  )
}
