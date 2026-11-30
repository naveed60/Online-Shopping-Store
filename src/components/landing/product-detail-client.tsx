"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Heart, MessageCircle, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { useFavorites } from "@/components/providers/favorites-provider";
import { formatPrice, getValidImageUrl } from "@/lib/utils";
import { type StorefrontProduct } from "@/types/product";
import { StorefrontShell } from "./storefront-shell";
import styles from "./storefront-design.module.css";
import { CatalogImage } from "./catalog-image";
import { getDiscountedPrice } from "@/lib/product-pricing";
import { openWhatsAppOrder } from "@/lib/whatsapp";

type Product = StorefrontProduct & { inventory: number };
export function ProductDetailClient({ product, categoryLabel, validImage, children, initialVariantId }: { product: Product; categoryLabel: string; validImage: string | null; children: ReactNode; initialVariantId?: string }) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const variants = (product.variants ?? []).filter((v) => v.active);
  const colors = (product.colors ?? []).filter((c) => variants.some((v) => v.colorId === c.id));
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const initialVariant = variants.find((v) => v.id === initialVariantId);
  const [colorId, setColorId] = useState<string | null>(initialVariant?.colorId ?? null);
  const [size, setSize] = useState(initialVariant?.size ?? "");
  const [photoIndex, setPhotoIndex] = useState(0);
  const selectedColor = colors.find((c) => c.id === colorId);
  const selectedVariant = variants.find((v) => v.colorId === colorId && v.size === size);
  const needsChoice = !!product.hasVariants && !selectedVariant;
  const inventory = product.hasVariants ? selectedVariant?.inventory ?? 0 : product.inventory;
  const inStock = !needsChoice && inventory > 0;
  const minimumOriginalPrice = variants.length ? Math.min(...variants.map((v) => v.price ?? product.price)) : product.price;
  const originalPrice = needsChoice ? minimumOriginalPrice : selectedVariant?.price ?? product.price;
  const price = getDiscountedPrice(originalPrice, product.discountPercent);
  const allColorPhotos = colors.flatMap((color) => color.images.flatMap((url) =>
    getValidImageUrl(url) ? [{ url, colorId: color.id }] : [],
  ));
  const uniqueColorPhotos = [...new Map(allColorPhotos.map((photo) => [photo.url, photo])).values()];
  let photos: { url: string; colorId: string | null }[];
  if (uniqueColorPhotos.length) photos = uniqueColorPhotos;
  else if (validImage) photos = [{ url: validImage, colorId: null }];
  else photos = [];
  const selectedColorPhotoIndex = selectedColor
    ? photos.findIndex((photo) => photo.colorId === selectedColor.id)
    : -1;
  const activePhotoIndex = selectedColorPhotoIndex >= 0 && photos[photoIndex]?.colorId !== selectedColor?.id
    ? selectedColorPhotoIndex
    : photoIndex;
  const currentPhoto = selectedColor && selectedColorPhotoIndex < 0
    ? validImage
    : getValidImageUrl(photos[activePhotoIndex]?.url ?? photos[0]?.url ?? "");
  function selectPhoto(index: number) {
    const photo = photos[index];
    if (!photo) return;
    if (photo.colorId && photo.colorId !== colorId) {
      const nextSize = size && variants.some((variant) => variant.colorId === photo.colorId && variant.size === size) ? size : "";
      chooseOptions(photo.colorId, nextSize);
      setPhotoIndex(index);
      return;
    }
    setPhotoIndex(index);
  }
  function showPhoto(offset: number) {
    if (photos.length < 2) return;
    selectPhoto((photoIndex + offset + photos.length) % photos.length);
  }
  const optionClass = (selected: boolean) => `rounded-full border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "border-[#06472f] bg-[#06472f] text-white" : "border-black/20 bg-white"}`;
  function chooseOptions(nextColorId: string | null, nextSize: string) {
    setColorId(nextColorId);
    setSize(nextSize);
    const matchingPhotoIndex = nextColorId
      ? photos.findIndex((photo) => photo.colorId === nextColorId)
      : -1;
    setPhotoIndex(matchingPhotoIndex >= 0 ? matchingPhotoIndex : 0);
    const variant = variants.find((v) => v.colorId === nextColorId && v.size === nextSize);
    const url = new URL(window.location.href);
    if (variant) url.searchParams.set("variant", variant.id);
    else url.searchParams.delete("variant");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  return <StorefrontShell><main className="mx-auto max-w-[1320px] px-5 pb-20 md:px-10">
    <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 py-7 text-xs text-black/55"><Link href="/">Home</Link><span>/</span>{product.category && <><Link href={`/collection/${encodeURIComponent(product.category)}`}>{categoryLabel}</Link><span>/</span></>}<span className="text-black">{product.name}</span></nav>
    <div className="grid gap-9 md:grid-cols-2 md:gap-16">
      <div>
        <div className="relative aspect-[.82] overflow-hidden rounded-3xl bg-[#eeeae5]">
          <CatalogImage src={currentPhoto ?? ""} alt={[product.name, selectedColor?.name].filter(Boolean).join(" — ")} sizes="(min-width: 768px) 50vw, 100vw" eager />
          {photos.length > 1 && <>
            <button type="button" aria-label="Previous product image" onClick={() => showPhoto(-1)} className="absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black shadow-md transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06472f]"><ChevronLeft size={24} /></button>
            <button type="button" aria-label="Next product image" onClick={() => showPhoto(1)} className="absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black shadow-md transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06472f]"><ChevronRight size={24} /></button>
          </>}
        </div>
        {photos.length > 1 && <div role="group" aria-label="Product images" className="mt-3 flex justify-center gap-3 overflow-x-auto pb-1">
          {photos.map((photo, index) => <button key={`${photo.url}-${index}`} type="button" aria-label={`Show product image ${index + 1}`} aria-pressed={activePhotoIndex === index} onClick={() => selectPhoto(index)} className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${activePhotoIndex === index ? "border-[#06472f]" : "border-transparent"}`}><CatalogImage src={photo.url} alt="" sizes="64px" /></button>)}
        </div>}
      </div>
      <div className="py-2 md:py-8"><p className="text-xs font-bold uppercase tracking-[.25em] text-[#d9233f]">{categoryLabel || "Collection"}</p><h1 className={`${styles.serif} mt-4 text-5xl leading-tight md:text-6xl`}>{product.name}</h1><div className="mt-5 flex flex-wrap items-baseline gap-3" aria-live="polite">{product.discountPercent ? <span className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-bold text-white">{product.discountPercent}% OFF</span> : null}<span className={`text-2xl font-bold ${product.discountPercent ? "text-red-600" : ""}`}>{needsChoice ? "From " : ""}{formatPrice(price)}</span>{product.discountPercent ? <span className="text-base text-black/50 line-through">{formatPrice(originalPrice)}</span> : null}</div>{product.reviewCount ? <a href="#customer-reviews" className="mt-3 inline-block text-sm text-[#a36c00]" aria-label={`Rating ${product.rating.toFixed(1)} out of 5 from ${product.reviewCount} reviews`}>★ {product.rating.toFixed(1)} / 5 ({product.reviewCount} reviews)</a> : <p className="mt-3 text-sm text-black/50">No reviews yet</p>}<p className="mt-7 whitespace-pre-line leading-7 text-black/65">{product.description}</p>
        {product.hasVariants && <div className="mt-7 space-y-5">
          {colors.length > 0 && <fieldset><legend className="mb-3 text-sm font-bold">Color{selectedColor ? `: ${selectedColor.name}` : ": Select a color"}</legend><div className="flex flex-wrap gap-2">{colors.map((c) => <button type="button" key={c.id} aria-pressed={colorId === c.id} className={optionClass(colorId === c.id)} onClick={() => chooseOptions(c.id, size && !variants.some((v) => v.colorId === c.id && v.size === size) ? "" : size)}><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: c.swatch }} />{c.name}{!variants.some((v) => v.colorId === c.id && v.inventory > 0) ? " (sold out)" : ""}</button>)}</div></fieldset>}
          {sizes.length > 0 && <fieldset><legend className="mb-3 text-sm font-bold">Size{size ? `: ${size}` : ": Select a size"}</legend><div className="flex flex-wrap gap-2">{sizes.map((s) => {
            const available = variants.some((v) => v.size === s && (colors.length === 0 || colorId === null || v.colorId === colorId) && v.inventory > 0);
            return <button type="button" key={s} aria-pressed={size === s} disabled={!available} className={optionClass(size === s)} onClick={() => chooseOptions(colorId, s)}>{s}{!available ? " (unavailable)" : ""}</button>;
          })}</div></fieldset>}
          {selectedVariant && <p className="text-xs text-black/55">SKU: {selectedVariant.sku}</p>}
        </div>}
        <p aria-live="polite" className={`mt-6 text-sm font-semibold ${needsChoice || inStock ? "text-[#06472f]" : "text-red-700"}`}>{needsChoice ? "Choose your options to check availability." : inStock ? `${inventory} in stock` : "Out of stock"}</p>
        <div className="mt-8 flex flex-wrap gap-3"><button type="button" disabled={!inStock} onClick={() => addItem(product, selectedVariant ? { id: selectedVariant.id, color: selectedColor?.name, size: selectedVariant.size, sku: selectedVariant.sku, price, inventory, image: currentPhoto ?? product.image } : undefined)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#06472f] px-7 py-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag size={18} />{needsChoice ? "Select options" : inStock ? "Add to bag" : "Out of stock"}</button><button type="button" disabled={!inStock} onClick={() => openWhatsAppOrder(["Hi, I’d like to order:", `${product.name}${selectedColor ? ` — ${selectedColor.name}` : ""}${selectedVariant?.size ? ` / ${selectedVariant.size}` : ""}`, `Quantity: 1`, `Price: ${formatPrice(price)}`, selectedVariant?.sku ? `SKU: ${selectedVariant.sku}` : "", `Product: ${window.location.origin}${window.location.pathname}${window.location.search}`].filter(Boolean).join("\n"))} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#06472f] px-5 py-4 text-sm font-bold text-[#06472f] disabled:cursor-not-allowed disabled:opacity-50"><MessageCircle size={18} />Order via WhatsApp</button><button type="button" onClick={() => toggleFavorite(product)} aria-pressed={isFavorite(product.id)} aria-label={isFavorite(product.id) ? "Remove from favorites" : "Add to favorites"} className="grid h-14 w-14 place-items-center rounded-full border border-black/20"><Heart size={20} className={isFavorite(product.id) ? "fill-[#d9233f] text-[#d9233f]" : ""} /></button></div>
      <p className="mt-6 text-sm leading-6 text-black/60">See <Link href="/info/shipping-delivery" className="underline">delivery information</Link> and our <Link href="/info/returns-exchanges" className="underline">returns &amp; exchanges policy</Link> before ordering.</p>
      </div>
    </div>{children}
  </main></StorefrontShell>;
}
