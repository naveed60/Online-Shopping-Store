export function getDiscountedPrice(price: number, discountPercent: number | null | undefined) {
  if (!discountPercent) return price;
  const originalMinor = Math.round(price * 100);
  return Math.round(originalMinor * (100 - discountPercent) / 100) / 100;
}
