ALTER TABLE "ProductReview" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "ProductReview" ADD COLUMN "reviewerName" TEXT,
                            ADD COLUMN "reviewerEmail" TEXT;

CREATE UNIQUE INDEX "ProductReview_reviewerEmail_productId_key"
ON "ProductReview"("reviewerEmail", "productId");
