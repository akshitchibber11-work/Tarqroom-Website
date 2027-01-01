"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  Copy,
  Instagram,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { DELIVERY_ZONES, MIN_ORDER_AMOUNT } from "@/lib/catalog";
import {
  IG_DM_URL,
  submitOrderAndNotify,
  type FinalizedOrder,
} from "@/lib/orderService";
import { useStore } from "@/components/StoreProvider";

export default function CheckoutPage() {
  const {
    cart,
    products,
    subtotal,
    clearCart,
    user,
    profile,
    accessToken,
    signInWithGoogle,
    notify,
  } = useStore();

  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [igHandle, setIgHandle] = React.useState("");
  const [zone, setZone] = React.useState<string>(DELIVERY_ZONES[0]);
  const [address, setAddress] = React.useState("");
  const [note, setNote] = React.useState("");
  const [processing, setProcessing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [confirmed, setConfirmed] = React.useState<{
    order: FinalizedOrder;
    clipboardText: string;
  } | null>(null);

  React.useEffect(() => {
    if (user) {
      if (!name) setName(user.name);
      if (!email) setEmail(user.email);
    }
  }, [user, name, email]);

  const belowMin = subtotal < MIN_ORDER_AMOUNT;
  const deliveryFee = zone === "UPES, Bidholi" ? 0 : 40;

  // Live preview of The Council 15% discount (verified server-side in RPC)
  const isCouncil = profile?.special_role === "council";
  const { posterQty, polaroidQty } = React.useMemo(() => {
    let posters = 0;
    let polaroids = 0;
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      const raw = prod?.rawCategory;
      const v = item.variantLabel.toLowerCase();
      if (
        raw === "poster" ||
        raw === "poster_a4" ||
        raw === "poster_a3" ||
        raw === "poster_a5" ||
        prod?.category === "posters" ||
        v.includes("poster") ||
        /\ba[345]\b/.test(v)
      ) {
        posters += item.qty;
      } else if (
        raw === "polaroid" ||
        raw === "instant_film_polaroid" ||
        prod?.category === "polaroid-issues" ||
        prod?.category === "letter-gifting" ||
        item.productId === "custom-single" ||
        item.productId === "custom-roll" ||
        v.includes("polaroid")
      ) {
        polaroids += item.qty;
      }
    }
    return { posterQty: posters, polaroidQty: polaroids };
  }, [cart, products]);

  const councilEligible =
    isCouncil &&
    subtotal > 200 &&
    (posterQty >= 2 || (posterQty === 0 && polaroidQty > 0));
  const councilDiscount = councilEligible ? Math.round(subtotal * 0.15) : 0;
  const grandTotal = subtotal - councilDiscount + deliveryFee;

  const handleProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !accessToken) {
      notify("SIGN IN WITH GOOGLE TO ORDER", "stamp");
      return;
    }
    if (belowMin || cart.length === 0) return;

    setProcessing(true);
    setErrorMsg("");

    const CUSTOM_PRODUCT_UUID = "00000000-0000-4000-8000-000000000025";

    try {
      const result = await submitOrderAndNotify(
        {
          items: cart.map((item) => ({
            product_id:
              item.productId === "custom-single" || item.productId === "custom-roll"
                ? CUSTOM_PRODUCT_UUID
                : item.productId,
            quantity: item.qty,
            variant: item.customMeta
              ? `${item.variantLabel} · ${item.customMeta}`
              : item.variantLabel,
          })),
          customer_name: name,
          customer_email: email,
          ig_handle: igHandle,
          address: `${zone} — ${address}`,
          note,
        },
        accessToken
      );

      clearCart();
      setConfirmed({
        order: result.order,
        clipboardText: result.clipboardText,
      });
      notify(`ORDER CODE ${result.order.order_code} LOGGED!`, "stamp");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not log order. Please retry.";
      setErrorMsg(msg);
      notify(msg, "stamp");
    } finally {
      setProcessing(false);
    }
  };

  const handleCopyAndOpenIg = async () => {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(confirmed.clipboardText);
      notify(`COPIED ${confirmed.order.order_code} — PASTE IN IG DM`, "stamp");
    } catch {
      notify("OPENING INSTAGRAM DM...");
    }
    window.open(IG_DM_URL, "_blank", "noopener,noreferrer");
  };

  // Confirmation screen with giant 5-letter code + 1-click Copy & Open IG DM
  if (confirmed) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center space-y-6">
        <CheckCircle2 className="w-12 h-12 text-stamp mx-auto" />
        <span className="stamp-solid">PENDING VERIFICATION</span>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
          ORDER LOGGED.
        </h1>

        <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
          Your order is saved in our system.{" "}
          <strong className="text-bone">
            Payment is completed exclusively via Instagram DM (@tarqroom).
          </strong>{" "}
          Tap the button below to copy your 5-letter code and send it straight
          to us.
        </p>

        {/* Giant 5-letter order code */}
        <div className="border-2 border-stamp bg-surface py-6 px-4 space-y-2 max-w-sm mx-auto">
          <div className="font-mono text-[9px] tracking-[0.26em] text-muted uppercase">
            YOUR 5-LETTER CODE
          </div>
          <div className="font-display text-5xl sm:text-6xl tracking-[0.2em] text-bone">
            {confirmed.order.order_code}
          </div>
          <div className="font-mono text-xs text-stamp font-bold">
            Your Total is ₹{confirmed.order.total_amount}
          </div>
          {confirmed.order.discount_amount && confirmed.order.discount_amount > 0 ? (
            <div className="font-mono text-[10px] text-kraft uppercase">
              The Council 15% Discount Applied (−₹{confirmed.order.discount_amount})
            </div>
          ) : null}
        </div>

        <button
          onClick={handleCopyAndOpenIg}
          className="btn-fluid w-full max-w-sm mx-auto py-4 px-6 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:bg-stampDark"
        >
          <Copy className="w-4 h-4" />
          <span>COPY CODE &amp; OPEN IG DM</span>
          <Instagram className="w-4 h-4" />
        </button>

        <div className="border border-wire bg-surface p-4 font-mono text-[10px] text-left space-y-1.5 max-w-sm mx-auto text-muted">
          <div className="flex justify-between">
            <span>STATUS</span>
            <span className="text-bone">pending_verification</span>
          </div>
          <div className="flex justify-between">
            <span>PAYMENT</span>
            <span className="text-bone">Instagram DM (@tarqroom)</span>
          </div>
          <div className="flex justify-between">
            <span>DELIVERY</span>
            <span className="text-bone truncate max-w-[180px]">
              {confirmed.order.address}
            </span>
          </div>
          <div className="pt-2 border-t border-wire text-[9px]">
            Once our admin verifies your payment in DM, your status flips to
            PAID and printing begins.
          </div>
        </div>

        <Link
          href="/shop"
          className="inline-block border border-wire text-bone px-6 py-2.5 font-mono text-[11px] tracking-[0.16em] uppercase hover:border-bone"
        >
          BACK TO ARCHIVE
        </Link>
      </div>
    );
  }

  // Mandatory Google Sign-In Gate (cannot order without signing in!)
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center">
        <div className="border border-wire bg-surface p-8 sm:p-12 space-y-5">
          <Lock className="w-8 h-8 text-stamp mx-auto" />
          <span className="stamp-solid">SIGN IN REQUIRED</span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
            LOGIN TO ORDER
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Every TARQROOM order is tied to your verified Google account.
            Payments are completed exclusively via{" "}
            <strong className="text-bone">Instagram DM (@tarqroom)</strong>.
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="pb-6 border-b border-wire space-y-2">
        <span className="stamp-badge">PAYMENT VIA INSTAGRAM DM ONLY</span>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
          CHECKOUT
        </h1>
        <p className="text-xs font-mono text-muted">
          UPES BIDHOLI · KANDOLI CAMPUS · PONDHA ROUTE · PREMNAGAR
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="stamp-badge">ENVELOPE IS EMPTY</div>
          <p className="text-sm text-muted">Add a Polaroid issue or poster first.</p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-bone text-ink px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase"
          >
            OPEN ARCHIVE <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleProceed}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 pt-8"
        >
          {/* Customer & delivery details */}
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl tracking-wide uppercase">
              DELIVERY DETAILS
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
                  INSTAGRAM HANDLE
                </label>
                <input
                  required
                  value={igHandle}
                  onChange={(e) => setIgHandle(e.target.value)}
                  placeholder="@yourusername"
                  className="w-full bg-surface border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-bone"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                EMAIL (GOOGLE VERIFIED)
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
                DELIVERY ZONE
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full bg-surface border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-bone"
              >
                {DELIVERY_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                HOSTEL / BLOCK / PG / LANDMARK
              </label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Hostel Block B, Room 214, or exact Pondha / Premnagar landmark..."
                className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone placeholder:text-muted/60 focus:outline-none focus:border-bone"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase mb-1.5">
                NOTE (OPTIONAL)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Gift note, preferred handover time, etc."
                className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone placeholder:text-muted/60 focus:outline-none focus:border-bone"
              />
            </div>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-5">
            <div className="border border-wire bg-surface p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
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
                {councilEligible && (
                  <div className="flex justify-between text-kraft font-bold">
                    <span>THE COUNCIL (15% OFF)</span>
                    <span>−₹{councilDiscount}</span>
                  </div>
                )}
                {isCouncil && !councilEligible && (
                  <div className="text-[10px] text-kraft/80 leading-snug border border-kraft/30 bg-kraft/5 px-2.5 py-1.5">
                    The Council perk: 15% off applies above ₹200 with 2+ posters, or Polaroid-only orders above ₹200.
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>
                    DELIVERY {zone === "UPES, Bidholi" ? "(BIDHOLI)" : "(OUTSIDE BIDHOLI)"}
                  </span>
                  <span className={deliveryFee === 0 ? "text-emerald-400" : "text-bone"}>
                    {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-wire text-bone">
                  <span>YOUR TOTAL</span>
                  <span className="text-stamp">₹{grandTotal}</span>
                </div>
                <div className="text-[11px] text-bone/85 pt-2">
                  Proceed to payment via Insta DM.
                </div>
              </div>

              {errorMsg && (
                <div className="border border-stamp/70 bg-stamp/10 p-3 flex items-start gap-2 font-mono text-[10px] text-stamp">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={processing || belowMin}
                className="btn-fluid w-full py-3.5 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.16em] uppercase hover:bg-stampDark disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Instagram className="w-4 h-4" />
                {processing
                  ? "GENERATING 5-LETTER CODE..."
                  : belowMin
                  ? `MIN ORDER ₹${MIN_ORDER_AMOUNT}`
                  : "PROCEED TO PAYMENT (IG DM)"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
