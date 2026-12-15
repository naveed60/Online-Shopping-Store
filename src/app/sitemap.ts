import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, indexingEnabled } from "@/lib/seo";
import { INFO_PAGES } from "@/lib/info-pages";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingEnabled()) return [];
  const categories = await prisma.category.findMany({
    where: { active: true, products: { some: { archived: false } } },
    select: { slug: true }, orderBy: { position: "asc" },
  });
  return [
    ...["/", "/shop", "/collections", ...Object.entries(INFO_PAGES).filter(([, page]) => !page.noIndex).map(([slug]) => `/info/${slug}`)]
      .map((path) => ({ url: absoluteUrl(path) })),
    ...categories.map((c) => ({ url: absoluteUrl(`/collection/${c.slug}`) })),
  ];
}

