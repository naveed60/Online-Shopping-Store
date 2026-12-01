import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const IP_HEADERS = ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"] as const;

function headerValue(headers: Headers | Record<string, unknown>, name: string): string | null {
  if (headers instanceof Headers) return headers.get(name);
  const entry = Object.entries(headers).find(([key]) => key.toLowerCase() === name);
  return typeof entry?.[1] === "string" ? entry[1] : null;
}

export function clientAddress(headers: Headers | Record<string, unknown>): string {
  for (const name of IP_HEADERS) {
    const raw = headerValue(headers, name);
    if (raw) {
      const candidate = raw.split(",")[0].trim();
      if (candidate.length > 0 && candidate.length <= 128) return candidate;
    }
  }
  // Self-hosted deployments should configure their trusted proxy to set one
  // of the headers above. Unknown clients share one conservative bucket.
  return "unknown";
}

export async function consumeRateLimit(input: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = new Date();
  const bucketKey = createHash("sha256")
    .update(`${input.scope}:${input.identifier}`)
    .digest("hex");
  const cutoff = new Date(now.getTime() - input.windowSeconds * 1000);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStartedAt")
    VALUES (${bucketKey}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."windowStartedAt" <= ${cutoff} THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "RateLimitBucket"."windowStartedAt" <= ${cutoff} THEN ${now}
        ELSE "RateLimitBucket"."windowStartedAt"
      END
    RETURNING "count"
  `);
  const count = Number(rows[0]?.count ?? 0);
  return {
    allowed: count <= input.limit,
    retryAfterSeconds: input.windowSeconds,
  };
}

export async function isRateLimited(input: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<boolean> {
  const bucketKey = createHash("sha256")
    .update(`${input.scope}:${input.identifier}`)
    .digest("hex");
  const rows = await prisma.$queryRaw<Array<{ count: number; windowStartedAt: Date }>>(Prisma.sql`
    SELECT "count", "windowStartedAt"
    FROM "RateLimitBucket"
    WHERE "key" = ${bucketKey}
    LIMIT 1
  `);
  const bucket = rows[0];
  if (!bucket) return false;
  if (new Date(bucket.windowStartedAt).getTime() <= Date.now() - input.windowSeconds * 1000) return false;
  return Number(bucket.count) >= input.limit;
}

export async function removeExpiredRateLimitBuckets(): Promise<number> {
  const deleted = await prisma.$executeRaw(Prisma.sql`
    DELETE FROM "RateLimitBucket"
    WHERE "windowStartedAt" < ${new Date(Date.now() - 24 * 60 * 60 * 1000)}
  `);
  return Number(deleted);
}

export function rateLimitResponse(retryAfterSeconds: number): Response {
  return Response.json(
    { message: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}
