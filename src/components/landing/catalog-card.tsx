"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { useFavorites } from "@/components/providers/favorites-provider";
import { formatPrice } from "@/lib/utils";
import type { StorefrontProduct } from "@/types/product";
import { CatalogImage } from "./catalog-image";

export function CatalogCard({ product, heading = "h2" }: { product: StorefrontProduct; heading?: "h2" | "h3" }) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const Heading = heading;
  const href = `/products/${encodeURIComponent(product.id)}`;
  return <article className="group">
    <div className="relative aspect-[.82] overflow-hidden rounded-xl bg-[#eeeae5]">
      <Link href={href} className="absolute inset-0"><CatalogImage src={product.image} alt={product.name} className="object-cover transition duration-500 group-hover:scale-105" /></Link>
      <button type="button" onClick={() => toggleFavorite(product)} aria-pressed={isFavorite(product.id)} aria-label={`${isFavorite(product.id) ? "Remove" : "Add"} ${product.name} ${isFavorite(product.id) ? "from" : "to"} favorites`} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90"><Heart size={19} className={isFavorite(product.id) ? "fill-[#d9233f] text-[#d9233f]" : ""} /></button>
      {product.discountPercent ? <span className="absolute left-3 top-3 rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white">{product.discountPercent}% OFF</span> : null}
      <button type="button" disabled={(product.inventory ?? 0) <= 0} onClick={() => addItem(product)} aria-label={product.hasVariants ? `Choose options for ${product.name}` : `Add ${product.name} to cart`} className="absolute bottom-3 right-3 inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-[#06472f] px-3 text-xs font-bold text-white shadow-md transition hover:bg-[#083c2b] disabled:cursor-not-allowed disabled:opacity-50 enabled:cursor-pointer">Add to cart</button>
    </div>
    <Link href={href} className="mt-3 block"><Heading className="h-12 line-clamp-2 text-base leading-6 font-bold">{product.name}</Heading></Link>
    <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1"><p className={`font-bold ${product.discountPercent ? "text-red-600" : ""}`}>{product.hasVariants ? "From " : ""}{formatPrice(product.price)}</p>{product.originalPrice ? <p className="text-sm text-black/50 line-through">{formatPrice(product.originalPrice)}</p> : null}</div>
    {(product.inventory ?? 0) <= 0 && <p className="mt-1 text-xs text-red-700">Out of stock</p>}
    {!!product.reviewCount && <p className="mt-1 text-sm text-[#a36c00]" aria-label={`Rating ${product.rating.toFixed(1)} out of 5 from ${product.reviewCount} reviews`}>★ {product.rating.toFixed(1)} ({product.reviewCount})</p>}
  </article>;
}
