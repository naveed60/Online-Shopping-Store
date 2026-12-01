"use client";

import { useState, useTransition } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { updateOrderTracking } from "@/app/(store)/admin/actions";

const statuses = [
  ["READY_TO_DELIVER", "Ready to deliver"],
  ["SENT_TO_DELIVERY_OFFICE", "Sent to delivery office"],
  ["SHIPPING_ON_THE_WAY", "Shipping on the way"],
] as const;

export function OrderTrackingSelect({ orderId, initialStatus }: { orderId: string; initialStatus: string | null }) {
  const [status, setStatus] = useState(initialStatus ?? "");
  const [saved, setSaved] = useState(Boolean(initialStatus));
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function update(nextStatus: string) {
    const previousStatus = status;
    setStatus(nextStatus);
    setSaved(false);
    setError(false);

    const formData = new FormData();
    formData.set("id", orderId);
    formData.set("trackingStatus", nextStatus);

    startTransition(async () => {
      try {
        await updateOrderTracking(formData);
        setSaved(true);
      } catch {
        setStatus(previousStatus);
        setError(true);
      }
    });
  }

  return (
    <div className="min-w-56 space-y-2">
      <select
        aria-label="Delivery tracking status"
        value={status}
        onChange={(event) => update(event.target.value)}
        disabled={pending}
        className="w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] px-3 py-2.5 text-xs shadow-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:opacity-70"
      >
        <option value="" disabled>Select delivery status</option>
        {statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select>
      <p aria-live="polite" className={`flex min-h-4 items-center gap-1.5 text-[11px] ${error ? "text-rose-600" : "text-[var(--admin-text-soft)]"}`}>
        {pending ? <><LoaderCircle size={12} className="animate-spin" /> Updating tracking…</> : error ? "Could not update. Try again." : saved ? <><Check size={12} className="text-emerald-700" /> Tracking updated</> : "Choose a delivery stage"}
      </p>
    </div>
  );
}
