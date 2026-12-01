CREATE TYPE "PaymentMethod" AS ENUM ('SAFEPAY', 'CASH_ON_DELIVERY');

ALTER TABLE "Order"
ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'SAFEPAY',
ADD COLUMN "checkoutIdempotencyKey" TEXT;

CREATE UNIQUE INDEX "Order_checkoutIdempotencyKey_key"
ON "Order"("checkoutIdempotencyKey");
