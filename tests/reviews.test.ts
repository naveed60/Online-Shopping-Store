import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { createProductReview } from "../src/lib/reviews";

function replace(t: TestContext, target: object, name: string, value: unknown) {
  const previous = Reflect.get(target, name);
  Reflect.set(target, name, value);
  t.after(() => { Reflect.set(target, name, previous); });
}

function review(overrides: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ productId: "shirt", name: "  Guest Customer  ", email: "  GUEST@Example.com ", rating: "4", comment: "  Comfortable and fits well.  ", ...overrides })) data.set(key, value);
  return data;
}

test("guest reviews save normalized contact details and await moderation without a user account", async (t) => {
  let saved: Prisma.ProductReviewUncheckedCreateInput | undefined;
  replace(t, prisma.product, "findFirst", async () => ({ id: "shirt" }));
  replace(t, prisma.productReview, "create", async ({ data }: { data: Prisma.ProductReviewUncheckedCreateInput }) => { saved = data; return { id: "review-1" }; });
  assert.equal((await createProductReview(review())).success, true);
  assert.deepEqual(saved, { productId: "shirt", reviewerName: "Guest Customer", reviewerEmail: "guest@example.com", rating: 4, comment: "Comfortable and fits well.", visible: false });
});

test("invalid guest details, star ratings and comments are rejected before querying the database", async (t) => {
  replace(t, prisma.product, "findFirst", async () => { assert.fail("Invalid submissions must not query products"); });
  const invalidReviews: Record<string, string>[] = [{ name: " " }, { email: "invalid" }, { rating: "0" }, { rating: "6" }, { rating: "2.5" }, { comment: "tiny" }, { productId: "" }];
  for (const overrides of invalidReviews) {
    assert.equal((await createProductReview(review(overrides))).success, false);
  }
});

test("unavailable products cannot receive guest reviews", async (t) => {
  replace(t, prisma.product, "findFirst", async () => null);
  replace(t, prisma.productReview, "create", async () => { assert.fail("Unavailable products must not receive reviews"); });
  assert.match((await createProductReview(review())).message, /no longer available/);
});

test("duplicate email and product submissions return a useful error", async (t) => {
  replace(t, prisma.product, "findFirst", async () => ({ id: "shirt" }));
  replace(t, prisma.productReview, "create", async () => { throw new Prisma.PrismaClientKnownRequestError("Duplicate review", { code: "P2002", clientVersion: "6.19.3" }); });
  const result = await createProductReview(review());
  assert.equal(result.success, false);
  assert.match(result.message, /already been submitted/);
});
