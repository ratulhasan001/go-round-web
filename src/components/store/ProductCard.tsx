"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { soldText, tk, type CardProduct } from "@/lib/site";
import { ProductImage } from "./ProductImage";
import { useShop } from "./StoreContext";
import { productPath } from "@/lib/seo";

export function ProductCard({ p }: { p: CardProduct }) {
  const { add, links } = useShop();
  const href = links.store(productPath(p));
  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="relative block aspect-square overflow-hidden rounded-[22px] bg-sea-sand ring-1 ring-sea-line">
        <div className={`size-full transition-transform duration-700 ease-out group-hover:scale-[1.04] ${p.inStock ? "" : "opacity-60 grayscale-[40%]"}`}>
          <ProductImage src={p.images[0]} name={p.name} />
        </div>
        {p.inStock && p.regularPrice > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-sea-teal px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {Math.round((1 - p.price / p.regularPrice) * 100)}% off
          </span>
        )}
        {!p.inStock && <span className="absolute left-3 top-3 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-[0_6px_14px_-6px_rgba(220,38,38,0.8)]">Sold out</span>}
      </Link>
      <div className="mt-3 flex items-start gap-2 px-0.5">
        <div className="min-w-0 flex-1">
          {(p.brand || p.category) && <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.16em] text-sea-leaf">{p.brand || p.subsubcategory || p.subcategory || p.category}</p>}
          <h3 className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug">
            <Link href={href} className="after:absolute after:inset-0 after:content-['']">
              {p.name}
            </Link>
          </h3>
          <p className="mt-1 text-[15px] font-extrabold tabular-nums">
            {p.priceTo > p.price && <span className="text-[12.5px] font-semibold text-sea-muted">From </span>}
            {tk(p.price)}
            {p.unit && <span className="text-[12.5px] font-semibold text-sea-muted"> / {p.unit}</span>}
            {p.regularPrice > 0 && <s className="ml-1.5 text-[12.5px] font-semibold text-sea-muted">{tk(p.regularPrice)}</s>}
          </p>
          {p.sold > 0 && <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-sea-muted">{soldText(p.sold)}</p>}
        </div>
        {p.options > 0 && p.inStock ? (
          // sold in variants: the customer picks one on the product page
          <Link
            href={href}
            className="relative z-10 mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-sea-ink text-white transition hover:bg-sea-teal active:scale-90"
            aria-label={`Choose a variant of ${p.name}`}
            title={`${p.options} variants`}
          >
            <Plus className="size-[18px]" strokeWidth={2.5} />
          </Link>
        ) : (
          <button
            onClick={() => add(p)}
            disabled={!p.inStock}
            className="relative z-10 mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-sea-ink text-white transition hover:bg-sea-teal active:scale-90 disabled:bg-sea-line disabled:text-sea-muted"
            aria-label={p.inStock ? `Add ${p.name} to cart` : `${p.name} is sold out`}
          >
            <Plus className="size-[18px]" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </article>
  );
}
