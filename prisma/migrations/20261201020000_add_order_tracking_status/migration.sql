CREATE TYPE "OrderTrackingStatus" AS ENUM (
    'READY_TO_DELIVER',
    'SENT_TO_DELIVERY_OFFICE',
    'SHIPPING_ON_THE_WAY'
);

ALTER TABLE "Order"
ADD COLUMN "trackingStatus" "OrderTrackingStatus";
