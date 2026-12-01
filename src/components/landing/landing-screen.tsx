import Link from "next/link";
import { Search } from "lucide-react";
import type { StorefrontProduct } from "@/types/product";
import styles from "./storefront-design.module.css";
import { PRODUCT_CATEGORY_VALUES, categoryLabel } from "@/lib/product-categories";
import { StorefrontHeader, StorefrontFooter } from "./storefront-shell";
import { CatalogImage } from "./catalog-image";
import { CatalogCard } from "./catalog-card";
import { HomeHeroSlider } from "./home-hero-slider";

const categoryImages: Record<string, string> = {
  men: "/categories/men.webp",
  women: "/categories/women.webp",
  kids: "/categories/kids.webp",
  accessories: "/categories/accessories.webp",
};

export function LandingScreen({ products }: { products: StorefrontProduct[] }) {
  return <div className={`${styles.storefront} min-h-screen overflow-x-hidden bg-[#fbfaf8] text-[#101414]`}>
    <StorefrontHeader />
    <main>
      <HomeHeroSlider />
      <section id="collections" aria-label="Shop by category" className="mx-auto grid max-w-[1320px] gap-4 px-5 pb-16 sm:grid-cols-2 md:grid-cols-4 md:px-10">
        {PRODUCT_CATEGORY_VALUES.map((category) => <Link key={category} href={`/collection/${category}`} className="group relative flex aspect-video items-center overflow-hidden rounded-3xl bg-[#52685d] text-white"><CatalogImage src={categoryImages[category]} alt="" sizes="(min-width: 768px) 25vw, (min-width: 640px) 50vw, 100vw" /><span className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" /><span className={`${styles.serif} relative pl-7 text-2xl font-semibold`}>{categoryLabel(category)}</span></Link>)}
      </section>
      <section id="shop" className="mx-auto max-w-[1320px] px-5 pb-20 md:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.3em] text-[#d9233f]">New arrivals</p><h2 className={`${styles.serif} mt-2 text-5xl md:text-6xl`}>Latest Collection</h2></div>
        <form action="/shop" method="get" role="search" className="mb-8 flex max-w-xl gap-3"><label className="flex flex-1 items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2"><Search size={17} /><span className="sr-only">Search all products</span><input name="q" maxLength={100} placeholder="Search all products" className="w-full bg-transparent text-sm outline-none" /></label><button className="rounded-full bg-[#06472f] px-5 py-2 text-sm font-bold text-white">Search</button></form>
        {products.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{products.map((product) => <CatalogCard key={product.id} product={product} heading="h3" />)}</div> : <p className="rounded-xl bg-white p-8 text-center text-sm">No products are available yet.</p>}
        <Link href="/shop" className="mx-auto mt-10 flex w-fit justify-center rounded-full bg-[#06472f] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#083c2b]">View all products</Link>
      </section>
    </main>
    <StorefrontFooter />
  </div>;
}
