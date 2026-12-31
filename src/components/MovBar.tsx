"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { MIN_ORDER_AMOUNT } from "@/lib/catalog";
import { useStore } from "./StoreProvider";

/**
 * Sticky bottom XP-style MOQ / Minimum Order Value bar (₹249 without delivery).
 * Appears automatically whenever at least one item is in the cart.
 */
export function MovBar() {
  const pathname = usePathname();
  const { cart, subtotal } = useStore();

  if (cart.length === 0 || pathname === "/checkout" || pathname === "/admin") {
    return null;
  }

  const remaining = Math.max(0, MIN_ORDER_AMOUNT - subtotal);
  const pct = Math.min(100, Math.round((subtotal / MIN_ORDER_AMOUNT) * 100));
  const unlocked = remaining === 0;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-ink/95 backdrop-blur-md border-t border-wire shadow-[0_-10px_30px_rgba(0,0,0,0.65)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.12em] uppercase">
            <span className={unlocked ? "text-emerald-400 font-bold" : "text-bone font-bold"}>
              {unlocked
                ? "MOV UNLOCKED — READY TO ORDER"
                : `ADD ₹${remaining} MORE TO UNLOCK CHECKOUT`}
            </span>
            <span className="text-muted shrink-0">
              ₹{subtotal} / ₹{MIN_ORDER_AMOUNT}
            </span>
          </div>

          <div className="relative h-2 w-full bg-surface border border-wire overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ease-out ${
                unlocked
                  ? "bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                  : "bg-gradient-to-r from-[#b01f1f] via-[#d92b2b] to-[#ff5e5e]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <Link
          href={unlocked ? "/checkout" : "/shop"}
          className={`btn-fluid shrink-0 px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 ${
            unlocked
              ? "bg-stamp text-bone hover:bg-stampDark"
              : "bg-surface text-bone border border-wire hover:border-bone"
          }`}
        >
          {unlocked ? (
            <>
              PROCEED TO PAYMENT <ArrowRight className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              <Lock className="w-3 h-3 text-stamp" /> MIN ₹{MIN_ORDER_AMOUNT}
            </>
          )}
        </Link>
      </div>
    </div>
  );
}
