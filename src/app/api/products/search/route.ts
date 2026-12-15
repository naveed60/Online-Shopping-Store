import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (query.length < 2) return NextResponse.json({ products: [] });

  const escapedQuery = query.replace(/[\\%_]/g, "\\$&");
  const products = await prisma.product.findMany({
    where: {
      archived: false,
      OR: [
        { name: { contains: escapedQuery, mode: "insensitive" } },
        { description: { contains: escapedQuery, mode: "insensitive" } },
        { tags: { has: query.toLowerCase() } },
      ],
    },
    select: { id: true, name: true, image: true, price: true, category: { select: { name: true, slug: true } } },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 6,
  });

  return NextResponse.json({ products: products.map((product) => ({
    id: product.id, name: product.name, image: product.image, price: product.price.toNumber(), category: product.category.name, categorySlug: product.category.slug,
  })) }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } });
}
