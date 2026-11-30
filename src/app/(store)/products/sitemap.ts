import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, indexingEnabled, productPath } from "@/lib/seo";
import { getValidImageUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";
const SITEMAP_SIZE = 50000;

export async function generateSitemaps() {
  // Next.js calls this during build to discover sitemap routes. Keep it independent
  // of the production database; product data is loaded when the sitemap is requested.
  return [{ id: 0 }];
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const value = await id;
  if (!indexingEnabled() || !/^\d{1,6}$/.test(value)) return [];
  const products = await prisma.product.findMany({ where: { archived: false },
    select: { id: true, updatedAt: true, image: true }, orderBy: { id: "asc" }, skip: Number(value) * SITEMAP_SIZE, take: SITEMAP_SIZE });
  return products.map((p) => ({ url: absoluteUrl(productPath(p.id)), lastModified: p.updatedAt,
    ...(getValidImageUrl(p.image) ? { images: [absoluteUrl(p.image)] } : {}),
  }));
}
