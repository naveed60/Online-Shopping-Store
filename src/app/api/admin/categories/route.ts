import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";
import { getCategoryTree } from "@/lib/product-categories";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ categories: await getCategoryTree() }, { headers: { "Cache-Control": "private, max-age=300" } });
}
