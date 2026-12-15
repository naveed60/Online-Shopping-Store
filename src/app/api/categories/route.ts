import { NextResponse } from "next/server";

import { getCategoryTree } from "@/lib/product-categories";

export async function GET() {
  return NextResponse.json(
    { categories: await getCategoryTree() },
    { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } },
  );
}
