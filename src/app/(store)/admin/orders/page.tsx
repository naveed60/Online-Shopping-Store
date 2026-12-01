import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatMinorPkr } from "@/lib/utils";
import { OrderTrackingSelect } from "@/components/admin/order-tracking-select";
import { cancelCashOnDeliveryOrder, fulfillOrder } from "../actions";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const requestedPage = Number((await searchParams).page);
  const safeRequestedPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const totalOrders = await prisma.order.count();
  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));
  const page = Math.min(safeRequestedPage, totalPages);
  const orders = await prisma.order.findMany({
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      orderNumber: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      shippingAddress: true,
      items: { select: { id: true, name: true, color: true, size: true, sku: true, quantity: true, lineTotalMinor: true } },
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      trackingStatus: true,
      totalMinor: true,
      createdAt: true,
    },
  });

  return (
    <div>
      <p className="text-sm text-[var(--admin-text-soft)]">Customer purchases and payment status</p>
      <h1 className="mt-1 font-serif text-5xl">Orders</h1>
      <div className="mt-8 overflow-x-auto rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--admin-border)] text-xs uppercase text-[var(--admin-text-soft)]">
            <tr>{["#", "Order", "Customer", "Date", "Order status", "Delivery tracking", "Payment method", "Payment", "Total", "Action"].map((label) => <th className="px-5 py-4" key={label}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {orders.map((order, index) => {
              const pendingCod = order.paymentMethod === "CASH_ON_DELIVERY" && order.status === "PENDING" && order.paymentStatus === "PENDING";
              const paid = order.status === "PAID" && order.paymentStatus === "PAID";
              const canTrack = order.status !== "CANCELLED" && (order.paymentStatus === "PAID" || pendingCod);
              return (
                <tr key={order.id} className="border-b border-[var(--admin-border)]">
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-[var(--admin-text-soft)]">{(page - 1) * PAGE_SIZE + index + 1}</td>
                  <td className="px-5 py-4 font-semibold">{order.orderNumber}</td>
                  <td className="px-5 py-4">
                    {order.customerName || order.customerEmail || "—"}
                    <details className="mt-2 text-xs">
                      <summary className="cursor-pointer">Order details</summary>
                      <div className="mt-2 space-y-2">
                        <p>{order.customerEmail}</p><p>{order.customerPhone}</p><p>{deliveryAddress(order.shippingAddress)}</p>
                        <ul>{order.items.map((item) => <li key={item.id}>{[item.name || "Product", item.color, item.size, item.sku].filter(Boolean).join(" / ")} × {item.quantity}{item.lineTotalMinor !== null && ` · ${formatMinorPkr(item.lineTotalMinor)}`}</li>)}</ul>
                      </div>
                    </details>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">{order.createdAt.toISOString().slice(0, 10)}</td>
                  <td className="px-5 py-4">{order.status}</td>
                  <td className="px-5 py-4">
                    {canTrack ? (
                      <OrderTrackingSelect orderId={order.id} initialStatus={order.trackingStatus} />
                    ) : order.trackingStatus ? trackingLabel(order.trackingStatus) : "—"}
                  </td>
                  <td className="px-5 py-4">{order.paymentMethod === "CASH_ON_DELIVERY" ? "Cash on delivery" : "Safepay"}</td>
                  <td className="px-5 py-4">{order.paymentStatus}</td>
                  <td className="whitespace-nowrap px-5 py-4">{formatMinorPkr(order.totalMinor)}</td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {pendingCod ? (
                      <div className="flex flex-col gap-2">
                        <form action={fulfillOrder}><input type="hidden" name="id" value={order.id} /><button className="rounded-full border border-[var(--admin-border)] px-4 py-2 text-xs font-semibold">Mark collected &amp; fulfilled</button></form>
                        <form action={cancelCashOnDeliveryOrder}><input type="hidden" name="id" value={order.id} /><button className="rounded-full border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700">Cancel COD order</button></form>
                      </div>
                    ) : paid ? (
                      <form action={fulfillOrder}><input type="hidden" name="id" value={order.id} /><button className="rounded-full border border-[var(--admin-border)] px-4 py-2 text-xs font-semibold">Mark fulfilled</button></form>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!orders.length && <p className="p-6 text-sm text-[var(--admin-text-soft)]">No orders yet.</p>}
        {totalOrders > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--admin-border)] px-5 py-4">
            <p className="text-sm text-[var(--admin-text-soft)]" aria-live="polite">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalOrders)} of {totalOrders} orders
            </p>
            <nav aria-label="Order pages" className="flex items-center gap-2">
              <Link
                href={`/admin/orders?page=${Math.max(1, page - 1)}`}
                aria-disabled={page <= 1}
                tabIndex={page <= 1 ? -1 : undefined}
                className={`rounded-full border border-[var(--admin-border)] px-4 py-2 text-xs font-semibold ${page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-[var(--admin-bg-soft)]"}`}
              >Previous</Link>
              <span className="min-w-24 text-center text-sm text-[var(--admin-text-soft)]" aria-current="page">Page {page} of {totalPages}</span>
              <Link
                href={`/admin/orders?page=${Math.min(totalPages, page + 1)}`}
                aria-disabled={page >= totalPages}
                tabIndex={page >= totalPages ? -1 : undefined}
                className={`rounded-full border border-[var(--admin-border)] px-4 py-2 text-xs font-semibold ${page >= totalPages ? "pointer-events-none opacity-50" : "hover:bg-[var(--admin-bg-soft)]"}`}
              >Next</Link>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}

function trackingLabel(status: string): string {
  return ({
    READY_TO_DELIVER: "Ready to deliver",
    SENT_TO_DELIVERY_OFFICE: "Sent to delivery office",
    SHIPPING_ON_THE_WAY: "Shipping on the way",
  } as Record<string, string>)[status] ?? status;
}

function deliveryAddress(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const address = value as Record<string, unknown>;
  return ["line1", "line2", "city", "province", "postalCode", "country"]
    .map((key) => address[key])
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
}
