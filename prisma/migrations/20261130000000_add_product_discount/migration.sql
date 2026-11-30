ALTER TABLE "Product"
ADD COLUMN "discountPercent" INTEGER,
ADD CONSTRAINT "Product_discountPercent_range"
CHECK ("discountPercent" IS NULL OR "discountPercent" BETWEEN 0 AND 99);
