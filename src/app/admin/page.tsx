"use client";

import React from "react";
import {
  Package,
  Upload,
  Layers,
  PlugZap,
  CheckCircle2,
  Send,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { sendAutomatedEmail } from "@/lib/emailjs";
import { isSupabaseConfigured } from "@/lib/supabase";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { isEmailJsConfigured } from "@/lib/emailjs";
import type { OrderStatus, ProductCategory } from "@/lib/types";

type Tab = "orders" | "upload" | "catalog" | "integrations";

export default function AdminPage() {
  const {
    orders,
    products,
    addProduct,
    updateProductStock,
    updateOrderStatus,
    notify,
  } = useStore();

  const [tab, setTab] = React.useState<Tab>("orders");

  // Upload form state
  const [title, setTitle] = React.useState("");
  const [code, setCode] = React.useState("TRQ-PLR-013");
  const [category, setCategory] = React.useState<ProductCategory>("polaroid-issues");
  const [subtitle, setSubtitle] = React.useState("9 Raw 35mm Polaroid Frames");
  const [description, setDescription] = React.useState("");
  const [price, setPrice] = React.useState(225);
  const [stock, setStock] = React.useState(30);
  const [previewUrl, setPreviewUrl] = React.useState<string | undefined>(undefined);

  const handleStatusChange = async (
    orderId: string,
    email: string,
    nextStatus: OrderStatus
  ) => {
    const tracking =
      nextStatus === "DISPATCHED"
        ? `TRQIND${Math.floor(100000 + Math.random() * 900000)}`
        : undefined;
    updateOrderStatus(orderId, nextStatus, tracking);
    await sendAutomatedEmail({
      to: email,
      subject:
        nextStatus === "DISPATCHED"
          ? `YOUR TARQROOM ORDER ${orderId} HAS SHIPPED`
          : `ORDER ${orderId} IS ${nextStatus}`,
      template: "DISPATCH_ALERT",
      body: tracking
        ? `Tracking ID: ${tracking}`
        : `Your order is being sealed by hand.`,
    });
    notify(
      nextStatus === "DISPATCHED"
        ? `DISPATCHED ${orderId} + EMAILJS ALERT SENT`
        : `ORDER ${orderId} → ${nextStatus}`,
      "stamp"
    );
  };

  const handleImagePick = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()
      .toString()
      .slice(-3)}`;
    const isPoster = category === "posters";
    addProduct({
      id: `p-${Date.now()}`,
      slug,
      code: code.trim().toUpperCase(),
      title: title.trim().toUpperCase(),
      subtitle: subtitle.trim(),
      description:
        description.trim() || "New archival release published via TARQROOM Console.",
      category,
      art: isPoster ? "red-darkroom" : "after-hours",
      accentHex: "#D92B2B",
      imageUrl: previewUrl,
      badge: "NEW DROP",
      editionLabel: `EDITION 01 · ${stock} LEFT`,
      stock: Number(stock),
      featured: true,
      variants: isPoster
        ? [
            { id: "a5", label: "A5 Print", price: 45, unitNote: "Desk / Shelf" },
            { id: "a4", label: "A4 Print", price: 70, unitNote: "Wall Classic" },
            { id: "a3", label: "A3 Print", price: 90, unitNote: "Statement Anchor" },
          ]
        : [
            { id: "set-9", label: "Set of 9 Frames", price: Number(price), unitNote: "₹25 / frame" },
            { id: "set-18", label: "Double Roll (18)", price: Number(price) * 2, unitNote: "₹25 / frame" },
          ],
    });
    setTitle("");
    setDescription("");
    setPreviewUrl(undefined);
    setTab("catalog");
  };

  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const pendingPack = orders.filter((o) => o.status === "CONFIRMED").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-wire">
        <div>
          <span className="stamp-solid mb-2">SOLO-FOUNDER OPS</span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
            ADMIN CONSOLE
          </h1>
          <p className="text-xs font-mono text-muted mt-2">
            MOCKUP MODE · ORDERS, UPLOADS &amp; STOCK PERSIST IN YOUR BROWSER UNTIL SUPABASE IS CONNECTED.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">REVENUE</div>
            <div className="text-base text-bone font-bold">₹{totalRevenue}</div>
          </div>
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">TO PACK</div>
            <div className="text-base text-stamp font-bold">{pendingPack}</div>
          </div>
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">RELEASES</div>
            <div className="text-base text-bone font-bold">{products.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "orders" as Tab, label: "ORDERS QUEUE", icon: Package },
          { id: "upload" as Tab, label: "UPLOAD RELEASE", icon: Upload },
          { id: "catalog" as Tab, label: "CATALOG & STOCK", icon: Layers },
          { id: "integrations" as Tab, label: "INTEGRATIONS", icon: PlugZap },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 font-mono text-[10px] tracking-[0.16em] uppercase border inline-flex items-center gap-2 transition-colors ${
                active
                  ? "bg-stamp text-bone border-stamp"
                  : "bg-surface text-bone/80 border-wire hover:border-bone"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {tab === "orders" && (
        <div className="border border-wire bg-surface overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] min-w-[780px]">
            <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
              <tr>
                <th className="px-4 py-3">ORDER</th>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">ITEMS</th>
                <th className="px-4 py-3">TOTAL</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">QUICK ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-wire">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-concrete/40">
                  <td className="px-4 py-3.5 align-top">
                    <div className="text-bone font-bold">{order.id}</div>
                    <div className="text-[9px] text-muted">{order.createdAt}</div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="text-bone">{order.customerName}</div>
                    <div className="text-[10px] text-muted">
                      {order.city}, {order.state} ({order.pinCode})
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top max-w-xs text-bone/80">
                    {order.itemsSummary}
                    {order.trackingCode && (
                      <div className="text-[9px] text-kraft mt-1">
                        TRACK: {order.trackingCode}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-top text-bone font-bold">
                    ₹{order.total}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <span
                      className={
                        order.status === "DISPATCHED"
                          ? "stamp-badge border-bone text-bone"
                          : order.status === "PACKED"
                          ? "stamp-badge"
                          : "stamp-solid"
                      }
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-top text-right space-x-2">
                    {order.status === "CONFIRMED" && (
                      <button
                        onClick={() =>
                          handleStatusChange(order.id, order.customerEmail, "PACKED")
                        }
                        className="px-3 py-1.5 border border-wire hover:border-bone text-bone text-[10px] uppercase inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> MARK PACKED
                      </button>
                    )}
                    {order.status !== "DISPATCHED" && (
                      <button
                        onClick={() =>
                          handleStatusChange(
                            order.id,
                            order.customerEmail,
                            "DISPATCHED"
                          )
                        }
                        className="px-3 py-1.5 bg-stamp text-bone hover:bg-stampDark text-[10px] uppercase inline-flex items-center gap-1"
                      >
                        <Truck className="w-3 h-3" /> DISPATCH + EMAIL
                      </button>
                    )}
                    {order.status === "DISPATCHED" && (
                      <span className="text-[10px] text-muted inline-flex items-center gap-1">
                        <Send className="w-3 h-3" /> NOTIFIED
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* UPLOAD RELEASE TAB */}
      {tab === "upload" && (
        <form
          onSubmit={handlePublish}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 border border-wire bg-surface p-6 sm:p-8"
        >
          <div className="lg:col-span-5 space-y-3">
            <label className="block border border-dashed border-wire hover:border-stamp p-6 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImagePick(e.target.files?.[0])}
              />
              {previewUrl ? (
                <div className="polaroid-frame mx-auto max-w-[220px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full aspect-[4/4.3] object-cover"
                  />
                  <div className="pt-2 font-mono text-[9px] text-ink">
                    {code} · PREVIEW
                  </div>
                </div>
              ) : (
                <div className="py-12 space-y-2">
                  <Upload className="w-7 h-7 text-stamp mx-auto" />
                  <div className="font-mono text-xs text-bone">
                    CLICK TO UPLOAD ARTWORK
                  </div>
                  <div className="font-mono text-[10px] text-muted">
                    JPG / PNG / WEBP · STORED IN SUPABASE LATER
                  </div>
                </div>
              )}
            </label>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  RELEASE TITLE
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ISSUE 05: NIGHT TRAIN"
                  className="w-full bg-ink border border-wire px-3.5 py-2.5 text-sm text-bone focus:outline-none focus:border-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  ARCHIVE CODE
                </label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-bone"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  CATEGORY
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full bg-ink border border-wire px-3 py-2.5 font-mono text-[11px] text-bone focus:outline-none focus:border-bone"
                >
                  <option value="polaroid-issues">Polaroid Issues</option>
                  <option value="letter-gifting">Letter &amp; Gifting</option>
                  <option value="blind-drops">Blind Drops</option>
                  <option value="posters">Posters (A5/A4/A3)</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  PACK PRICE (₹)
                </label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  disabled={category === "posters"}
                  className="w-full bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  EDITION STOCK
                </label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="w-full bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                SUBTITLE
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full bg-ink border border-wire px-3.5 py-2.5 text-sm text-bone"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                SHORT STORY / DESCRIPTION
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the mood, paper feel, and drop run..."
                className="w-full bg-ink border border-wire px-3.5 py-2.5 text-sm text-bone"
              />
            </div>

            <button
              type="submit"
              className="bg-stamp text-bone px-8 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase hover:bg-stampDark transition-colors"
            >
              PUBLISH TO STOREFRONT
            </button>
          </div>
        </form>
      )}

      {/* CATALOG TAB */}
      {tab === "catalog" && (
        <div className="border border-wire bg-surface overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] min-w-[640px]">
            <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
              <tr>
                <th className="px-4 py-3">CODE</th>
                <th className="px-4 py-3">TITLE</th>
                <th className="px-4 py-3">CATEGORY</th>
                <th className="px-4 py-3">BASE PRICE</th>
                <th className="px-4 py-3 text-right">STOCK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-wire">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-concrete/40">
                  <td className="px-4 py-3 text-muted">{p.code}</td>
                  <td className="px-4 py-3 text-bone font-bold">{p.title}</td>
                  <td className="px-4 py-3 uppercase text-muted">{p.category}</td>
                  <td className="px-4 py-3 text-bone">₹{p.variants[0].price}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => updateProductStock(p.id, p.stock - 1)}
                      className="px-2 py-0.5 border border-wire hover:border-stamp"
                    >
                      −
                    </button>
                    <span className="inline-block w-8 text-center text-bone">
                      {p.stock}
                    </span>
                    <button
                      onClick={() => updateProductStock(p.id, p.stock + 1)}
                      className="px-2 py-0.5 border border-wire hover:border-bone"
                    >
                      +
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* INTEGRATIONS TAB */}
      {tab === "integrations" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: "SUPABASE",
              role: "Google OAuth · Postgres DB · Image Storage",
              configured: isSupabaseConfigured,
              file: "src/lib/supabase.ts",
              env: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY",
            },
            {
              name: "RAZORPAY",
              role: "Pan-India UPI, Cards & Netbanking",
              configured: isRazorpayConfigured,
              file: "src/lib/razorpay.ts",
              env: "NEXT_PUBLIC_RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET",
            },
            {
              name: "EMAILJS",
              role: "Automated Order & Dispatch Notifications",
              configured: isEmailJsConfigured,
              file: "src/lib/emailjs.ts",
              env: "NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_PUBLIC_KEY",
            },
          ].map((item) => (
            <div
              key={item.name}
              className="border border-wire bg-surface p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl tracking-wide">{item.name}</h3>
                <span
                  className={
                    item.configured ? "stamp-solid" : "stamp-badge"
                  }
                >
                  {item.configured ? "LIVE" : "ADAPTER READY"}
                </span>
              </div>
              <p className="text-xs text-muted">{item.role}</p>
              <div className="pt-3 border-t border-wire font-mono text-[10px] space-y-1">
                <div className="text-bone">FILE: {item.file}</div>
                <div className="text-muted break-all">ENV: {item.env}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
