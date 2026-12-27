"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Mail, ArrowRight } from "lucide-react";
import {
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  MIN_ORDER_AMOUNT,
} from "@/lib/catalog";
import { triggerRazorpayCheckout } from "@/lib/razorpay";
import { sendAutomatedEmail } from "@/lib/emailjs";
import { useStore } from "@/components/StoreProvider";

export default function CheckoutPage() {
  const { cart, subtotal, clearCart, addOrder, user, setAuthOpen, notify } =
    useStore();

  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [phone, setPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateName, setStateName] = React.useState("");
  const [pinCode, setPinCode] = React.useState("");
  const [processing, setProcessing] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState<{
    orderId: string;
    paymentId: string;
    email: string;
    total: number;
  } | null>(null);

  React.useEffect(() => {
    if (user) {
      if (!name) setName(user.name);
      if (!email) setEmail(user.email);
    }
  }, [user, name, email]);

  const shipping =
    subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = subtotal + shipping;
  const belowMin = subtotal < MIN_ORDER_AMOUNT;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (belowMin || cart.length === 0) return;

    setProcessing(true);
    const payment = await triggerRazorpayCheckout(total);
    if (!payment.success) {
      notify("PAYMENT FAILED — TRY AGAIN", "stamp");
      setProcessing(false);
      return;
    }

    const orderId = `TRQ-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.floor(
      100 + Math.random() * 900
    )}`;
    const itemsSummary = cart
      .map((c) => `${c.title} (${c.variantLabel}${c.qty > 1 ? ` × ${c.qty}` : ""})`)
      .join(", ");

    addOrder({
      id: orderId,
      createdAt: new Date().toLocaleString("en-IN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      customerName: name,
      customerEmail: email,
      phone,
      city,
      state: stateName,
      pinCode,
      itemsSummary,
      itemCount: cart.reduce((s, c) => s + c.qty, 0),
      total,
      status: "CONFIRMED",
      paymentId: payment.paymentId,
    });

    await sendAutomatedEmail({
      to: email,
      subject: `ORDER ${orderId} CONFIRMED — TARQROOM ARCHIVE`,
      template: "ORDER_CONFIRMATION",
      body: `We received your order (${itemsSummary}). Total: ₹${total}.`,
    });

    clearCart();
    setProcessing(false);
    setConfirmed({ orderId, paymentId: payment.paymentId, email, total });
    notify(`ORDER ${orderId} CONFIRMED!`, "stamp");
  };

  if (confirmed) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-6">
        <CheckCircle2 className="w-12 h-12 text-stamp mx-auto" />
        <span className="stamp-solid">ORDER CONFIRMED</span>
        <h1 className="font-display text-5xl tracking-wide uppercase">
          SEALED INTO THE QUEUE.
        </h1>
        <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
          Order <strong className="text-bone">{confirmed.orderId}</strong> has been
          saved to your Founder Admin Console. An automated EmailJS confirmation
          preview was triggered for <strong className="text-bone">{confirmed.email}</strong>.
        </p>
        <div className="border border-wire bg-surface p-5 font-mono text-[11px] text-left space-y-2 max-w-md mx-auto">
          <div className="flex justify-between">
            <span className="text-muted">ORDER ID</span>
            <span className="text-bone">{confirmed.orderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">PAYMENT ID (MOCK)</span>
            <span className="text-bone">{confirmed.paymentId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">AMOUNT PAID</span>
            <span className="text-stamp font-bold">₹{confirmed.total}</span>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-wire text-[10px] text-muted">
            <Mail className="w-3.5 h-3.5 text-stamp" />
            DISPATCH ALERTS WILL FIRE WHEN MARKED SHIPPED IN /ADMIN
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/admin"
            className="bg-stamp text-bone px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase"
          >
            VIEW IN ADMIN CONSOLE
          </Link>
          <Link
            href="/shop"
            className="border border-wire text-bone px-6 py-3 font-mono text-xs tracking-[0.16em] uppercase hover:border-bone"
          >
            CONTINUE BROWSING
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="pb-8 border-b border-wire flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="stamp-badge mb-3">PAN-INDIA DISPATCH</span>
          <h1 className="font-display text-5xl tracking-wide uppercase leading-none">
            CHECKOUT
          </h1>
        </div>
        {!user && (
          <button
            onClick={() => setAuthOpen(true)}
            className="border border-wire px-4 py-2 font-mono text-[10px] tracking-[0.14em] uppercase text-bone hover:border-stamp"
          >
            SIGN IN WITH GOOGLE (OPTIONAL)
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="stamp-badge">BAG IS EMPTY</div>
          <p className="text-sm text-muted">Add a Polaroid issue or custom roll first.</p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-bone text-ink px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase"
          >
            OPEN ARCHIVE <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handlePay}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10"
        >
          {/* Shipping details */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-2xl tracking-wide uppercase">
              DELIVERY ADDRESS
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                  FULL NAME
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                  PHONE (10 DIGITS)
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                EMAIL (FOR ORDER &amp; TRACKING UPDATES)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                STREET ADDRESS / HOUSE / FLAT
              </label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                  CITY
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                  STATE
                </label>
                <input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                  PIN CODE
                </label>
                <input
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="110001"
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-5">
            <div className="border border-wire bg-surface p-6 space-y-5 sticky top-24">
              <h2 className="font-display text-2xl tracking-wide uppercase">
                ORDER SUMMARY
              </h2>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex justify-between gap-3 text-xs border-b border-wire/60 pb-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-bone truncate">
                        {item.title} × {item.qty}
                      </div>
                      <div className="font-mono text-[10px] text-muted">
                        {item.variantLabel}
                      </div>
                    </div>
                    <span className="font-mono text-bone shrink-0">
                      ₹{item.unitPrice * item.qty}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 font-mono text-[11px]">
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
                <div className="flex justify-between text-sm text-bone font-bold pt-2 border-t border-wire">
                  <span>TOTAL</span>
                  <span>₹{total}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing || belowMin}
                className="w-full py-3.5 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.18em] uppercase hover:bg-stampDark transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" />
                {processing
                  ? "PROCESSING PAYMENT..."
                  : belowMin
                  ? `MIN ORDER ₹${MIN_ORDER_AMOUNT}`
                  : `PAY ₹${total} VIA RAZORPAY (DEMO)`}
              </button>

              <p className="font-mono text-[9px] tracking-[0.12em] text-muted text-center uppercase">
                UPI · GPAY · PHONEPE · CARDS · EMAILJS AUTO-RECEIPT READY
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
