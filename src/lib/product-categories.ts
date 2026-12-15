import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export type CategoryNode = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  position: number;
  children: CategoryNode[];
};

// Kept for existing navigation components; the database is the source of truth for admin assignments.
export const PRODUCT_CATEGORIES = [
  { value: "men", label: "Men" }, { value: "women", label: "Women" },
  { value: "kids", label: "Kids" }, { value: "accessories", label: "Accessories" },
] as const;
export const PRODUCT_CATEGORY_VALUES = PRODUCT_CATEGORIES.map((category) => category.value) as readonly string[];
export type ProductCategory = string;
export const CATEGORY_CONTENT: Record<string, { title: string; description: string }> = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category) => [category.value, { title: category.label, description: `Browse ${category.label.toLowerCase()} products at Leo Store.` }]),
);
export function isProductCategory(value: string): boolean { return PRODUCT_CATEGORY_VALUES.includes(value); }
export function categoryLabel(value: string): string { return PRODUCT_CATEGORIES.find((category) => category.value === value)?.label ?? value; }

const readCategoryRows = unstable_cache(async () => prisma.category.findMany({
  where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }],
  select: { id: true, name: true, slug: true, parentId: true, position: true },
}), ["active-category-tree"], { revalidate: 300, tags: ["categories"] });

export const getCategoryTree = cache(async (): Promise<CategoryNode[]> => {
  const rows = await readCategoryRows();
  const nodes = new Map(rows.map((row) => [row.id, { ...row, children: [] as CategoryNode[] }]));
  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    if (node.parentId && nodes.has(node.parentId)) nodes.get(node.parentId)!.children.push(node);
    else roots.push(node);
  }
  return roots;
});

const readCategoryBySlug = (slug: string) => unstable_cache(
  () => prisma.category.findFirst({ where: { slug, active: true }, select: { id: true, name: true, slug: true, parentId: true } }),
  ["active-category", slug], { revalidate: 300, tags: ["categories"] },
)();

export const getCategoryBySlug = cache(async (slug: string) => readCategoryBySlug(slug));

export const getCategoryLabel = cache(async (slug: string) => (await getCategoryBySlug(slug))?.name ?? slug);

export const LEGACY_CATEGORIES: Record<string, string> = {
  "men-un-stitch": "men-clothing", "men-stitch": "men-clothing",
  "women-un-stitch": "women-clothing", "women-stitch": "women-clothing",
  "kids-baby-boys": "kids-clothing", "kids-baby-girls": "kids-clothing",
  "men-cufflinks": "accessories-other", "women-cufflinks": "accessories-other",
};
export const LEGACY_CATEGORY_PATHS: Record<string, string> = {
  "men/un-stitch": "men-clothing", "men/stitch": "men-clothing",
  "women/un-stitch": "women-clothing", "women/stitch": "women-clothing",
  "kids/baby-boys-suits": "kids-clothing", "kids/baby-girls-suits": "kids-clothing",
};

export function isCategorySlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
