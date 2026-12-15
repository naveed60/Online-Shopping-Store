CREATE TABLE "Category" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "parentId" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE INDEX "Category_parentId_active_position_idx" ON "Category"("parentId", "active", "position");
CREATE INDEX "Category_active_position_idx" ON "Category"("active", "position");
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Category" ("id", "name", "slug", "position") VALUES
  ('cat-men', 'Men', 'men', 1), ('cat-women', 'Women', 'women', 2),
  ('cat-kids', 'Kids', 'kids', 3), ('cat-accessories', 'Accessories', 'accessories', 4);

INSERT INTO "Category" ("id", "name", "slug", "parentId", "position") VALUES
  ('cat-men-clothing', 'Clothing', 'men-clothing', 'cat-men', 1),
  ('cat-men-watches', 'Watches', 'men-watches', 'cat-men', 2),
  ('cat-men-bags', 'Bags', 'men-bags', 'cat-men', 3),
  ('cat-men-perfumes', 'Perfumes', 'men-perfumes', 'cat-men', 4),
  ('cat-women-clothing', 'Clothing', 'women-clothing', 'cat-women', 1),
  ('cat-women-watches', 'Watches', 'women-watches', 'cat-women', 2),
  ('cat-women-bags', 'Bags', 'women-bags', 'cat-women', 3),
  ('cat-women-perfumes', 'Perfumes', 'women-perfumes', 'cat-women', 4),
  ('cat-kids-clothing', 'Clothing', 'kids-clothing', 'cat-kids', 1),
  ('cat-kids-bags', 'Bags', 'kids-bags', 'cat-kids', 2),
  ('cat-kids-accessories', 'Accessories', 'kids-accessories', 'cat-kids', 3),
  ('cat-accessories-general', 'Other Accessories', 'accessories-other', 'cat-accessories', 1);

ALTER TABLE "Product" ADD COLUMN "categoryId" TEXT;
UPDATE "Product" SET "categoryId" = CASE "category"
  WHEN 'men' THEN 'cat-men-clothing' WHEN 'women' THEN 'cat-women-clothing'
  WHEN 'kids' THEN 'cat-kids-clothing' WHEN 'accessories' THEN 'cat-accessories-general'
  WHEN 'men-watches' THEN 'cat-men-watches' WHEN 'women-watches' THEN 'cat-women-watches'
  WHEN 'men-perfumes' THEN 'cat-men-perfumes' WHEN 'women-perfumes' THEN 'cat-women-perfumes'
  ELSE 'cat-accessories-general' END;
ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "Product" DROP COLUMN "category";
CREATE INDEX "Product_archived_categoryId_createdAt_id_idx" ON "Product"("archived", "categoryId", "createdAt", "id");
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
