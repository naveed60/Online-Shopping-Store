"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./storefront-design.module.css";

const slides = [
  {
    image: "/hero/everyday-style.webp",
    alt: "South Asian couple in contemporary everyday fashion",
    eyebrow: "New collection",
    title: "Everyday Style for Everyone",
    description: "Explore thoughtful looks for every day, for everyone.",
    button: "Shop the collection",
    href: "/shop",
  },
  {
    image: "/hero/menswear.webp",
    alt: "Man wearing a forest green overshirt and cream tee",
    eyebrow: "Made for him",
    title: "A Better Kind of Everyday",
    description: "Easy layers and timeless essentials for his wardrobe.",
    button: "Shop Men",
    href: "/collection/men",
  },
  {
    image: "/hero/womenswear.webp",
    alt: "Woman wearing an elegant ivory and green outfit",
    eyebrow: "New season, new mood",
    title: "Find Your Everyday Elegance",
    description: "Fresh women’s styles, made to feel like you.",
    button: "Shop Women",
    href: "/collection/women",
  },
  {
    image: "/hero/womens-bags.webp",
    alt: "Cognac leather handbag styled on a cream pedestal",
    eyebrow: "The finishing touch",
    title: "Carry a Little More Style",
    description: "Discover the bags and accessories you’ll reach for daily.",
    button: "Shop Accessories",
    href: "/collection/accessories",
  },
  {
    image: "/hero/kidswear-cutout.png",
    alt: "Two children in colorful everyday clothes",
    eyebrow: "Little looks, big days",
    title: "Comfort for Every Adventure",
    description: "Play-ready favorites and joyful outfits for kids.",
    button: "Shop Kids",
    href: "/collection/kids",
    cutout: true,
  },
];

const AUTOPLAY_MS = 5500;

export function HomeHeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
  }, []);
  const previous = useCallback(() => setActiveIndex((current) => (current - 1 + slides.length) % slides.length), []);
  const next = useCallback(() => setActiveIndex((current) => (current + 1) % slides.length), []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(next, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [next, paused, reducedMotion]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-10 pt-6 md:px-8 md:pb-12 md:pt-8" aria-label="Featured collections">
      <div
        className="group relative isolate min-h-[640px] overflow-hidden rounded-[30px] bg-[#f3eee7] shadow-[0_18px_60px_rgba(30,48,38,.08)] outline-none sm:min-h-[600px] md:min-h-[560px]"
        role="region"
        aria-roledescription="carousel"
        aria-label="LeoStore.pk featured collections"
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") previous();
          if (event.key === "ArrowRight") next();
        }}
        onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const distance = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          if (Math.abs(distance) > 45) distance > 0 ? previous() : next();
          touchStartX.current = null;
        }}
      >
        {slides.map((slide, index) => (
          <article
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${index === activeIndex ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"}`}
            aria-hidden={index !== activeIndex}
            aria-label={`Slide ${index + 1} of ${slides.length}`}
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="(max-width: 768px) 100vw, 1400px"
              className={slide.cutout ? "max-h-[270px] object-contain object-top md:max-h-none md:object-right" : "object-contain object-top md:object-right"}
            />
            {!slide.cutout && <div className="absolute inset-0 bg-gradient-to-t from-[#fbfaf8] via-[#fbfaf8]/90 to-transparent md:bg-gradient-to-r md:from-[#fbfaf8]/95 md:via-[#fbfaf8]/75 md:via-45% md:to-transparent" />}
            <div className="relative z-10 flex min-h-[640px] flex-col justify-end px-6 pb-12 pt-[250px] sm:min-h-[600px] sm:px-10 md:min-h-[560px] md:max-w-[56%] md:justify-center md:px-12 md:py-16">
              <span className="mb-4 text-[11px] font-bold uppercase tracking-[.3em] text-[#d9233f]">{slide.eyebrow}</span>
              <h1 className={`${styles.serif} max-w-[560px] text-[42px] leading-[.98] tracking-[-.045em] text-[#111614] sm:text-6xl md:text-[4.7rem]`}>{slide.title}</h1>
              <p className="mt-5 max-w-[420px] text-[15px] leading-7 text-[#3e4842] sm:text-base">{slide.description}</p>
              <div className="mt-7 flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-center">
                <Link href={slide.href} tabIndex={index === activeIndex ? 0 : -1} className="inline-flex min-h-11 max-w-full items-center justify-center whitespace-nowrap rounded-full bg-[#06472f] px-7 py-2.5 text-center text-sm font-bold leading-5 text-white transition hover:-translate-y-0.5 hover:bg-[#083c2b]">{slide.button}</Link>
                <Link href="/shop" tabIndex={index === activeIndex ? 0 : -1} className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full border border-[#06472f]/35 bg-white/60 px-7 py-2.5 text-center text-sm font-bold leading-5 text-[#143c2c] transition hover:bg-white">Explore all</Link>
              </div>
            </div>
          </article>
        ))}

        <button type="button" onClick={previous} aria-label="Previous slide" className="absolute left-3 top-1/2 z-20 grid h-11 w-11 -translate-x-2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#10271b] opacity-0 shadow-lg backdrop-blur transition hover:bg-white focus:translate-x-0 focus:opacity-100 group-hover:translate-x-0 group-hover:opacity-100 sm:left-5"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" onClick={next} aria-label="Next slide" className="absolute right-3 top-1/2 z-20 grid h-11 w-11 translate-x-2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#10271b] opacity-0 shadow-lg backdrop-blur transition hover:bg-white focus:translate-x-0 focus:opacity-100 group-hover:translate-x-0 group-hover:opacity-100 sm:right-5"><ChevronRight className="h-5 w-5" /></button>

        <div className={`${styles.heroPagination} absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/70 px-3 py-2.5 shadow-sm backdrop-blur`} role="tablist" aria-label="Choose featured collection">
          {slides.map((slide, index) => (
            <button key={slide.image} type="button" role="tab" aria-selected={index === activeIndex} aria-label={`Show slide ${index + 1}: ${slide.title}`} onClick={() => goTo(index)} className="h-2.5 rounded-full bg-[#06472f] transition-all duration-300 motion-reduce:transition-none" style={{ width: index === activeIndex ? 28 : 10, opacity: index === activeIndex ? 1 : 0.28 }} />
          ))}
        </div>
      </div>
    </section>
  );
}
