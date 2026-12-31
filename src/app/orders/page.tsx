"use client";

import React from "react";
import Link from "next/link";
import { Check, Package, RefreshCw, Lock, Instagram } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { IG_DM_URL } from "@/lib/orderService";
import { useStore } from "@/components/StoreProvider";

type StageKey =
  | "order_placed"
  | "order_confirmed"
  | "order_ready"
  | "out_for_delivery"
  | "delivered";

const ORDER_STAGES: { key: StageKey; label: string; short: string }[] = [
  { key: "order_placed", label: "Order Placed", short: "Placed" },
  { key: "order_confirmed", label: "Order Confirmed", short: "Confirmed" },
  { key: "order_ready", label: "Order Ready", short: "Ready" },
  { key: "out_for_delivery", label: "Out for Delivery", short: "Out" },
  { key: "delivered", label: "Delivered", short: "Delivered" },
];

interface MyOrderRow {
  id: string;
  order_code: string;
  customer_name: string;
  address: string;
  note: string;
  subtotal: number;
  total_amount: number;
  payment_status: "pending_verification" | "paid" | "cancelled";
  fulfillment_status: StageKey;
  dispatch_date: string | null;
  xp_awarded: number;
  created_at: string;
  order_items?: {
    id: string;
    title_snapshot: string;
    variant: string;
    quantity: number;
    unit_price_snapshot: number;
    image_url_snapshot: string;
  }[];
}

function stageIndex(status: string): number {
  const idx = ORDER_STAGES.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function MyOrdersPage() {
  const { user, authLoading, signInWithGoogle } = useStore();
  const [orders, setOrders] = React.useState<MyOrderRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadOrders = React.useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await sb
      .from("orders")
      .select(
        "id, order_code, customer_name, address, note, subtotal, total_amount, payment_status, fulfillment_status, dispatch_date, xp_awarded, created_at, order_items(id, title_snapshot, variant, quantity, unit_price_snapshot, image_url_snapshot)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      setOrders(data as MyOrderRow[]);
    }
    setLoading(false);
  }, [user?.id]);

  React.useEffect(() => {
    loadOrders();
    const timer = window.setInterval(loadOrders, 30000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center font-mono text-xs text-muted uppercase tracking-[0.2em]">
        LOADING...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center">
        <div className="border border-wire bg-surface p-8 sm:p-12 space-y-5">
          <Lock className="w-8 h-8 text-stamp mx-auto" />
          <span className="stamp-solid">TRACKING</span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
            MY ORDERS
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Sign in with Google to track your live order progress from{" "}
            <strong className="text-bone">Order Placed</strong> to{" "}
            <strong className="text-bone">Delivered</strong>.
          </p>
          <button
            onClick={signInWithGoogle}
            className="btn-fluid w-full py-3.5 bg-bone text-ink font-mono text-xs font-bold tracking-[0.16em] uppercase hover:bg-stamp hover:text-bone"
          >
            CONTINUE WITH GOOGLE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-wire">
        <div>
          <span className="stamp-solid mb-2 inline-flex items-center gap-1.5">
            <Package className="w-3 h-3" /> LIVE TRACKER
          </span>
          <h1 className="font-display text-4xl sm:text-6xl tracking-wide uppercase leading-none">
            MY ORDERS
          </h1>
          <p className="text-xs font-mono text-muted mt-2">
            Auto-updates every 30s directly from TARQROOM.
          </p>
        </div>

        <button
          onClick={loadOrders}
          className="border border-wire bg-surface p-3 text-bone hover:border-stamp hover:text-stamp transition-colors shrink-0"
          title="Refresh orders"
          aria-label="Refresh orders"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div className="border border-wire bg-surface py-16 text-center font-mono text-xs text-muted uppercase tracking-[0.18em]">
          LOADING YOUR ORDERS...
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-wire bg-surface py-16 px-6 text-center space-y-4">
          <div className="stamp-badge">NO ORDERS YET</div>
          <p className="text-sm text-muted max-w-sm mx-auto">
            Once you place an order, you&rsquo;ll see its live 5-step tracking
            bar right here.
          </p>
          <Link
            href="/shop"
            className="inline-block bg-stamp text-bone px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase hover:bg-stampDark"
          >
            BROWSE ARCHIVE
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentIdx = stageIndex(order.fulfillment_status);
            const pct = (currentIdx / (ORDER_STAGES.length - 1)) * 100;
            const isPaid = order.payment_status === "paid";

            return (
              <div
                key={order.id}
                className="border border-wire bg-surface overflow-hidden"
              >
                {/* Header strip */}
                <div className="px-4 sm:px-6 py-4 bg-ink border-b border-wire flex flex-wrap items-center justify-between gap-3 font-mono">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <div>
                      <div className="text-[9px] text-muted uppercase">ORDER CODE</div>
                      <div className="text-base sm:text-lg font-bold text-bone tracking-[0.12em]">
                        {order.order_code}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-muted uppercase">PLACED</div>
                      <div className="text-[11px] text-bone/85">
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-muted uppercase">TOTAL</div>
                      <div className="text-xs text-stamp font-bold">
                        Your Total is ₹{order.total_amount}
                      </div>
                    </div>
                    {order.dispatch_date && (
                      <div>
                        <div className="text-[9px] text-muted uppercase">DISPATCH</div>
                        <div className="text-[11px] text-emerald-400 font-bold">
                          {order.dispatch_date}
                        </div>
                      </div>
                    )}
                  </div>

                  <span
                    className={`px-2.5 py-1 border text-[10px] font-bold uppercase ${
                      isPaid
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                        : "border-stamp/70 bg-stamp/10 text-stamp"
                    }`}
                  >
                    {isPaid ? "PAID" : "PENDING PAYMENT"}
                  </span>
                </div>

                {/* Amazon-style 5-Step Progress Bar */}
                <div className="px-4 sm:px-6 py-6 sm:py-8 border-b border-wire/70">
                  <div className="relative">
                    {/* Track background line */}
                    <div className="absolute top-3.5 left-3 right-3 h-1 bg-wire" />
                    {/* Active progress line */}
                    <div
                      className={`absolute top-3.5 left-3 h-1 transition-all duration-700 ease-out ${
                        order.fulfillment_status === "delivered"
                          ? "bg-emerald-500"
                          : "bg-stamp"
                      }`}
                      style={{ width: `calc(${pct}% - ${pct > 0 ? 12 : 0}px)` }}
                    />

                    <div className="relative grid grid-cols-5 gap-1">
                      {ORDER_STAGES.map((stage, idx) => {
                        const done = idx <= currentIdx;
                        const active = idx === currentIdx;
                        const allDone = order.fulfillment_status === "delivered";

                        return (
                          <div
                            key={stage.key}
                            className="flex flex-col items-center text-center gap-2"
                          >
                            <div
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                                done
                                  ? allDone
                                    ? "bg-emerald-500 border-emerald-400 text-ink"
                                    : "bg-stamp border-stamp text-bone"
                                  : "bg-ink border-wire text-muted"
                              } ${
                                active && !allDone
                                  ? "shadow-[0_0_16px_rgba(217,43,43,0.7)] scale-110"
                                  : ""
                              }`}
                            >
                              {done ? (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              ) : (
                                <span className="font-mono text-[10px]">
                                  {idx + 1}
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-mono text-[8px] sm:text-[10px] tracking-[0.04em] sm:tracking-[0.08em] uppercase leading-tight ${
                                done ? "text-bone font-bold" : "text-muted"
                              }`}
                            >
                              <span className="sm:hidden">{stage.short}</span>
                              <span className="hidden sm:inline">{stage.label}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {!isPaid && (
                    <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-stamp/40 bg-stamp/5 p-3 font-mono text-[10px]">
                      <span className="text-bone/85">
                        Awaiting payment verification via Instagram DM (@tarqroom).
                      </span>
                      <a
                        href={IG_DM_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 bg-stamp text-bone px-3 py-1.5 font-bold uppercase inline-flex items-center justify-center gap-1.5 hover:bg-stampDark"
                      >
                        <Instagram className="w-3 h-3" /> OPEN IG DM
                      </a>
                    </div>
                  )}
                </div>

                {/* Ordered Items & Delivery Address */}
                <div className="px-4 sm:px-6 py-4 space-y-3">
                  <div className="space-y-2">
                    {(order.order_items ?? []).map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between gap-3 font-mono text-[11px] border-b border-wire/50 pb-2 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="text-bone font-bold truncate">
                            {it.title_snapshot}
                          </div>
                          <div className="text-[10px] text-muted">
                            {it.variant} × {it.quantity}
                          </div>
                        </div>
                        <div className="text-bone shrink-0">
                          ₹{it.unit_price_snapshot * it.quantity}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-wire/70 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-muted">
                    <span className="truncate">
                      DELIVERY: <strong className="text-bone/85">{order.address}</strong>
                    </span>
                    {order.xp_awarded > 0 && (
                      <span className="text-emerald-400 font-bold">
                        +{order.xp_awarded} XP EARNED
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
