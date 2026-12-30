"use client";

import React from "react";
import {
  Package,
  Upload,
  Layers,
  QrCode,
  ShieldAlert,
  Lock,
  Trash2,
  RefreshCw,
} from "lucide-react";
import {
  ADMIN_EMAILS,
  getSupabaseClient,
  SUPABASE_DESIGNS_BUCKET,
} from "@/lib/supabaseClient";
import { useStore } from "@/components/StoreProvider";

type Tab = "orders" | "upload" | "catalog" | "codes";

interface DbOrder {
  id: string;
  order_code: string;
  customer_name: string;
  customer_email: string;
  ig_handle: string;
  address: string;
  note: string;
  subtotal: number;
  total_amount: number;
  payment_status: "pending_verification" | "paid" | "cancelled";
  fulfillment_status: "queued" | "printed" | "handed_over";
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

interface DbProduct {
  id: string;
  slug: string;
  title: string;
  category: "polaroid" | "poster" | "blind_drop";
  image_url: string;
  description: string;
  price: number;
  offer_tag: string | null;
  stock_qty: number | null;
  xp_reward: number;
  is_active: boolean;
}

interface DbClaimCode {
  code: string;
  xp_reward: number;
  perk_text: string;
  is_claimed: boolean;
  claimed_at: string | null;
}

export default function AdminPage() {
  const {
    user,
    isAdmin,
    authLoading,
    signInWithGoogle,
    signOut,
    refreshProducts,
    notify,
  } = useStore();

  const [tab, setTab] = React.useState<Tab>("orders");
  const [loading, setLoading] = React.useState(false);

  const [orders, setOrders] = React.useState<DbOrder[]>([]);
  const [products, setProducts] = React.useState<DbProduct[]>([]);
  const [codes, setCodes] = React.useState<DbClaimCode[]>([]);

  // Upload form state
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [category, setCategory] = React.useState<"polaroid" | "poster" | "blind_drop">("polaroid");
  const [price, setPrice] = React.useState(225);
  const [stockQty, setStockQty] = React.useState(30);
  const [xpReward, setXpReward] = React.useState(25);
  const [offerTag, setOfferTag] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);

  // Claim code form state
  const [newCode, setNewCode] = React.useState("");
  const [newCodeXp, setNewCodeXp] = React.useState(50);
  const [newCodePerk, setNewCodePerk] = React.useState("Early access to next drop");

  const loadAll = React.useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb || !isAdmin) return;
    setLoading(true);

    const [ordersRes, productsRes, codesRes] = await Promise.all([
      sb
        .from("orders")
        .select(
          "id, order_code, customer_name, customer_email, ig_handle, address, note, subtotal, total_amount, payment_status, fulfillment_status, created_at, order_items(id, title_snapshot, variant, quantity, unit_price_snapshot, image_url_snapshot)"
        )
        .order("created_at", { ascending: false }),
      sb
        .from("products")
        .select("id, slug, title, category, image_url, description, price, offer_tag, stock_qty, xp_reward, is_active")
        .order("created_at", { ascending: false }),
      sb
        .from("claim_codes")
        .select("code, xp_reward, perk_text, is_claimed, claimed_at")
        .order("code", { ascending: true }),
    ]);

    if (ordersRes.data) setOrders(ordersRes.data as DbOrder[]);
    if (productsRes.data) setProducts(productsRes.data as DbProduct[]);
    if (codesRes.data) setCodes(codesRes.data as DbClaimCode[]);

    setLoading(false);
  }, [isAdmin]);

  React.useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, loadAll]);

  // Gate 1: Loading auth state
  if (authLoading) {
    return (
      <div className="max-w-xl mx-auto px-6 py-28 text-center font-mono text-xs text-muted uppercase tracking-[0.2em]">
        VERIFYING ACCESS...
      </div>
    );
  }

  // Gate 2: Not signed in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
        <div className="border border-wire bg-surface p-8 sm:p-12 space-y-5">
          <Lock className="w-8 h-8 text-stamp mx-auto" />
          <span className="stamp-solid">RESTRICTED</span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase">
            FOUNDER CONSOLE
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            This panel is locked strictly to authorized TARQROOM founder Google
            accounts. Sign in to verify access.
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

  // Gate 3: Signed in, NOT an authorized founder email
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
        <div className="border border-stamp bg-surface p-8 sm:p-12 space-y-5">
          <ShieldAlert className="w-9 h-9 text-stamp mx-auto" />
          <span className="stamp-solid">ACCESS DENIED</span>
          <h1 className="font-display text-4xl tracking-wide uppercase">
            UNAUTHORIZED ACCOUNT
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Signed in as <strong className="text-bone">{user.email}</strong>.
            Only verified founder emails ({ADMIN_EMAILS.join(" & ")}) can access
            TARQROOM Admin.
          </p>
          <button
            onClick={signOut}
            className="btn-fluid w-full py-3 border border-wire text-bone font-mono text-xs tracking-[0.16em] uppercase hover:border-stamp hover:text-stamp"
          >
            SIGN OUT &amp; SWITCH ACCOUNT
          </button>
        </div>
      </div>
    );
  }

  const updateOrderField = async (
    orderId: string,
    patch: Partial<Pick<DbOrder, "payment_status" | "fulfillment_status">>
  ) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from("orders").update(patch).eq("id", orderId);
    if (error) {
      notify(`UPDATE ERROR: ${error.message}`, "stamp");
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o))
    );
    notify("ORDER UPDATED IN SUPABASE", "stamp");
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    if (!sb) return;
    if (!file) {
      notify("SELECT A DESIGN IMAGE FIRST", "stamp");
      return;
    }

    setUploading(true);
    try {
      const cleanSlug = (
        slug.trim() ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      ).toLowerCase();

      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const storagePath = `${category}/${cleanSlug}-${Date.now()}.${ext}`;

      const { error: uploadErr } = await sb.storage
        .from(SUPABASE_DESIGNS_BUCKET)
        .upload(storagePath, file, { upsert: true });

      if (uploadErr) {
        throw new Error(uploadErr.message);
      }

      const { data: pub } = sb.storage
        .from(SUPABASE_DESIGNS_BUCKET)
        .getPublicUrl(storagePath);

      const { error: insertErr } = await sb.from("products").insert({
        slug: cleanSlug,
        title: title.trim().toUpperCase(),
        category,
        image_url: pub.publicUrl,
        description: description.trim(),
        price: Number(price),
        offer_tag: offerTag.trim() || null,
        stock_qty: Number(stockQty),
        xp_reward: Number(xpReward),
        is_active: true,
      });

      if (insertErr) {
        throw new Error(insertErr.message);
      }

      notify(`PUBLISHED: ${title.toUpperCase()}`, "stamp");
      setTitle("");
      setSlug("");
      setDescription("");
      setOfferTag("");
      setFile(null);
      setPreviewUrl(null);
      await loadAll();
      await refreshProducts();
      setTab("catalog");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      notify(`ERROR: ${msg}`, "stamp");
    } finally {
      setUploading(false);
    }
  };

  const adjustStock = async (p: DbProduct, delta: number) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const next = Math.max(0, (p.stock_qty ?? 0) + delta);
    const { error } = await sb
      .from("products")
      .update({ stock_qty: next })
      .eq("id", p.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setProducts((prev) =>
      prev.map((row) => (row.id === p.id ? { ...row, stock_qty: next } : row))
    );
  };

  const toggleActive = async (p: DbProduct) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const next = !p.is_active;
    const { error } = await sb
      .from("products")
      .update({ is_active: next })
      .eq("id", p.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setProducts((prev) =>
      prev.map((row) => (row.id === p.id ? { ...row, is_active: next } : row))
    );
    await refreshProducts();
  };

  const deleteProduct = async (p: DbProduct) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    if (!window.confirm(`Delete "${p.title}" from Supabase?`)) return;
    const { error } = await sb.from("products").delete().eq("id", p.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setProducts((prev) => prev.filter((row) => row.id !== p.id));
    await refreshProducts();
    notify("PRODUCT DELETED");
  };

  const createClaimCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const cleaned = newCode.trim().toUpperCase();
    if (!sb || !cleaned) return;
    const { error } = await sb.from("claim_codes").insert({
      code: cleaned,
      xp_reward: Number(newCodeXp),
      perk_text: newCodePerk.trim() || "Early access to next drop",
    });
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setNewCode("");
    await loadAll();
    notify(`CREATED CODE: ${cleaned}`, "stamp");
  };

  const revenuePaid = orders
    .filter((o) => o.payment_status === "paid")
    .reduce((s, o) => s + o.total_amount, 0);
  const pendingVerify = orders.filter(
    (o) => o.payment_status === "pending_verification"
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-wire">
        <div>
          <span className="stamp-solid mb-2">
            LIVE SUPABASE · {user.email}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
            FOUNDER CONSOLE
          </h1>
          <p className="text-xs font-mono text-muted mt-2">
            ENFORCED BY POSTGRES RLS (`is_tarqroom_admin()`). CHANGES GO LIVE IMMEDIATELY.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono">
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">PAID REV</div>
            <div className="text-base text-bone font-bold">₹{revenuePaid}</div>
          </div>
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">PENDING</div>
            <div className="text-base text-stamp font-bold">{pendingVerify}</div>
          </div>
          <div className="border border-wire bg-surface px-4 py-2.5">
            <div className="text-[9px] text-muted uppercase">PRODUCTS</div>
            <div className="text-base text-bone font-bold">{products.length}</div>
          </div>
          <button
            onClick={loadAll}
            className="border border-wire bg-surface p-3 hover:border-bone text-bone"
            title="Refresh live data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "orders" as Tab, label: `ORDERS (${orders.length})`, icon: Package },
          { id: "upload" as Tab, label: "UPLOAD DESIGN", icon: Upload },
          { id: "catalog" as Tab, label: `CATALOG (${products.length})`, icon: Layers },
          { id: "codes" as Tab, label: `CLAIM CODES (${codes.length})`, icon: QrCode },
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
          {orders.length === 0 ? (
            <div className="py-16 text-center font-mono text-xs text-muted">
              NO ORDERS IN SUPABASE YET.
            </div>
          ) : (
            <table className="w-full text-left font-mono text-[11px] min-w-[820px]">
              <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
                <tr>
                  <th className="px-4 py-3">CODE</th>
                  <th className="px-4 py-3">CUSTOMER</th>
                  <th className="px-4 py-3">ITEMS</th>
                  <th className="px-4 py-3">TOTAL</th>
                  <th className="px-4 py-3">PAYMENT</th>
                  <th className="px-4 py-3">FULFILLMENT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-wire">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-concrete/30">
                    <td className="px-4 py-3.5 align-top">
                      <div className="text-bone font-bold">{o.order_code}</div>
                      <div className="text-[9px] text-muted">
                        {new Date(o.created_at).toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="text-bone">{o.customer_name}</div>
                      <div className="text-[10px] text-muted">{o.customer_email}</div>
                      {o.ig_handle && (
                        <div className="text-[10px] text-stamp">@{o.ig_handle.replace(/^@/, "")}</div>
                      )}
                      <div className="text-[10px] text-bone/70 mt-1 max-w-[200px]">{o.address}</div>
                    </td>
                    <td className="px-4 py-3.5 align-top max-w-xs space-y-1">
                      {(o.order_items ?? []).map((it) => (
                        <div key={it.id} className="text-[10px] text-bone/85">
                          {it.title_snapshot} ({it.variant}) × {it.quantity}
                        </div>
                      ))}
                      {o.note && (
                        <div className="text-[9px] text-kraft pt-1">NOTE: {o.note}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-bone font-bold">
                      ₹{o.total_amount}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <select
                        value={o.payment_status}
                        onChange={(e) =>
                          updateOrderField(o.id, {
                            payment_status: e.target.value as DbOrder["payment_status"],
                          })
                        }
                        className="bg-ink border border-wire px-2 py-1.5 text-[10px] text-bone uppercase"
                      >
                        <option value="pending_verification">pending_verification</option>
                        <option value="paid">paid</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <select
                        value={o.fulfillment_status}
                        onChange={(e) =>
                          updateOrderField(o.id, {
                            fulfillment_status: e.target.value as DbOrder["fulfillment_status"],
                          })
                        }
                        className="bg-ink border border-wire px-2 py-1.5 text-[10px] text-bone uppercase"
                      >
                        <option value="queued">queued</option>
                        <option value="printed">printed</option>
                        <option value="handed_over">handed_over</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* UPLOAD DESIGN TAB */}
      {tab === "upload" && (
        <form
          onSubmit={handlePublish}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 border border-wire bg-surface p-6 sm:p-8"
        >
          <div className="lg:col-span-5">
            <label className="block border border-dashed border-wire hover:border-stamp p-6 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const picked = e.target.files?.[0] ?? null;
                  setFile(picked);
                  setPreviewUrl(picked ? URL.createObjectURL(picked) : null);
                }}
              />
              {previewUrl ? (
                <div className="polaroid-frame mx-auto max-w-[230px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full aspect-[4/4.3] object-cover"
                  />
                  <div className="pt-2 font-mono text-[9px] text-ink uppercase">
                    READY FOR BUCKET
                  </div>
                </div>
              ) : (
                <div className="py-12 space-y-2">
                  <Upload className="w-7 h-7 text-stamp mx-auto" />
                  <div className="font-mono text-xs text-bone">
                    UPLOAD TO SUPABASE STORAGE
                  </div>
                  <div className="font-mono text-[10px] text-muted">
                    BUCKET: {SUPABASE_DESIGNS_BUCKET}
                  </div>
                </div>
              )}
            </label>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  TITLE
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
                  SLUG (OPTIONAL)
                </label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="issue-05-night-train"
                  className="w-full bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-bone"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  CATEGORY
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "polaroid" | "poster" | "blind_drop")
                  }
                  className="w-full bg-ink border border-wire px-2.5 py-2.5 font-mono text-[11px] text-bone"
                >
                  <option value="polaroid">polaroid</option>
                  <option value="poster">poster</option>
                  <option value="blind_drop">blind_drop</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  PRICE (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full bg-ink border border-wire px-3 py-2.5 font-mono text-xs text-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  STOCK
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(Number(e.target.value))}
                  className="w-full bg-ink border border-wire px-3 py-2.5 font-mono text-xs text-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                  XP REWARD
                </label>
                <input
                  type="number"
                  min={0}
                  value={xpReward}
                  onChange={(e) => setXpReward(Number(e.target.value))}
                  className="w-full bg-ink border border-wire px-3 py-2.5 font-mono text-xs text-bone"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                OFFER / BADGE TAG (OPTIONAL)
              </label>
              <input
                value={offerTag}
                onChange={(e) => setOfferTag(e.target.value)}
                placeholder="ISSUE 05 · SEALED · LIMITED"
                className="w-full bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                DESCRIPTION
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-ink border border-wire px-3.5 py-2.5 text-sm text-bone"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="btn-fluid bg-stamp text-bone px-8 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase hover:bg-stampDark disabled:opacity-60"
            >
              {uploading ? "UPLOADING TO SUPABASE..." : "PUBLISH TO LIVE CATALOG"}
            </button>
          </div>
        </form>
      )}

      {/* CATALOG TAB */}
      {tab === "catalog" && (
        <div className="border border-wire bg-surface overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] min-w-[740px]">
            <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
              <tr>
                <th className="px-4 py-3">PREVIEW</th>
                <th className="px-4 py-3">TITLE</th>
                <th className="px-4 py-3">CATEGORY</th>
                <th className="px-4 py-3">PRICE</th>
                <th className="px-4 py-3">STOCK</th>
                <th className="px-4 py-3">ACTIVE</th>
                <th className="px-4 py-3 text-right">DEL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-wire">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-concrete/30">
                  <td className="px-4 py-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.image_url}
                      alt={p.title}
                      className="w-10 h-12 object-cover bg-concrete border border-wire"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="text-bone font-bold">{p.title}</div>
                    <div className="text-[9px] text-muted">{p.slug}</div>
                  </td>
                  <td className="px-4 py-2.5 uppercase text-muted">{p.category}</td>
                  <td className="px-4 py-2.5 text-bone">₹{p.price}</td>
                  <td className="px-4 py-2.5 space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => adjustStock(p, -1)}
                      className="px-2 py-0.5 border border-wire hover:border-stamp"
                    >
                      −
                    </button>
                    <span className="inline-block w-7 text-center text-bone">
                      {p.stock_qty ?? "∞"}
                    </span>
                    <button
                      onClick={() => adjustStock(p, 1)}
                      className="px-2 py-0.5 border border-wire hover:border-bone"
                    >
                      +
                    </button>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      onClick={() => toggleActive(p)}
                      className={p.is_active ? "stamp-solid" : "stamp-badge border-muted text-muted"}
                    >
                      {p.is_active ? "LIVE" : "HIDDEN"}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => deleteProduct(p)}
                      className="text-muted hover:text-stamp p-1"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CLAIM CODES TAB */}
      {tab === "codes" && (
        <div className="space-y-6">
          <form
            onSubmit={createClaimCode}
            className="border border-wire bg-surface p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-3">
              <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                CODE
              </label>
              <input
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="TRQ-ADM-001"
                className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                XP
              </label>
              <input
                type="number"
                required
                min={0}
                value={newCodeXp}
                onChange={(e) => setNewCodeXp(Number(e.target.value))}
                className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                PERK TEXT
              </label>
              <input
                value={newCodePerk}
                onChange={(e) => setNewCodePerk(e.target.value)}
                className="w-full bg-ink border border-wire px-3 py-2 text-xs text-bone"
              />
            </div>
            <button
              type="submit"
              className="sm:col-span-2 bg-stamp text-bone py-2 font-mono text-[10px] font-bold tracking-[0.16em] uppercase hover:bg-stampDark"
            >
              ADD CODE
            </button>
          </form>

          <div className="border border-wire bg-surface overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
                <tr>
                  <th className="px-4 py-3">CODE</th>
                  <th className="px-4 py-3">XP</th>
                  <th className="px-4 py-3">PERK</th>
                  <th className="px-4 py-3 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-wire">
                {codes.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-muted">
                      NO ADMIT CARD CODES CREATED YET.
                    </td>
                  </tr>
                ) : (
                  codes.map((c) => (
                    <tr key={c.code}>
                      <td className="px-4 py-3 text-bone font-bold">{c.code}</td>
                      <td className="px-4 py-3 text-stamp">+{c.xp_reward}</td>
                      <td className="px-4 py-3 text-muted">{c.perk_text}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={c.is_claimed ? "stamp-badge border-muted text-muted" : "stamp-solid"}>
                          {c.is_claimed ? "CLAIMED" : "UNUSED"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
