import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const reviewSchema = z.object({
  productId: z.string().min(1).max(128),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000),
});

const guestContactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
});

// userId comes only from the server session, never from submitted form fields.
export async function createProductReview(data: FormData, userId?: string): Promise<{ success: boolean; message: string }> {
  const fields = Object.fromEntries(data);
  const parsed = reviewSchema.safeParse(fields);
  if (!parsed.success) return { success: false, message: "Choose a star rating and enter a review of at least 5 characters." };
  let contact: { name: string; email: string };
  if (userId) {
    const account = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
    if (!account) return { success: false, message: "Your account could not be found. Please sign in again." };
    contact = { name: account.name?.trim() || "Customer", email: account.email.trim().toLowerCase() };
  } else {
    const guest = guestContactSchema.safeParse(fields);
    if (!guest.success) return { success: false, message: "Enter your name and a valid email address." };
    contact = guest.data;
  }
  const { productId, rating, comment } = parsed.data;
  const product = await prisma.product.findFirst({ where: { id: productId, archived: false }, select: { id: true } });
  if (!product) return { success: false, message: "This product is no longer available for review." };
  try {
    await prisma.productReview.create({ data: { productId, ...(userId ? { userId } : {}), reviewerName: contact.name, reviewerEmail: contact.email, rating, comment, visible: false } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, message: "A review with this email has already been submitted for this product." };
    }
    throw error;
  }
  return { success: true, message: "Thank you. Your review has been submitted for moderation." };
}
