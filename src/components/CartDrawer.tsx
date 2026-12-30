"use client";

import React from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ArrowRight } from "lucide-react";
import {
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  MIN_ORDER_AMOUNT,
} from "@/lib/catalog";
import { useStore } from "./StoreProvider";
import { ArchiveArtwork } from "./ArchiveArtwork";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQty,
    removeFromCart,
    subtotal,
  } = useStore();

  if (!cartOpen) return null;

  const remainingForMin = Math.max(0, MIN_ORDER_AMOUNT - subtotal);
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const shipping =
    subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div
        className="flex-1 bg-black/70 backdrop-blur-[2px] backdrop-in"
        onClick={() => setCartOpen(false)}
      />
      <aside className="w-full max-w-md bg-ink border-l border-wire h-full flex flex-col shadow-2xl drawer-in">
        <div className="px-5 py-4 border-b border-wire flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wide text-bone leading-none">
              YOUR BAG
            </div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-muted mt-1">
              {cart.reduce((s, c) => s + c.qty, 0)} ITEM(S) RESERVED
            </div>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="p-2 border border-wire text-bone hover:border-stamp hover:text-stamp transition-colors"
            aria-label="Close bag"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shipping / minimum order progress */}
        <div className="px-5 py-3 bg-surface border-b border-wire space-y-2">
          <div className="flex justify-between font-mono text-[10px] tracking-[0.12em] uppercase">
            {remainingForMin > 0 ? (
              <span className="text-stamp">
                ADD ₹{remainingForMin} MORE TO DISPATCH
              </span>
            ) : remainingForFreeShip > 0 ? (
              <span className="text-bone">
                ₹{remainingForFreeShip} AWAY FROM FREE SHIPPING
              </span>
            ) : (
              <span className="text-bone">FREE PAN-INDIA SHIPPING UNLOCKED</span>
            )}
            <span className="text-muted">₹{FREE_SHIPPING_THRESHOLD}</span>
          </div>
          <div className="h-1 w-full bg-wire overflow-hidden">
            <div
              className="h-full bg-stamp transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
              <div className="stamp-badge">EMPTY ARCHIVE</div>
              <p className="text-sm text-muted max-w-xs">
                Your bag is empty. Start with Issue 01 or build your own 9-frame Polaroid roll.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="bg-bone text-ink px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase hover:bg-stamp hover:text-bone transition-colors"
              >
                BROWSE ARCHIVE
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 pb-4 border-b border-wire/70"
              >
                <div className="w-20 h-24 bg-bone p-1.5 pb-4 shrink-0">
                  <ArchiveArtwork
                    variant={item.art}
                    code={item.code}
                    imageUrl={item.imageUrl}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="font-mono text-[11px] font-bold tracking-[0.08em] text-bone hover:text-stamp truncate"
                      >
                        {item.title}
                      </Link>
                      <button
                        onClick={() => removeFromCart(item.key)}
                        className="text-muted hover:text-stamp"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-mono text-[10px] text-muted mt-0.5">
                      {item.variantLabel}
                    </div>
                    {item.giftNote && (
                      <div className="font-mono text-[9px] text-kraft mt-1 truncate">
                        NOTE: “{item.giftNote}”
                      </div>
                    )}
                    {item.customMeta && (
                      <div className="font-mono text-[9px] text-stamp mt-0.5">
                        {item.customMeta}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-wire">
                      <button
                        onClick={() => updateQty(item.key, -1)}
                        className="px-2 py-1 text-bone hover:bg-concrete"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 font-mono text-[11px]">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.key, 1)}
                        className="px-2 py-1 text-bone hover:bg-concrete"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono text-xs text-bone">
                      ₹{item.unitPrice * item.qty}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer totals */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-wire bg-surface space-y-3">
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between text-muted">
                <span>SUBTOTAL</span>
                <span className="text-bone">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>PAN-INDIA SHIPPING</span>
                <span className="text-bone">
                  {shipping === 0 ? "FREE" : `₹${shipping}`}
                </span>
              </div>
              <div className="flex justify-between text-bone font-bold text-xs pt-2 border-t border-wire">
                <span>TOTAL</span>
                <span>₹{subtotal + shipping}</span>
              </div>
            </div>

            {remainingForMin > 0 ? (
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="w-full py-3 bg-concrete text-bone border border-wire font-mono text-[11px] tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:border-stamp"
              >
                ADD ₹{remainingForMin} MORE (MIN ₹{MIN_ORDER_AMOUNT})
              </Link>
            ) : (
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="w-full py-3 bg-stamp text-bone font-mono text-[11px] font-bold tracking-[0.18em] uppercase flex items-center justify-center gap-2 hover:bg-stampDark transition-colors"
              >
                PROCEED TO CHECKOUT <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
