import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { variantFields, variantConfigurationSchema } from "@/lib/product-variants";
import { saveProductVariants } from "@/lib/save-product-variants";
import { readJsonBody } from "@/lib/security/request-body";
import { hasTrustedOrigin } from "@/lib/security/origin";

const productCreateSchema = z.object({
  ...variantFields,
  name: z.string().min(1),
  description: z.string().min(1),
  image: z.string().min(1),
  price: z.coerce.number().positive(),
  discountPercent: z.coerce.number().int().min(0).max(99).nullable().optional(),
  categorySlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  tags: z.array(z.string()).optional().default([]),
  inventory: z.coerce.number().int().min(0).default(25),
  featured: z.boolean().default(false),
  rating: z.coerce.number().min(0).max(5).default(4.5),
});

const PRODUCTS_PER_PAGE = 10;

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const requestedPage = Number(new URL(request.url).searchParams.get("page") ?? "1");
  const safeRequestedPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const where = { archived: false };
  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE));
  const page = Math.min(safeRequestedPage, totalPages);
  const products = await prisma.product.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PRODUCTS_PER_PAGE,
    take: PRODUCTS_PER_PAGE,
    include: { category: { select: { slug: true, name: true } } },
  });

  return NextResponse.json({
    pagination: { page, pageSize: PRODUCTS_PER_PAGE, total, totalPages },
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      priceLabel: `PKR ${new Intl.NumberFormat("en-PK").format(Math.round(product.price.toNumber()))}`,
      priceValue: product.price.toNumber(),
      featured: product.featured,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      category: product.category.slug,
      description: product.description,
      image: product.image,
      tags: product.tags,
      inventory: product.inventory,
      rating: product.rating,
    })),
  });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  if (!hasTrustedOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });

  try {
    const body = await readJsonBody(request, 128 * 1024);
    if (!body.ok) return NextResponse.json({ message: body.status === 413 ? "Request body is too large." : "Invalid JSON payload." }, { status: body.status });
    const productData = productCreateSchema.parse(body.value);

    const configuration = variantConfigurationSchema.parse(productData);
    await prisma.$transaction(async (tx) => {
      const { colors, variants, categorySlug, ...data } = productData;
      void colors; void variants;
      const category = await tx.category.findFirst({ where: { slug: categorySlug, active: true }, select: { id: true } });
      if (!category) throw new Error("CATEGORY_NOT_FOUND");
      const product = await tx.product.create({ data: { ...data, categoryId: category.id, price: new Prisma.Decimal(data.price) }, include: { category: true } });
      await saveProductVariants(tx, product.id, configuration);
    }, { timeout: 20000 });

    return NextResponse.json({ message: "Product created" }, { status: 201 });
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ message: "A SKU or variant already exists. Use unique SKUs." }, { status: 409 });
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          message: error.issues
            .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
            .join(", "),
        },
        { status: 400 },
      );
    }

    if (error instanceof Error && error.message === "CATEGORY_NOT_FOUND") return NextResponse.json({ message: "Select a valid active category." }, { status: 400 });
    return NextResponse.json(
      { message: "Unable to create product" },
      { status: 500 },
    );
  }
}
