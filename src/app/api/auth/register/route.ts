import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { z } from "zod";
import { readJsonBody } from "@/lib/security/request-body";
import { clientAddress, consumeRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be no longer than 72 UTF-8 bytes."),
});

export async function POST(req: Request) {
  try {
    const limit = await consumeRateLimit({ scope: "register", identifier: clientAddress(req.headers), limit: 5, windowSeconds: 60 * 60 });
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);

    const body = await readJsonBody(req, 16 * 1024);
    if (!body.ok) return NextResponse.json({ message: body.status === 413 ? "Request body is too large." : "Invalid JSON payload." }, { status: body.status });
    const parsed = registerSchema.safeParse(body.value);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: parsed.data.email, mode: "insensitive" } },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "If this address is available, the account is ready. You can continue to sign in." },
        { status: 200 },
      );
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 10);

    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: hashedPassword,
      },
    });

    return NextResponse.json({ message: "If this address is available, the account is ready. You can continue to sign in." }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Unable to register" },
      { status: 500 },
    );
  }
}
