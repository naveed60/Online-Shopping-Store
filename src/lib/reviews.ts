import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const reviewSchema = z.object({
  productId: z.string().min(1).max(128),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000),
});

export async function createProductReview(data: FormData): Promise<{ success: boolean; message: string }> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { success: false, message: "Enter your name, a valid email, a star rating, and a review of at least 5 characters." };
  const { productId, name, email, rating, comment } = parsed.data;
  const product = await prisma.product.findFirst({ where: { id: productId, archived: false }, select: { id: true } });
  if (!product) return { success: false, message: "This product is no longer available for review." };
  try {
    await prisma.productReview.create({ data: { productId, reviewerName: name, reviewerEmail: email, rating, comment, visible: false } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, message: "A review with this email has already been submitted for this product." };
    }
    throw error;
  }
  return { success: true, message: "Thank you. Your review has been submitted for moderation." };
}
