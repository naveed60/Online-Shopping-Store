"use server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createProductReview } from "@/lib/reviews";
import { clientAddress, consumeRateLimit } from "@/lib/security/rate-limit";

type Result = { message: string; success: boolean };
export async function submitReview(_previous: Result, data: FormData): Promise<Result> {
  const limit = await consumeRateLimit({ scope: "product-review", identifier: clientAddress(await headers()), limit: 10, windowSeconds: 60 * 60 });
  if (!limit.allowed) return { success: false, message: "Too many review submissions. Please try again later." };
  const session = await getServerSession(authOptions);
  const result = await createProductReview(data, session?.user?.id);
  if (result.success) {
    revalidatePath(`/products/${data.get("productId")}`);
    revalidatePath("/admin/reviews");
  }
  return result;
}
export async function submitRefund(_previous: Result, data: FormData): Promise<Result> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { success: false, message: "Please sign in to request a refund." };
  const parsed = z.object({ orderNumber: z.string().trim().min(1).max(128), reason: z.string().trim().min(10).max(2000) }).safeParse({ orderNumber: data.get("orderNumber"), reason: data.get("reason") });
  if (!parsed.success) return { success: false, message: "Enter an order number and a reason of at least 10 characters." };
  const order = await prisma.order.findFirst({ where: { userId: session.user.id, orderNumber: parsed.data.orderNumber, paymentStatus: "PAID" }, select: { id: true } });
  if (!order) return { success: false, message: "No paid order with that number was found in your account." };
  await prisma.refundRequest.create({ data: { userId: session.user.id, orderId: order.id, reason: parsed.data.reason } });
  revalidatePath("/admin/refunds");
  return { success: true, message: "Your request has been submitted for review. This does not issue a refund automatically." };
}
