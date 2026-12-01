"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { PyramidLoader } from "@/components/ui/pyramid-loader";
import { formatPrice, formatMinorPkr } from "@/lib/utils";

type PaymentMethod = "SAFEPAY" | "CASH_ON_DELIVERY";
type CheckoutResponse = {
  checkoutUrl?: string;
  paymentMethod?: PaymentMethod;
  orderId?: string;
  orderNumber?: string;
  totalMinor?: number;
  items?: Array<{ name: string; quantity: number; lineTotalMinor: number }>;
  message?: string;
  code?: string;
};
type PlacedOrder = {
  orderId: string;
  orderNumber: string;
  totalMinor: number;
  items: Array<{ name: string; quantity: number; lineTotalMinor: number }>;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
};

export function CheckoutClient({ customerName, customerEmail }: { customerName: string; customerEmail: string }) {
  const { items, total, clearCart } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("SAFEPAY");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [quote, setQuote] = useState<{ code: string; cart: string; discountMinor: number; totalMinor: number } | null>(null);
  const [quoting, setQuoting] = useState(false);
  const cartSignature = JSON.stringify(items.map((item) => [item.id, item.quantity]));
  const validQuote = quote && quote.code === couponCode.trim().toUpperCase() && quote.cart === cartSignature ? quote : null;
  const idempotencyKey = useRef<string | null>(null);

  async function applyCoupon() {
    setError(null); setQuote(null); setQuoting(true);
    try {
      const code = couponCode.trim().toUpperCase();
      const response = await fetch("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, items: items.map((item) => ({ productId: item.productId, variantId: item.variantId, quantity: item.quantity })) }) });
      const body = await response.json();
      if (!response.ok) { setError(body.message || "Unable to apply coupon."); return; }
      setQuote({ code, cart: cartSignature, discountMinor: body.discountMinor, totalMinor: body.totalMinor });
    } catch { setError("Unable to apply coupon. Please try again."); }
    finally { setQuoting(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length || isSubmitting) {
      return;
    }
    if (couponCode.trim() && !validQuote) {
      setError("Apply the coupon to this cart before continuing.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const key = idempotencyKey.current ?? crypto.randomUUID();
    idempotencyKey.current = key;
    setError(null);
    setIsSubmitting(true);

    const payload = {
      idempotencyKey: key,
      customerEmail: String(form.get("customerEmail") ?? "").trim(),
      customerName: String(form.get("customerName") ?? "").trim(),
      customerPhone: String(form.get("customerPhone") ?? "").trim(),
      paymentMethod,
      couponCode: couponCode.trim() || undefined,
      shippingAddress: {
        line1: String(form.get("line1") ?? "").trim(),
        line2: String(form.get("line2") ?? "").trim() || undefined,
        city: String(form.get("city") ?? "").trim(),
        province: String(form.get("province") ?? "").trim() || undefined,
        postalCode: String(form.get("postalCode") ?? "").trim() || undefined,
        country: "PK" as const,
      },
      items: items.map((item) => ({ productId: item.productId, variantId: item.variantId, quantity: item.quantity })),
    };

    try {
      const response = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as CheckoutResponse | null;
      if (!response.ok || !body) {
        const message = body?.message ?? "Unable to start checkout. Please try again.";
        setError(message);
        if (body?.code !== "SAFEPAY_RECONCILIATION_REQUIRED" && body?.code !== "CHECKOUT_RECONCILING") {
          idempotencyKey.current = null;
        }
        return;
      }

      if (paymentMethod === "CASH_ON_DELIVERY") {
        if (!body.orderId || !body.orderNumber || typeof body.totalMinor !== "number" || !Array.isArray(body.items)) {
          setError("Your order could not be confirmed. Please contact support before submitting again.");
          return;
        }
        setPlacedOrder({
          orderId: body.orderId,
          orderNumber: body.orderNumber,
          totalMinor: body.totalMinor,
          items: body.items,
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          deliveryAddress: [payload.shippingAddress.line1, payload.shippingAddress.line2, payload.shippingAddress.city, payload.shippingAddress.province, payload.shippingAddress.postalCode, "Pakistan"].filter(Boolean).join(", "),
        });
        clearCart();
        return;
      }

      if (!body.checkoutUrl) {
        setError(body.message ?? "Unable to start checkout. Please try again.");
        idempotencyKey.current = null;
        return;
      }

      window.location.assign(body.checkoutUrl);
    } catch {
      setError("Your connection was interrupted. Please try again.");
      // Reuse the key after an interrupted response to avoid duplicate orders.
    } finally {
      setIsSubmitting(false);
    }
  }

  if (placedOrder) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center px-6 py-12">
        <section role="status" aria-live="polite" className="w-full rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-5 text-center text-2xl font-semibold text-zinc-900">Your order is placed!</h1>
          <p className="mt-3 text-center text-sm leading-6 text-zinc-600">Your order is saved. Pay in cash when it is delivered. We’ll send these details to {placedOrder.customerEmail}.</p>
          <div className="mt-6 rounded-2xl bg-zinc-50 p-5 text-sm">
            <div className="flex justify-between gap-4"><span className="text-zinc-500">Order number</span><span className="font-semibold text-zinc-900">{placedOrder.orderNumber}</span></div>
            <div className="mt-3 flex justify-between gap-4"><span className="text-zinc-500">Payment</span><span className="font-semibold text-zinc-900">Cash on delivery</span></div>
            <div className="mt-3 flex justify-between gap-4"><span className="text-zinc-500">Cash due on delivery</span><span className="font-semibold text-zinc-900">{formatMinorPkr(placedOrder.totalMinor)}</span></div>
            <div className="mt-4 border-t border-zinc-200 pt-4"><p className="font-semibold text-zinc-800">Items</p><ul className="mt-2 space-y-2">{placedOrder.items.map((item, index) => <li key={`${item.name}-${index}`} className="flex justify-between gap-4 text-zinc-600"><span>{item.name} × {item.quantity}</span><span className="shrink-0">{formatMinorPkr(item.lineTotalMinor)}</span></li>)}</ul></div>
            <div className="mt-4 border-t border-zinc-200 pt-4"><p className="font-semibold text-zinc-800">Delivery to</p><p className="mt-1 text-zinc-600">{placedOrder.customerName} · {placedOrder.customerPhone}</p><p className="mt-1 text-zinc-600">{placedOrder.deliveryAddress}</p></div>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link href="/info/track-order" className="inline-flex w-full justify-center rounded-xl border border-zinc-300 px-5 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50">Track your order</Link>
            <Link href="/" className="inline-flex w-full justify-center rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700">Continue shopping</Link>
          </div>
        </section>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-semibold text-zinc-900">Your cart is empty</h1>
        <p className="mt-3 text-zinc-500">Add products before starting checkout.</p>
        <Link href="/" className="mt-6 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white">
          Continue shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 md:px-8">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white">
          <LockKeyhole className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-zinc-900">Secure checkout</p>
          <p className="text-xs text-zinc-500">Choose a payment method for your order.</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={submit} className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
          <h1 className="text-2xl font-semibold text-zinc-900">Delivery details</h1>
          <p className="mt-2 text-sm text-zinc-500">We use this information to prepare and deliver your order.</p>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="customerName" defaultValue={customerName} required className="sm:col-span-2" />
            <Field label="Email address" name="customerEmail" type="email" defaultValue={customerEmail} required className="sm:col-span-2" />
            <Field label="Phone number" name="customerPhone" placeholder="+923001234567" required />
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5">
              <p className="text-xs font-medium text-zinc-500">Country</p>
              <p className="mt-1 text-sm font-medium text-zinc-800">Pakistan</p>
            </div>
            <Field label="Address" name="line1" required className="sm:col-span-2" />
            <Field label="Apartment, suite, etc. (optional)" name="line2" className="sm:col-span-2" />
            <Field label="City" name="city" required />
            <Field label="Province (optional)" name="province" />
            <Field label="Postal code (optional)" name="postalCode" />
          </div>

          <label htmlFor="coupon-code" className="mt-6 block text-sm font-medium text-zinc-700">Coupon code (optional)</label>
          <div className="mt-2 flex gap-2"><input id="coupon-code" value={couponCode} onChange={(event) => { setCouponCode(event.target.value); setQuote(null); }} maxLength={40} autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-zinc-200 px-3 py-3 uppercase outline-none focus:border-zinc-600" /><button type="button" disabled={!couponCode.trim() || quoting || isSubmitting} onClick={applyCoupon} className="rounded-xl border border-zinc-300 px-4 text-sm font-semibold disabled:opacity-50">{quoting ? "Checking…" : "Apply"}</button></div>
          {validQuote && <p role="status" className="mt-2 text-xs text-emerald-700">Coupon applied. The final amount is confirmed at checkout.</p>}
          <fieldset className="mt-7">
            <legend className="text-sm font-semibold text-zinc-800">Payment method</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(["SAFEPAY", "CASH_ON_DELIVERY"] as const).map((method) => (
                <label key={method} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === method ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 bg-white"}`}>
                  <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} disabled={isSubmitting} onChange={() => { setPaymentMethod(method); idempotencyKey.current = null; setError(null); }} className="mt-1 accent-zinc-900" />
                  <span><span className="block text-sm font-semibold text-zinc-900">{method === "SAFEPAY" ? "Pay online with Safepay" : "Cash on delivery"}</span><span className="mt-1 block text-xs leading-5 text-zinc-500">{method === "SAFEPAY" ? "Complete payment securely online." : "Place your order now and pay when it arrives."}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" className="mt-8 w-full gap-2" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? <PyramidLoader size="xs" className="shrink-0" /> : null}
            {isSubmitting
              ? paymentMethod === "CASH_ON_DELIVERY" ? "Placing your order…" : "Opening secure payment…"
              : paymentMethod === "CASH_ON_DELIVERY"
                ? `Place order · Pay ${validQuote ? formatMinorPkr(validQuote.totalMinor) : formatPrice(total)} on delivery`
                : validQuote ? `Pay ${formatMinorPkr(validQuote.totalMinor)} with Safepay` : `Pay ${formatPrice(total)} with Safepay`}
          </Button>
          <p className="mt-4 text-center text-xs leading-5 text-zinc-500">
            {paymentMethod === "CASH_ON_DELIVERY"
              ? "Your order will be saved immediately. Please have the total ready to pay in cash when it is delivered."
              : "You will be redirected to Safepay to complete your payment. Your order is confirmed only after we receive Safepay’s secure payment confirmation."}
          </p>
        </form>

        <aside className="h-fit rounded-3xl border border-zinc-200 bg-zinc-50 p-6">
          <h2 className="text-lg font-semibold text-zinc-900">Order summary</h2>
          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-zinc-800">{item.name}</p>
                  <p className="mt-1 text-zinc-500">{[item.color, item.size].filter(Boolean).join(" / ")}</p>
                  <p className="mt-1 text-zinc-500">Qty {item.quantity}</p>
                </div>
                <p className="shrink-0 font-medium text-zinc-800">{formatPrice(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>
          {validQuote && <div className="mt-6 flex justify-between border-t border-zinc-200 pt-5 text-sm text-emerald-700"><span>Discount</span><span>−{formatMinorPkr(validQuote.discountMinor)}</span></div>}
          <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-5 text-base font-semibold text-zinc-900"><span>Total</span><span>{validQuote ? formatMinorPkr(validQuote.totalMinor) : formatPrice(total)}</span></div>
          <Link href="/" className="mt-5 inline-block text-sm font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900">
            Edit cart
          </Link>
        </aside>
      </div>
    </main>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required = false,
  type = "text",
  className = "",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "email";
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-medium text-zinc-700">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900"
      />
    </label>
  );
}
