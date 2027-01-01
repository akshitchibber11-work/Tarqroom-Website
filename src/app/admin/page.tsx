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
  Copy,
  Sparkles,
  ExternalLink,
  Search,
  Folder,
  FolderPlus,
  Download,
  X,
  Tag,
  Snowflake,
  Pencil,
  Users,
  Crown,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import JSZip from "jszip";
import {
  ADMIN_EMAILS,
  getSupabaseClient,
  SUPABASE_DESIGNS_BUCKET,
} from "@/lib/supabaseClient";
import { useStore } from "@/components/StoreProvider";
import type { SaleRule, SubFolder } from "@/lib/types";

type Tab =
  | "orders"
  | "upload"
  | "catalog"
  | "folders"
  | "sales"
  | "appearance"
  | "members"
  | "codes";

type FulfillmentStage =
  | "order_placed"
  | "order_confirmed"
  | "order_ready"
  | "out_for_delivery"
  | "delivered";

const FULFILLMENT_STAGES: { key: FulfillmentStage; label: string }[] = [
  { key: "order_placed", label: "Placed" },
  { key: "order_confirmed", label: "Confirmed" },
  { key: "order_ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out" },
  { key: "delivered", label: "Delivered" },
];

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
  fulfillment_status: FulfillmentStage;
  dispatch_date?: string | null;
  xp_awarded?: number;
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

type ProductCat =
  | "instant_film_polaroid"
  | "polaroid"
  | "poster_a4"
  | "poster_a3"
  | "poster_a5"
  | "poster"
  | "blind_drop";

interface DbProduct {
  id: string;
  slug: string;
  title: string;
  category: ProductCat;
  folder_id: string | null;
  subcategory_id: string | null;
  image_url: string;
  description: string;
  price: number;
  offer_tag: string | null;
  stock_qty: number | null;
  xp_reward: number;
  is_active: boolean;
}

interface DbFolder {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface DbClaimCode {
  code: string;
  xp_reward: number;
  perk_text: string;
  is_claimed: boolean;
  claimed_at: string | null;
}

type SpecialRole = "default" | "admin" | "council" | "architect";

interface DbProfile {
  id: string;
  email: string;
  username: string;
  level: number;
  current_xp: number;
  rank: string;
  special_role: SpecialRole;
}

export default function AdminPage() {
  const {
    user,
    isAdmin,
    isArchitect,
    authLoading,
    accessToken,
    signInWithGoogle,
    signOut,
    refreshProducts,
    refreshFolders,
    refreshSubfolders,
    refreshSiteSettings,
    refreshSales,
    notify,
  } = useStore();

  const canManageCatalog = isAdmin || isArchitect;
  const [tab, setTab] = React.useState<Tab>("orders");
  const [loading, setLoading] = React.useState(false);
  const [orderSearch, setOrderSearch] = React.useState("");
  const [orderFilter, setOrderFilter] = React.useState<"all" | DbOrder["payment_status"]>("all");

  const [orders, setOrders] = React.useState<DbOrder[]>([]);
  const [products, setProducts] = React.useState<DbProduct[]>([]);
  const [folders, setFolders] = React.useState<DbFolder[]>([]);
  const [subfolders, setSubfolders] = React.useState<SubFolder[]>([]);
  const [newSubNames, setNewSubNames] = React.useState<Record<string, string>>({});
  const [openedFolderId, setOpenedFolderId] = React.useState<string | null>(null);
  const [salesList, setSalesList] = React.useState<SaleRule[]>([]);
  const [snowfallOn, setSnowfallOn] = React.useState(false);
  const [codes, setCodes] = React.useState<DbClaimCode[]>([]);
  const [members, setMembers] = React.useState<DbProfile[]>([]);
  const [memberSearch, setMemberSearch] = React.useState("");
  const [updatingMemberId, setUpdatingMemberId] = React.useState<string | null>(null);

  // Sale form state (create & edit)
  const [editingSaleId, setEditingSaleId] = React.useState<string | null>(null);
  const [saleTitle, setSaleTitle] = React.useState("");
  const [saleAppliesTo, setSaleAppliesTo] = React.useState<SaleRule["applies_to"]>("all_items");
  const [saleType, setSaleType] = React.useState<SaleRule["discount_type"]>("percentage");
  const [salePercent, setSalePercent] = React.useState(15);
  const [saleFreebie, setSaleFreebie] = React.useState("");
  const [saleStart, setSaleStart] = React.useState(() => new Date().toISOString().slice(0, 16));
  const [saleEnd, setSaleEnd] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 16);
  });

  // Upload form state
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [category, setCategory] = React.useState<ProductCat>("polaroid");
  const [selectedFolderId, setSelectedFolderId] = React.useState<string>("");
  const [selectedSubfolderId, setSelectedSubfolderId] = React.useState<string>("");
  const [price, setPrice] = React.useState(25);
  const [stockQty, setStockQty] = React.useState(30);
  const [xpReward, setXpReward] = React.useState(25);
  const [offerTag, setOfferTag] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);

  // New folder form state
  const [newFolderName, setNewFolderName] = React.useState("");
  const [newFolderDesc, setNewFolderDesc] = React.useState("");

  // Order Approval confirmation modal state
  const [approvingOrder, setApprovingOrder] = React.useState<DbOrder | null>(null);
  const [dispatchDate, setDispatchDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [confirmBusy, setConfirmBusy] = React.useState(false);
  const [deletingOrder, setDeletingOrder] = React.useState<DbOrder | null>(null);
  const [deleteBusy, setDeleteBusy] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<
    | { kind: "folder"; item: DbFolder }
    | { kind: "subfolder"; item: SubFolder }
    | null
  >(null);
  const [pendingDeleteBusy, setPendingDeleteBusy] = React.useState(false);
  const [zippingId, setZippingId] = React.useState<string | null>(null);

  // Claim code form state
  const [newCode, setNewCode] = React.useState("");
  const [newCodeXp, setNewCodeXp] = React.useState(50);
  const [newCodePerk, setNewCodePerk] = React.useState("Early access to next drop");

  const loadAll = React.useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb || !canManageCatalog) return;
    setLoading(true);

    // Architects ONLY fetch catalog, folders, and subcategories (never orders, sales, settings, codes, or profiles)
    const [productsRes, foldersRes, subfoldersRes] = await Promise.all([
      sb
        .from("products")
        .select("id, slug, title, category, folder_id, subcategory_id, image_url, description, price, offer_tag, stock_qty, xp_reward, is_active")
        .order("created_at", { ascending: false }),
      sb
        .from("categories")
        .select("id, name, slug, description")
        .order("name", { ascending: true }),
      sb
        .from("subcategories")
        .select("id, category_id, name, slug, description")
        .order("name", { ascending: true }),
    ]);

    if (productsRes.data) setProducts(productsRes.data as DbProduct[]);
    if (foldersRes.data) setFolders(foldersRes.data as DbFolder[]);
    if (subfoldersRes.data) setSubfolders(subfoldersRes.data as SubFolder[]);

    if (isAdmin) {
      const [ordersRes, salesRes, settingsRes, codesRes, membersRes] = await Promise.all([
        sb
          .from("orders")
          .select(
            "id, order_code, customer_name, customer_email, ig_handle, address, note, subtotal, total_amount, payment_status, fulfillment_status, dispatch_date, xp_awarded, created_at, order_items(id, title_snapshot, variant, quantity, unit_price_snapshot, image_url_snapshot)"
          )
          .order("created_at", { ascending: false }),
        sb
          .from("sales")
          .select("*")
          .order("created_at", { ascending: false }),
        sb
          .from("site_settings")
          .select("key, value")
          .eq("key", "snowfall")
          .maybeSingle(),
        sb
          .from("claim_codes")
          .select("code, xp_reward, perk_text, is_claimed, claimed_at")
          .order("code", { ascending: true }),
        sb
          .from("profiles")
          .select("id, email, username, level, current_xp, rank, special_role")
          .order("current_xp", { ascending: false }),
      ]);

      if (ordersRes.data) setOrders(ordersRes.data as DbOrder[]);
      if (salesRes.data) setSalesList(salesRes.data as SaleRule[]);
      if (settingsRes.data?.value) {
        setSnowfallOn(Boolean((settingsRes.data.value as { enabled?: boolean }).enabled));
      }
      if (codesRes.data) setCodes(codesRes.data as DbClaimCode[]);
      if (membersRes.data) setMembers(membersRes.data as DbProfile[]);
    }

    setLoading(false);
  }, [canManageCatalog, isAdmin]);

  React.useEffect(() => {
    if (canManageCatalog) loadAll();
  }, [canManageCatalog, loadAll]);

  // Ensure Architects strictly land on & stay on catalog/upload/folders only
  React.useEffect(() => {
    if (
      isArchitect &&
      tab !== "catalog" &&
      tab !== "upload" &&
      tab !== "folders"
    ) {
      setTab("catalog");
    }
  }, [isArchitect, tab]);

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
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 sm:py-24 text-center space-y-6">
        <div className="border border-wire bg-surface p-7 sm:p-12 space-y-5">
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

  // Gate 3: Signed in, NOT an authorized founder email or Architect
  if (!canManageCatalog) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 sm:py-24 text-center space-y-6">
        <div className="border border-stamp bg-surface p-7 sm:p-12 space-y-5">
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

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`COPIED ${label}`, "stamp");
    } catch {
      notify("COPY FAILED — SELECT MANUALLY");
    }
  };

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

  const confirmApproveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingOrder) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    setConfirmBusy(true);
    try {
      // Server-side admin-only RPC: marks paid, advances stage to order_confirmed, saves dispatch date, awards XP
      const { data, error } = await sb.rpc("approve_tarqroom_order", {
        p_order_id: approvingOrder.id,
        p_dispatch_date: dispatchDate.trim(),
      });
      if (error) throw new Error(error.message);

      const xpAwarded =
        data && typeof data === "object" && "xp_awarded" in data
          ? Number((data as { xp_awarded: number }).xp_awarded)
          : 0;

      setOrders((prev) =>
        prev.map((row) =>
          row.id === approvingOrder.id
            ? {
                ...row,
                payment_status: "paid",
                fulfillment_status:
                  row.fulfillment_status === "order_placed"
                    ? "order_confirmed"
                    : row.fulfillment_status,
                dispatch_date: dispatchDate.trim(),
                xp_awarded: xpAwarded || row.xp_awarded,
              }
            : row
        )
      );
      setApprovingOrder(null);
      notify(
        `CONFIRMED ${approvingOrder.order_code} · +${xpAwarded} XP · LIVE IN MY ORDERS`,
        "stamp"
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Approval failed.";
      notify(msg, "stamp");
    } finally {
      setConfirmBusy(false);
    }
  };

  const confirmDeleteOrder = async () => {
    if (!deletingOrder) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    setDeleteBusy(true);
    const { error } = await sb
      .from("orders")
      .delete()
      .eq("id", deletingOrder.id);
    setDeleteBusy(false);
    if (error) {
      notify(`DELETE FAILED: ${error.message}`, "stamp");
      return;
    }
    setOrders((prev) => prev.filter((o) => o.id !== deletingOrder.id));
    notify(`DELETED ORDER ${deletingOrder.order_code}`, "stamp");
    setDeletingOrder(null);
  };

  const downloadOrderZip = async (order: DbOrder) => {
    setZippingId(order.id);
    try {
      const zip = new JSZip();
      const items = order.order_items ?? [];
      let includedCount = 0;
      const missingNotes: string[] = [];

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        try {
          let downloadUrl = it.image_url_snapshot;
          // If this is a private customer upload from /studio, mint a 2-min admin signed URL
          const privateMatch = it.variant.match(/PRIVATE:([^\s·]+)/);
          if (privateMatch?.[1]) {
            const sb = getSupabaseClient();
            if (sb) {
              const { data: signed } = await sb.storage
                .from("custom-orders")
                .createSignedUrl(privateMatch[1], 120);
              if (signed?.signedUrl) downloadUrl = signed.signedUrl;
            }
          }

          const res = await fetch(downloadUrl);
          if (!res.ok) {
            missingNotes.push(
              `  [MISSING ${res.status}] ${it.title_snapshot} — upload real image via /admin`
            );
            continue;
          }
          const blob = await res.blob();
          const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
          const safeTitle = it.title_snapshot.replace(/[^a-z0-9]+/gi, "_").slice(0, 28);
          zip.file(`${String(i + 1).padStart(2, "0")}_${safeTitle}_x${it.quantity}.${ext}`, blob);
          includedCount++;
        } catch {
          missingNotes.push(
            `  [UNREACHABLE] ${it.title_snapshot} — ${it.image_url_snapshot}`
          );
        }
      }

      const summaryLines = [
        `TARQROOM ORDER: ${order.order_code}`,
        `Customer: ${order.customer_name}`,
        `Email: ${order.customer_email}`,
        `IG Handle: ${order.ig_handle || "-"}`,
        `Address: ${order.address}`,
        `Note: ${order.note || "-"}`,
        `Payment: ${order.payment_status}`,
        `Dispatch Date: ${order.dispatch_date || "TBD"}`,
        `Total: ₹${order.total_amount}`,
        `Images Bundled: ${includedCount} / ${items.length}`,
        ``,
        `ITEMS:`,
        ...items.map(
          (it, idx) =>
            `${idx + 1}. ${it.title_snapshot} (${it.variant}) × ${it.quantity} — ₹${it.unit_price_snapshot * it.quantity}\n   URL: ${it.image_url_snapshot}`
        ),
        ...(missingNotes.length > 0 ? ["", "NOTES:", ...missingNotes] : []),
      ];
      zip.file("ORDER_SUMMARY.txt", summaryLines.join("\n"));

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `TRQ-${order.order_code}-ORDER.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(
        includedCount === items.length
          ? `ZIP READY (${includedCount}/${items.length} IMAGES)`
          : `ZIP READY (${includedCount}/${items.length} IMAGES — UPLOAD REAL ART IN /ADMIN)`,
        "stamp"
      );
    } catch {
      notify("ZIP EXPORT FAILED", "stamp");
    } finally {
      setZippingId(null);
    }
  };

  const handleXpPlaceholder = (orderCode: string) => {
    notify(`APPROVE ${orderCode} TO AUTO-AWARD XP`, "stamp");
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
      const cleanSlug = (slug.trim() || title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const storagePath = `${category}/${cleanSlug}-${Date.now()}.${ext}`;

      const { error: uploadErr } = await sb.storage
        .from(SUPABASE_DESIGNS_BUCKET)
        .upload(storagePath, file, { upsert: true });

      if (uploadErr) throw new Error(uploadErr.message);

      const { data: pub } = sb.storage
        .from(SUPABASE_DESIGNS_BUCKET)
        .getPublicUrl(storagePath);

      const { error: insertErr } = await sb.from("products").insert({
        slug: cleanSlug,
        title: title.trim().toUpperCase(),
        category,
        folder_id: selectedFolderId || null,
        subcategory_id: selectedFolderId && selectedSubfolderId ? selectedSubfolderId : null,
        image_url: pub.publicUrl,
        description: description.trim(),
        price: Number(price),
        offer_tag: offerTag.trim() || null,
        stock_qty: Number(stockQty),
        xp_reward: Number(xpReward),
        is_active: true,
      });

      if (insertErr) throw new Error(insertErr.message);

      notify(`PUBLISHED: ${title.toUpperCase()}`, "stamp");
      setTitle("");
      setSlug("");
      setSelectedFolderId("");
      setSelectedSubfolderId("");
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

  const assignFolder = async (p: DbProduct, nextFolderId: string) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const value = nextFolderId || null;
    const { error } = await sb
      .from("products")
      .update({ folder_id: value, subcategory_id: null })
      .eq("id", p.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setProducts((prev) =>
      prev.map((row) =>
        row.id === p.id ? { ...row, folder_id: value, subcategory_id: null } : row
      )
    );
    await refreshProducts();
    notify("MOVED TO FOLDER", "stamp");
  };

  const assignSubfolder = async (p: DbProduct, nextSubId: string) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const value = nextSubId || null;
    const { error } = await sb
      .from("products")
      .update({ subcategory_id: value })
      .eq("id", p.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setProducts((prev) =>
      prev.map((row) => (row.id === p.id ? { ...row, subcategory_id: value } : row))
    );
    await refreshProducts();
    notify("SUB-FOLDER UPDATED", "stamp");
  };

  const createSubfolder = async (folder: DbFolder) => {
    const sb = getSupabaseClient();
    const rawName = (newSubNames[folder.id] ?? "").trim();
    if (!sb || !rawName) return;
    const cleanSlug = rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const { error } = await sb.from("subcategories").insert({
      category_id: folder.id,
      name: rawName,
      slug: cleanSlug,
      description: "",
    });
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setNewSubNames((prev) => ({ ...prev, [folder.id]: "" }));
    await loadAll();
    await refreshSubfolders();
    notify(`SUB-FOLDER CREATED: ${rawName.toUpperCase()}`, "stamp");
  };

  const deleteSubfolder = (sf: SubFolder) => {
    setPendingDelete({ kind: "subfolder", item: sf });
  };

  const confirmPendingDelete = async () => {
    if (!pendingDelete) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    setPendingDeleteBusy(true);
    try {
      if (pendingDelete.kind === "subfolder") {
        const sf = pendingDelete.item;
        const { error } = await sb.from("subcategories").delete().eq("id", sf.id);
        if (error) {
          notify(error.message, "stamp");
          return;
        }
        setSubfolders((prev) => prev.filter((row) => row.id !== sf.id));
        setProducts((prev) =>
          prev.map((p) => (p.subcategory_id === sf.id ? { ...p, subcategory_id: null } : p))
        );
        await refreshSubfolders();
        await refreshProducts();
        notify(`SUBCATEGORY DELETED: ${sf.name.toUpperCase()}`);
      } else {
        const f = pendingDelete.item;
        const { error } = await sb.from("categories").delete().eq("id", f.id);
        if (error) {
          notify(error.message, "stamp");
          return;
        }
        setFolders((prev) => prev.filter((row) => row.id !== f.id));
        setSubfolders((prev) => prev.filter((s) => s.category_id !== f.id));
        if (openedFolderId === f.id) setOpenedFolderId(null);
        setProducts((prev) =>
          prev.map((p) =>
            p.folder_id === f.id ? { ...p, folder_id: null, subcategory_id: null } : p
          )
        );
        await refreshFolders();
        await refreshSubfolders();
        await refreshProducts();
        notify(`FOLDER DELETED: ${f.name.toUpperCase()}`);
      }
      setPendingDelete(null);
    } finally {
      setPendingDeleteBusy(false);
    }
  };

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const cleanName = newFolderName.trim();
    if (!sb || !cleanName) return;
    const cleanSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const { error } = await sb.from("categories").insert({
      name: cleanName,
      slug: cleanSlug,
      description: newFolderDesc.trim(),
    });
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setNewFolderName("");
    setNewFolderDesc("");
    await loadAll();
    await refreshFolders();
    notify(`FOLDER CREATED: ${cleanName.toUpperCase()}`, "stamp");
  };

  const deleteFolder = (f: DbFolder) => {
    setPendingDelete({ kind: "folder", item: f });
  };

  const toggleSnowfall = async () => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const next = !snowfallOn;
    const { error } = await sb
      .from("site_settings")
      .upsert({ key: "snowfall", value: { enabled: next }, updated_at: new Date().toISOString() });
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    setSnowfallOn(next);
    await refreshSiteSettings();
    notify(next ? "SNOWFALL ENABLED LIVE" : "SNOWFALL DISABLED", "stamp");
  };

  const resetSaleForm = () => {
    setEditingSaleId(null);
    setSaleTitle("");
    setSaleAppliesTo("all_items");
    setSaleType("percentage");
    setSalePercent(15);
    setSaleFreebie("");
  };

  const startEditSale = (s: SaleRule) => {
    setEditingSaleId(s.id);
    setSaleTitle(s.title);
    setSaleAppliesTo(s.applies_to);
    setSaleType(s.discount_type);
    setSalePercent(s.discount_percent ?? 15);
    setSaleFreebie(s.freebie_text ?? "");
    setSaleStart(new Date(s.starts_at).toISOString().slice(0, 16));
    setSaleEnd(new Date(s.ends_at).toISOString().slice(0, 16));
  };

  const saveSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    if (!sb || !saleTitle.trim()) return;
    const payload = {
      title: saleTitle.trim().toUpperCase(),
      applies_to: saleAppliesTo,
      discount_type: saleType,
      discount_percent: saleType === "percentage" ? Number(salePercent) : null,
      freebie_text: saleType === "freebie" ? saleFreebie.trim() : null,
      starts_at: new Date(saleStart).toISOString(),
      ends_at: new Date(saleEnd).toISOString(),
      is_active: true,
    };

    const { error } = editingSaleId
      ? await sb.from("sales").update(payload).eq("id", editingSaleId)
      : await sb.from("sales").insert(payload);

    if (error) {
      notify(error.message, "stamp");
      return;
    }
    notify(editingSaleId ? "SALE UPDATED" : "SALE CREATED", "stamp");
    resetSaleForm();
    await loadAll();
    await refreshSales();
  };

  const toggleSaleActive = async (s: SaleRule) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb
      .from("sales")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    await loadAll();
    await refreshSales();
  };

  const deleteSale = async (s: SaleRule) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    if (!window.confirm(`Delete sale "${s.title}"?`)) return;
    const { error } = await sb.from("sales").delete().eq("id", s.id);
    if (error) {
      notify(error.message, "stamp");
      return;
    }
    await loadAll();
    await refreshSales();
    notify("SALE DELETED");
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

  const updateMemberRole = async (member: DbProfile, nextRole: SpecialRole) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    setUpdatingMemberId(member.id);
    const { error } = await sb
      .from("profiles")
      .update({ special_role: nextRole })
      .eq("id", member.id);
    setUpdatingMemberId(null);
    if (error) {
      notify(`ROLE UPDATE FAILED: ${error.message}`, "stamp");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, special_role: nextRole } : m))
    );
    const label =
      nextRole === "architect"
        ? "THE COUNCIL: ARCHITECT"
        : nextRole === "council"
        ? "THE COUNCIL"
        : nextRole === "admin"
        ? "ADMIN"
        : "DEFAULT";
    notify(`${member.email} → ${label}`, "stamp");
  };

  const councilMembers = members.filter(
    (m) => m.special_role === "council" || m.special_role === "architect"
  );
  const filteredMembers = members.filter((m) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.email.toLowerCase().includes(q) ||
      m.username.toLowerCase().includes(q) ||
      (m.special_role || "default").toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    const matchStatus = orderFilter === "all" || o.payment_status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      o.order_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_email.toLowerCase().includes(q) ||
      o.ig_handle.toLowerCase().includes(q) ||
      o.address.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const revenuePaid = orders
    .filter((o) => o.payment_status === "paid")
    .reduce((s, o) => s + o.total_amount, 0);
  const pendingVerify = orders.filter(
    (o) => o.payment_status === "pending_verification"
  ).length;
  const toPrint = orders.filter(
    (o) =>
      o.payment_status === "paid" &&
      (o.fulfillment_status === "order_placed" ||
        o.fulfillment_status === "order_confirmed")
  ).length;
  const liveProducts = products.filter((p) => p.is_active).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-6 sm:space-y-8">
      {/* Header + Mobile-first KPI Grid */}
      <div className="space-y-5 pb-6 border-b border-wire">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="stamp-solid mb-2">
              {isAdmin ? `LIVE · ${user.email}` : `ARCHITECT · ${user.email}`}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
              {isAdmin ? "FOUNDER CONSOLE" : "ARCHITECT CONSOLE"}
            </h1>
            <p className="text-[11px] font-mono text-muted mt-2">
              {isAdmin
                ? "RLS-LOCKED TO FOUNDER EMAILS. CHANGES SYNC LIVE TO SUPABASE."
                : "CATALOG-ONLY ACCESS · UPLOAD DESIGNS, FOLDERS & SUBCATEGORIES."}
            </p>
          </div>

          <button
            onClick={loadAll}
            className="border border-wire bg-surface p-3 hover:border-bone text-bone shrink-0"
            title="Refresh live data"
            aria-label="Refresh live data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {isAdmin ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 font-mono">
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">PAID REV</div>
              <div className="text-xl text-bone font-bold mt-0.5">₹{revenuePaid}</div>
            </div>
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">TO VERIFY</div>
              <div className="text-xl text-stamp font-bold mt-0.5">{pendingVerify}</div>
            </div>
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">TO PRINT</div>
              <div className="text-xl text-bone font-bold mt-0.5">{toPrint}</div>
            </div>
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">LIVE SKUS</div>
              <div className="text-xl text-bone font-bold mt-0.5">{liveProducts}</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 font-mono">
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">LIVE SKUS</div>
              <div className="text-xl text-bone font-bold mt-0.5">{liveProducts}</div>
            </div>
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">FOLDERS</div>
              <div className="text-xl text-bone font-bold mt-0.5">{folders.length}</div>
            </div>
            <div className="border border-wire bg-surface px-3.5 py-3">
              <div className="text-[9px] text-muted uppercase">SUBCATEGORIES</div>
              <div className="text-xl text-kraft font-bold mt-0.5">{subfolders.length}</div>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable mobile-safe tabs (Architects strictly see Catalog, Upload, Folders ONLY) */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {(isAdmin
          ? [
              { id: "orders" as Tab, label: `ORDERS (${orders.length})`, icon: Package },
              { id: "upload" as Tab, label: "UPLOAD DESIGN", icon: Upload },
              { id: "catalog" as Tab, label: `CATALOG (${products.length})`, icon: Layers },
              { id: "folders" as Tab, label: `FOLDERS (${folders.length})`, icon: Folder },
              { id: "sales" as Tab, label: `SALES (${salesList.length})`, icon: Tag },
              { id: "appearance" as Tab, label: "APPEARANCE", icon: Snowflake },
              { id: "members" as Tab, label: `MEMBERS (${members.length})`, icon: Users },
              { id: "codes" as Tab, label: `CLAIM CODES (${codes.length})`, icon: QrCode },
            ]
          : [
              { id: "catalog" as Tab, label: `CATALOG (${products.length})`, icon: Layers },
              { id: "upload" as Tab, label: "UPLOAD DESIGN", icon: Upload },
              { id: "folders" as Tab, label: `FOLDERS (${folders.length})`, icon: Folder },
            ]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 px-3.5 sm:px-4 py-2.5 font-mono text-[10px] tracking-[0.15em] uppercase border inline-flex items-center gap-2 transition-colors ${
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

      {/* ORDERS TAB (Admin ONLY) */}
      {isAdmin && tab === "orders" && (
        <div className="space-y-4">
          {/* Search + Status Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search #TRQ code, name, IG, or hostel..."
                className="w-full bg-surface border border-wire pl-9 pr-3 py-2 font-mono text-[11px] text-bone placeholder:text-muted/70 focus:outline-none focus:border-bone"
              />
            </div>
            <select
              value={orderFilter}
              onChange={(e) =>
                setOrderFilter(e.target.value as "all" | DbOrder["payment_status"])
              }
              className="bg-surface border border-wire px-3 py-2 font-mono text-[10px] uppercase text-bone focus:outline-none focus:border-bone"
            >
              <option value="all">ALL PAYMENTS</option>
              <option value="pending_verification">PENDING VERIFICATION</option>
              <option value="paid">PAID</option>
              <option value="cancelled">CANCELLED</option>
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="border border-wire bg-surface py-16 text-center font-mono text-xs text-muted">
              NO ORDERS MATCHING THIS VIEW.
            </div>
          ) : (
            <>
              {/* Mobile stacked cards */}
              <div className="md:hidden space-y-3">
                {filteredOrders.map((o) => (
                  <div
                    key={o.id}
                    className="border border-wire bg-surface p-4 space-y-3 font-mono text-[11px]"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-wire">
                      <div>
                        <div className="text-sm text-bone font-bold">{o.order_code}</div>
                        <div className="text-[9px] text-muted">
                          {new Date(o.created_at).toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="text-base text-stamp font-bold">₹{o.total_amount}</div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-bone font-bold">{o.customer_name}</div>
                      <div className="text-[10px] text-muted">{o.customer_email}</div>
                      {o.ig_handle && (
                        <a
                          href={`https://instagram.com/${o.ig_handle.replace(/^@/, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-stamp inline-flex items-center gap-1"
                        >
                          @{o.ig_handle.replace(/^@/, "")} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      <div className="text-[10px] text-bone/80 pt-1">{o.address}</div>
                    </div>

                    <div className="bg-ink border border-wire/70 p-2.5 space-y-1">
                      {(o.order_items ?? []).map((it) => (
                        <div key={it.id} className="text-[10px] text-bone/90">
                          {it.title_snapshot} ({it.variant}) × {it.quantity}
                        </div>
                      ))}
                      {o.note && (
                        <div className="text-[9px] text-kraft pt-1">NOTE: {o.note}</div>
                      )}
                    </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (o.payment_status === "paid") {
                              updateOrderField(o.id, {
                                payment_status: "pending_verification",
                              });
                            } else {
                              setApprovingOrder(o);
                            }
                          }}
                          className={`py-2 px-2.5 border text-[10px] font-bold uppercase flex items-center justify-between transition-colors ${
                            o.payment_status === "paid"
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                              : "border-stamp/70 bg-stamp/10 text-stamp"
                          }`}
                        >
                          <span>{o.payment_status === "paid" ? "PAID" : "UNPAID"}</span>
                          <span
                            className={`w-7 h-3.5 rounded-full relative inline-flex items-center transition-colors ${
                              o.payment_status === "paid" ? "bg-emerald-500" : "bg-wire"
                            }`}
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full bg-bone transition-transform ${
                                o.payment_status === "paid" ? "translate-x-4" : "translate-x-0.5"
                              }`}
                            />
                          </span>
                        </button>
                        <select
                          value={o.fulfillment_status}
                          onChange={(e) =>
                            updateOrderField(o.id, {
                              fulfillment_status: e.target.value as FulfillmentStage,
                            })
                          }
                          className="bg-ink border border-wire px-2 py-2 text-[10px] text-bone uppercase"
                        >
                          {FULFILLMENT_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {o.dispatch_date && (
                        <div className="text-[9px] text-emerald-400">
                          DISPATCH: {o.dispatch_date}
                          {o.xp_awarded ? ` · +${o.xp_awarded} XP CREDITED` : ""}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={() => downloadOrderZip(o)}
                          disabled={zippingId === o.id}
                          className="flex-1 py-2 border border-wire text-bone text-[10px] uppercase inline-flex items-center justify-center gap-1 hover:border-bone disabled:opacity-50"
                        >
                          <Download className="w-3 h-3" />{" "}
                          {zippingId === o.id ? "ZIPPING..." : "ZIP"}
                        </button>
                        <button
                          onClick={() =>
                            copyText(
                              `${o.order_code} | ${o.customer_name} | ₹${o.total_amount} | ${o.address}`,
                              o.order_code
                            )
                          }
                          className="flex-1 py-2 border border-wire text-bone text-[10px] uppercase inline-flex items-center justify-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> COPY
                        </button>
                        {o.payment_status !== "paid" && (
                          <button
                            onClick={() => setDeletingOrder(o)}
                            className="px-3 py-2 border border-stamp/60 text-stamp text-[10px] uppercase inline-flex items-center justify-center hover:bg-stamp hover:text-bone"
                            aria-label={`Delete unpaid order ${o.order_code}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                  </div>
                ))}
              </div>

              {/* Desktop full table */}
              <div className="hidden md:block border border-wire bg-surface overflow-x-auto">
                <table className="w-full text-left font-mono text-[11px] min-w-[880px]">
                  <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
                    <tr>
                      <th className="px-4 py-3">CODE</th>
                      <th className="px-4 py-3">CUSTOMER</th>
                      <th className="px-4 py-3">ITEMS</th>
                      <th className="px-4 py-3">TOTAL</th>
                      <th className="px-4 py-3">PAYMENT</th>
                      <th className="px-4 py-3">FULFILLMENT</th>
                      <th className="px-4 py-3 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-wire">
                    {filteredOrders.map((o) => (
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
                            <a
                              href={`https://instagram.com/${o.ig_handle.replace(/^@/, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-stamp inline-flex items-center gap-1 hover:underline"
                            >
                              @{o.ig_handle.replace(/^@/, "")}
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                          <div className="text-[10px] text-bone/70 mt-1 max-w-[200px]">
                            {o.address}
                          </div>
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
                          <button
                            type="button"
                            onClick={() => {
                              if (o.payment_status === "paid") {
                                updateOrderField(o.id, {
                                  payment_status: "pending_verification",
                                });
                              } else {
                                setApprovingOrder(o);
                              }
                            }}
                            className={`px-2.5 py-1.5 border text-[10px] font-bold uppercase inline-flex items-center gap-2 transition-colors ${
                              o.payment_status === "paid"
                                ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                                : "border-stamp/70 bg-stamp/10 text-stamp"
                            }`}
                            title="Toggle payment verified / pending (RLS admin-only)"
                          >
                            <span>{o.payment_status === "paid" ? "PAID" : "UNPAID"}</span>
                            <span
                              className={`w-7 h-3.5 rounded-full relative inline-flex items-center transition-colors ${
                                o.payment_status === "paid" ? "bg-emerald-500" : "bg-wire"
                              }`}
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-full bg-bone transition-transform ${
                                  o.payment_status === "paid" ? "translate-x-4" : "translate-x-0.5"
                                }`}
                              />
                            </span>
                          </button>
                          {o.dispatch_date && (
                            <div className="text-[9px] text-emerald-400 mt-1">
                              {o.dispatch_date}
                              {o.xp_awarded ? ` · +${o.xp_awarded} XP` : ""}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap gap-1 max-w-[230px]">
                            {FULFILLMENT_STAGES.map((st) => {
                              const active = o.fulfillment_status === st.key;
                              return (
                                <button
                                  key={st.key}
                                  type="button"
                                  onClick={() =>
                                    updateOrderField(o.id, {
                                      fulfillment_status: st.key,
                                    })
                                  }
                                  className={`px-2 py-1 border text-[9px] uppercase font-bold transition-colors ${
                                    active
                                      ? st.key === "delivered"
                                        ? "border-emerald-500 bg-emerald-500/20 text-emerald-400"
                                        : "border-stamp bg-stamp text-bone"
                                      : "border-wire bg-ink text-muted hover:border-bone hover:text-bone"
                                  }`}
                                >
                                  {st.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-right whitespace-nowrap space-x-1.5">
                          <button
                            onClick={() => downloadOrderZip(o)}
                            disabled={zippingId === o.id}
                            className="px-2 py-1.5 border border-wire text-bone hover:border-bone text-[9px] uppercase inline-flex items-center gap-1 disabled:opacity-50"
                            title="Download order images + summary ZIP"
                          >
                            <Download className="w-3 h-3" />
                            {zippingId === o.id ? "..." : "ZIP"}
                          </button>
                          <button
                            onClick={() =>
                              copyText(
                                `${o.order_code} | ${o.customer_name} | ₹${o.total_amount} | ${o.address}`,
                                o.order_code
                              )
                            }
                            className="p-1.5 border border-wire text-bone hover:border-bone"
                            title="Copy order summary"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {o.payment_status !== "paid" && (
                            <button
                              onClick={() => setDeletingOrder(o)}
                              className="p-1.5 border border-stamp/60 text-stamp hover:bg-stamp hover:text-bone"
                              title="Delete unpaid order"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* UPLOAD DESIGN TAB */}
      {tab === "upload" && (
        <form
          onSubmit={handlePublish}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 border border-wire bg-surface p-5 sm:p-8"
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
                category === "instant_film_polaroid" ? (
                  <div className="polaroid-frame mx-auto max-w-[220px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Instant Film Polaroid Preview"
                      className="w-full aspect-[4/4.3] object-cover"
                    />
                    <div className="pt-2 font-mono text-[9px] text-ink uppercase">
                      INSTANT FILM PREVIEW
                    </div>
                  </div>
                ) : category === "polaroid" ? (
                  <div className="mx-auto max-w-[180px] aspect-[1/1.414] bg-ink border border-wire p-1.5 shadow-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Miniature A4 Polaroid Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="mx-auto max-w-[210px] aspect-[1/1.414] bg-ink border border-wire/80 p-2 shadow-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Poster Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )
              ) : (
                <div className="py-10 sm:py-12 space-y-2">
                  <Upload className="w-7 h-7 text-stamp mx-auto" />
                  <div className="font-mono text-xs text-bone">
                    TAP TO UPLOAD DESIGN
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
                  onChange={(e) => {
                    const next = e.target.value as ProductCat;
                    setCategory(next);
                    if (next === "instant_film_polaroid" || next === "polaroid") {
                      setPrice(25);
                    } else if (next === "poster_a5") {
                      setPrice(45);
                    } else if (next === "poster_a4") {
                      setPrice(70);
                    } else if (next === "poster_a3") {
                      setPrice(90);
                    }
                  }}
                  className="w-full bg-ink border border-wire px-2.5 py-2.5 font-mono text-[11px] text-bone"
                >
                  <option value="instant_film_polaroid">Instant Film Polaroid</option>
                  <option value="polaroid">Polaroids</option>
                  <option value="poster_a4">Poster A4</option>
                  <option value="poster_a3">Poster A3</option>
                  <option value="poster_a5">Poster A5</option>
                  <option value="blind_drop">Blind Drop</option>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <div className="space-y-3">
                <div>
                  <label className="block font-mono text-[10px] text-muted uppercase mb-1.5">
                    FOLDER / CATEGORY (E.G. MUSIC)
                  </label>
                  <select
                    value={selectedFolderId}
                    onChange={(e) => {
                      setSelectedFolderId(e.target.value);
                      setSelectedSubfolderId("");
                    }}
                    className="w-full bg-ink border border-wire px-3 py-2.5 font-mono text-xs text-bone"
                  >
                    <option value="">No Folder (Unfiled)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedFolderId &&
                  subfolders.some((sf) => sf.category_id === selectedFolderId) && (
                    <div>
                      <label className="block font-mono text-[10px] text-kraft uppercase mb-1.5">
                        SUBCATEGORY
                      </label>
                      <select
                        value={selectedSubfolderId}
                        onChange={(e) => setSelectedSubfolderId(e.target.value)}
                        className="w-full bg-ink border border-kraft/60 px-3 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-kraft"
                      >
                        <option value="">None (Top of Folder)</option>
                        {subfolders
                          .filter((sf) => sf.category_id === selectedFolderId)
                          .map((sf) => (
                            <option key={sf.id} value={sf.id}>
                              {sf.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
              </div>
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
              className="btn-fluid w-full sm:w-auto bg-stamp text-bone px-8 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase hover:bg-stampDark disabled:opacity-60"
            >
              {uploading ? "UPLOADING TO SUPABASE..." : "PUBLISH TO LIVE CATALOG"}
            </button>
          </div>
        </form>
      )}

      {/* CATALOG TAB */}
      {tab === "catalog" && (
        <>
          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="border border-wire bg-surface p-3.5 flex gap-3 font-mono text-[11px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image_url}
                  alt={p.title}
                  className="w-16 h-20 object-cover bg-concrete border border-wire shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-bone font-bold truncate">{p.title}</div>
                      <div className="text-[9px] text-muted uppercase">
                        {p.category} · ₹{p.price} · +{p.xp_reward} XP
                      </div>
                    </div>
                    <button
                      onClick={() => deleteProduct(p)}
                      className="text-muted hover:text-stamp p-1 shrink-0"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <select
                        value={p.folder_id ?? ""}
                        onChange={(e) => assignFolder(p, e.target.value)}
                        className="w-full bg-ink border border-wire px-2 py-1 text-[10px] text-bone"
                      >
                        <option value="">No Folder</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      {p.folder_id && subfolders.some((sf) => sf.category_id === p.folder_id) && (
                        <select
                          value={p.subcategory_id ?? ""}
                          onChange={(e) => assignSubfolder(p, e.target.value)}
                          className="w-full bg-ink border border-kraft/40 px-2 py-1 text-[10px] text-kraft"
                        >
                          <option value="">No Sub-folder</option>
                          {subfolders
                            .filter((sf) => sf.category_id === p.folder_id)
                            .map((sf) => (
                              <option key={sf.id} value={sf.id}>
                                ↳ {sf.name}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                    <button
                      onClick={() => toggleActive(p)}
                      className={
                        p.is_active
                          ? "stamp-solid shrink-0"
                          : "stamp-badge border-muted text-muted shrink-0"
                      }
                    >
                      {p.is_active ? "LIVE" : "HIDDEN"}
                    </button>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => adjustStock(p, -1)}
                      className="px-2 py-0.5 border border-wire"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-bone">
                      {p.stock_qty ?? "∞"}
                    </span>
                    <button
                      onClick={() => adjustStock(p, 1)}
                      className="px-2 py-0.5 border border-wire"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block border border-wire bg-surface overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] min-w-[740px]">
              <thead className="border-b border-wire text-muted uppercase text-[10px] bg-ink">
                <tr>
                  <th className="px-4 py-3">PREVIEW</th>
                  <th className="px-4 py-3">TITLE</th>
                  <th className="px-4 py-3">CATEGORY</th>
                  <th className="px-4 py-3">FOLDER</th>
                  <th className="px-4 py-3">PRICE</th>
                  <th className="px-4 py-3">XP</th>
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
                    <td className="px-4 py-2.5 space-y-1">
                      <select
                        value={p.folder_id ?? ""}
                        onChange={(e) => assignFolder(p, e.target.value)}
                        className="block bg-ink border border-wire px-2 py-1 text-[10px] text-bone max-w-[140px] w-full"
                      >
                        <option value="">Unfiled</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      {p.folder_id && subfolders.some((sf) => sf.category_id === p.folder_id) && (
                        <select
                          value={p.subcategory_id ?? ""}
                          onChange={(e) => assignSubfolder(p, e.target.value)}
                          className="block bg-ink border border-kraft/40 px-2 py-1 text-[10px] text-kraft max-w-[140px] w-full"
                        >
                          <option value="">No sub-folder</option>
                          {subfolders
                            .filter((sf) => sf.category_id === p.folder_id)
                            .map((sf) => (
                              <option key={sf.id} value={sf.id}>
                                ↳ {sf.name}
                              </option>
                            ))}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-bone">₹{p.price}</td>
                    <td className="px-4 py-2.5 text-stamp">+{p.xp_reward}</td>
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
                        className={
                          p.is_active
                            ? "stamp-solid"
                            : "stamp-badge border-muted text-muted"
                        }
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
        </>
      )}

      {/* FOLDERS TAB (CATEGORY FOLDERS LIKE MUSIC, CINEMA, CARS...) */}
      {tab === "folders" && (() => {
        const openedFolder = openedFolderId
          ? folders.find((f) => f.id === openedFolderId) ?? null
          : null;

        if (openedFolder) {
          const folderSubs = subfolders.filter(
            (sf) => sf.category_id === openedFolder.id
          );
          const folderProducts = products.filter(
            (p) => p.folder_id === openedFolder.id
          );
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setOpenedFolderId(null)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] uppercase text-muted hover:text-bone border border-wire px-3 py-2 bg-surface"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> BACK TO FOLDERS
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolderId(openedFolder.id);
                      setSelectedSubfolderId("");
                      setTab("upload");
                    }}
                    className="bg-stamp text-bone px-4 py-2 font-mono text-[10px] font-bold tracking-[0.14em] uppercase hover:bg-stampDark"
                  >
                    + UPLOAD DESIGN HERE
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFolder(openedFolder)}
                    className="border border-wire text-muted hover:border-stamp hover:text-stamp p-2"
                    aria-label={`Delete folder ${openedFolder.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="border border-wire bg-surface p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-wire">
                  <Folder className="w-6 h-6 text-stamp shrink-0" />
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl tracking-wide text-bone leading-none">
                      {openedFolder.name}
                    </h2>
                    <div className="font-mono text-[10px] text-muted mt-1">
                      /{openedFolder.slug} · {folderProducts.length} design
                      {folderProducts.length === 1 ? "" : "s"} ·{" "}
                      {folderSubs.length} subcategor
                      {folderSubs.length === 1 ? "y" : "ies"}
                    </div>
                  </div>
                </div>

                {/* Create Subcategory Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createSubfolder(openedFolder);
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    required
                    value={newSubNames[openedFolder.id] ?? ""}
                    onChange={(e) =>
                      setNewSubNames((prev) => ({
                        ...prev,
                        [openedFolder.id]: e.target.value,
                      }))
                    }
                    placeholder={`Create subcategory inside ${openedFolder.name} (e.g. Naruto, Radiohead)`}
                    className="flex-1 bg-ink border border-wire px-3.5 py-2.5 font-mono text-xs text-bone placeholder:text-muted/60 focus:outline-none focus:border-kraft"
                  />
                  <button
                    type="submit"
                    className="bg-kraft text-ink px-5 py-2.5 font-mono text-[10px] font-bold tracking-[0.14em] uppercase hover:opacity-90 shrink-0"
                  >
                    + CREATE SUBCATEGORY
                  </button>
                </form>

                {/* Subcategories Grid */}
                {folderSubs.length === 0 ? (
                  <div className="border border-dashed border-wire bg-ink/50 py-10 text-center font-mono text-[11px] text-muted uppercase">
                    No subcategories yet. Create one above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {folderSubs.map((sf) => {
                      const sfCount = products.filter(
                        (p) => p.subcategory_id === sf.id
                      ).length;
                      return (
                        <div
                          key={sf.id}
                          className="border border-kraft/40 bg-ink p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="font-display text-xl text-kraft tracking-wide truncate">
                              ↳ {sf.name}
                            </div>
                            <div className="font-mono text-[10px] text-muted mt-0.5">
                              {sfCount} design{sfCount === 1 ? "" : "s"}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteSubfolder(sf)}
                            className="text-muted hover:text-stamp p-1.5 border border-wire hover:border-stamp"
                            aria-label={`Delete subcategory ${sf.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-5">
            <form
              onSubmit={createFolder}
              className="border border-wire bg-surface p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  NEW FOLDER NAME
                </label>
                <input
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Music, Anime, Cars"
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  SHORT DESCRIPTION (OPTIONAL)
                </label>
                <input
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="What kind of designs belong in this folder?"
                  className="w-full bg-ink border border-wire px-3 py-2 text-xs text-bone"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-2 bg-stamp text-bone py-2.5 sm:py-2 font-mono text-[10px] font-bold tracking-[0.14em] uppercase hover:bg-stampDark inline-flex items-center justify-center gap-1.5"
              >
                <FolderPlus className="w-3.5 h-3.5" /> CREATE
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {folders.map((f) => {
                const count = products.filter((p) => p.folder_id === f.id).length;
                const subCount = subfolders.filter(
                  (sf) => sf.category_id === f.id
                ).length;
                return (
                  <div
                    key={f.id}
                    onClick={() => setOpenedFolderId(f.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenedFolderId(f.id);
                      }
                    }}
                    className="border border-wire bg-surface p-5 flex flex-col justify-between gap-4 hover:border-stamp transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Folder className="w-5 h-5 text-stamp shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display text-2xl tracking-wide text-bone leading-none truncate">
                            {f.name}
                          </div>
                          <div className="font-mono text-[9px] text-muted mt-1">
                            /{f.slug} · {subCount} subcategor
                            {subCount === 1 ? "y" : "ies"}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFolder(f);
                        }}
                        className="text-muted hover:text-stamp p-1"
                        aria-label={`Delete folder ${f.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {f.description && (
                      <p className="text-xs text-muted leading-relaxed">
                        {f.description}
                      </p>
                    )}

                    <div className="pt-3 border-t border-wire flex items-center justify-between font-mono text-[10px]">
                      <span className="text-bone font-bold">
                        {count} DESIGN{count === 1 ? "" : "S"}
                      </span>
                      <span className="text-kraft uppercase font-bold">
                        OPEN FOLDER →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* SALES TAB (Admin ONLY) */}
      {isAdmin && tab === "sales" && (
        <div className="space-y-6">
          <form
            onSubmit={saveSale}
            className="border border-wire bg-surface p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl tracking-wide uppercase">
                {editingSaleId ? "EDIT SALE" : "CREATE SALE"}
              </h2>
              {editingSaleId && (
                <button
                  type="button"
                  onClick={resetSaleForm}
                  className="font-mono text-[10px] text-muted hover:text-bone uppercase"
                >
                  CANCEL EDIT
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  SALE TITLE
                </label>
                <input
                  required
                  value={saleTitle}
                  onChange={(e) => setSaleTitle(e.target.value)}
                  placeholder="MIDNIGHT DROP SALE"
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  APPLIES TO
                </label>
                <select
                  value={saleAppliesTo}
                  onChange={(e) => setSaleAppliesTo(e.target.value as SaleRule["applies_to"])}
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                >
                  <option value="polaroids_only">Polaroids only</option>
                  <option value="a4_only">A4 poster only</option>
                  <option value="a3_only">A3 poster only</option>
                  <option value="all_posters">All posters</option>
                  <option value="all_items">All items</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  DISCOUNT TYPE
                </label>
                <select
                  value={saleType}
                  onChange={(e) => setSaleType(e.target.value as SaleRule["discount_type"])}
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="freebie">Freebie one-liner</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {saleType === "percentage" ? (
                <div>
                  <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                    DISCOUNT %
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={90}
                    value={salePercent}
                    onChange={(e) => setSalePercent(Number(e.target.value))}
                    className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                    FREEBIE TEXT (SHOWN IN RED)
                  </label>
                  <input
                    required
                    value={saleFreebie}
                    onChange={(e) => setSaleFreebie(e.target.value)}
                    placeholder="1 Polaroid free with 2 A4 posters"
                    className="w-full bg-ink border border-wire px-3 py-2 text-xs text-bone"
                  />
                </div>
              )}
              <div>
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  START DATE &amp; TIME
                </label>
                <input
                  type="datetime-local"
                  required
                  value={saleStart}
                  onChange={(e) => setSaleStart(e.target.value)}
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                />
              </div>
              <div>
                <label className="block font-mono text-[9px] text-muted uppercase mb-1">
                  END DATE &amp; TIME
                </label>
                <input
                  type="datetime-local"
                  required
                  value={saleEnd}
                  onChange={(e) => setSaleEnd(e.target.value)}
                  className="w-full bg-ink border border-wire px-3 py-2 font-mono text-xs text-bone"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-fluid bg-stamp text-bone px-7 py-2.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase hover:bg-stampDark"
            >
              {editingSaleId ? "UPDATE SALE" : "PUBLISH SALE"}
            </button>
          </form>

          <div className="space-y-3">
            {salesList.length === 0 ? (
              <div className="border border-wire bg-surface py-12 text-center font-mono text-xs text-muted">
                NO SALES CREATED YET.
              </div>
            ) : (
              salesList.map((s) => (
                <div
                  key={s.id}
                  className="border border-wire bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[11px]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-xl text-bone tracking-wide">
                        {s.title}
                      </span>
                      {s.discount_type === "percentage" ? (
                        <span className="bg-[#FACC15] text-ink px-2 py-0.5 text-[10px] font-bold">
                          {s.discount_percent}% OFF
                        </span>
                      ) : (
                        <span className="text-stamp text-[10px] font-bold">
                          {s.freebie_text}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted uppercase">
                      {s.applies_to.replace(/_/g, " ")} ·{" "}
                      {new Date(s.starts_at).toLocaleString("en-IN")} →{" "}
                      {new Date(s.ends_at).toLocaleString("en-IN")}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSaleActive(s)}
                      className={
                        s.is_active
                          ? "stamp-solid"
                          : "stamp-badge border-muted text-muted"
                      }
                    >
                      {s.is_active ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditSale(s)}
                      className="p-2 border border-wire text-bone hover:border-bone"
                      aria-label="Edit sale"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSale(s)}
                      className="p-2 border border-stamp/60 text-stamp hover:bg-stamp hover:text-bone"
                      aria-label="Delete sale"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* APPEARANCE TAB (Admin ONLY) */}
      {isAdmin && tab === "appearance" && (
        <div className="border border-wire bg-surface p-6 sm:p-8 max-w-xl space-y-5">
          <div className="space-y-1">
            <span className="stamp-badge">LIVE THEME CONTROLS</span>
            <h2 className="font-display text-3xl tracking-wide uppercase">
              APPEARANCE
            </h2>
            <p className="text-xs text-muted font-mono">
              Toggle visual effects live across the entire site (syncs via Supabase).
            </p>
          </div>

          <div className="border border-wire bg-ink p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Snowflake className={`w-5 h-5 ${snowfallOn ? "text-bone" : "text-muted"}`} />
              <div>
                <div className="font-mono text-xs font-bold text-bone uppercase">
                  Falling Snowflakes
                </div>
                <div className="font-mono text-[10px] text-muted">
                  Tiny GPU dots (22 particles — low-end phone safe).
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleSnowfall}
              className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-2 transition-colors ${
                snowfallOn
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                  : "border-wire bg-surface text-muted"
              }`}
            >
              <span>{snowfallOn ? "ON" : "OFF"}</span>
              <span
                className={`w-7 h-3.5 rounded-full relative inline-flex items-center transition-colors ${
                  snowfallOn ? "bg-emerald-500" : "bg-wire"
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-bone transition-transform ${
                    snowfallOn ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* CLAIM CODES TAB (Admin ONLY) */}
      {isAdmin && tab === "codes" && (
        <div className="space-y-5">
          <form
            onSubmit={createClaimCode}
            className="border border-wire bg-surface p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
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
              className="sm:col-span-2 bg-stamp text-bone py-2.5 sm:py-2 font-mono text-[10px] font-bold tracking-[0.16em] uppercase hover:bg-stampDark"
            >
              ADD CODE
            </button>
          </form>

          <div className="border border-wire bg-surface overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] min-w-[480px]">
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
                      <td className="px-4 py-3 text-bone font-bold whitespace-nowrap">
                        <button
                          onClick={() => copyText(c.code, c.code)}
                          className="inline-flex items-center gap-1.5 hover:text-stamp"
                        >
                          {c.code} <Copy className="w-3 h-3 opacity-60" />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-stamp">+{c.xp_reward}</td>
                      <td className="px-4 py-3 text-muted">{c.perk_text}</td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={
                            c.is_claimed
                              ? "stamp-badge border-muted text-muted"
                              : "stamp-solid"
                          }
                        >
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

      {/* MEMBERS & RANKS TAB (Admin ONLY) */}
      {isAdmin && tab === "members" && (
        <div className="space-y-6">
          {/* Dedicated The Council Members section */}
          <div className="border border-kraft/60 bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="bg-kraft text-ink font-mono text-[9px] font-bold tracking-[0.16em] uppercase px-2 py-0.5 inline-flex items-center gap-1 mb-1.5">
                  <Crown className="w-3 h-3" /> THE COUNCIL ({councilMembers.length})
                </span>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wide uppercase">
                  THE COUNCIL MEMBERS
                </h2>
                <p className="font-mono text-[10px] text-muted mt-1">
                  15% discount automatically applied on orders above ₹200 with 2+ posters, or Polaroid-only orders above ₹200.
                </p>
              </div>
            </div>

            {councilMembers.length === 0 ? (
              <div className="border border-wire bg-ink/60 px-4 py-6 text-center font-mono text-[11px] text-muted uppercase">
                No members in The Council yet. Promote someone below.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {councilMembers.map((m) => (
                  <div
                    key={m.id}
                    className="border border-kraft/40 bg-ink p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-lg text-bone tracking-wide truncate">
                        {m.username}
                      </div>
                      <div className="font-mono text-[10px] text-muted truncate">
                        {m.email}
                      </div>
                      <div className="font-mono text-[9px] text-kraft mt-1">
                        LVL {m.level} · {m.current_xp} XP
                      </div>
                    </div>
                    <button
                      disabled={updatingMemberId === m.id}
                      onClick={() => updateMemberRole(m, "default")}
                      className="shrink-0 border border-wire px-2.5 py-1.5 font-mono text-[9px] uppercase text-muted hover:border-stamp hover:text-stamp disabled:opacity-50"
                    >
                      REMOVE
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Search & manage all member ranks */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display text-2xl tracking-wide uppercase">
                SEARCH EMAIL &amp; ASSIGN RANK
              </h3>
              <div className="relative w-full sm:w-80">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by email or username..."
                  className="w-full bg-surface border border-wire pl-9 pr-3 py-2 font-mono text-[11px] text-bone placeholder:text-muted/70 focus:outline-none focus:border-bone"
                />
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="border border-wire bg-surface py-12 text-center font-mono text-xs text-muted uppercase">
                No matching accounts found.
              </div>
            ) : (
              <div className="border border-wire bg-surface divide-y divide-wire">
                {filteredMembers.map((m) => {
                  const role: SpecialRole = m.special_role || "default";
                  const busy = updatingMemberId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-xl text-bone tracking-wide truncate">
                            {m.username}
                          </span>
                          {role === "admin" ? (
                            <span className="stamp-solid text-[8px] py-0.5 px-1.5 inline-flex items-center gap-1">
                              <ShieldCheck className="w-2.5 h-2.5" /> ADMIN
                            </span>
                          ) : role === "architect" ? (
                            <span className="bg-bone text-ink font-mono text-[8px] font-bold tracking-[0.14em] uppercase py-0.5 px-1.5 inline-flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5 text-stamp" /> ARCHITECT
                            </span>
                          ) : role === "council" ? (
                            <span className="bg-kraft text-ink font-mono text-[8px] font-bold tracking-[0.14em] uppercase py-0.5 px-1.5 inline-flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5" /> THE COUNCIL
                            </span>
                          ) : (
                            <span className="stamp-badge text-[8px] py-0.5 px-1.5">
                              {m.rank}
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-muted truncate mt-0.5">
                          {m.email} · LVL {m.level} ({m.current_xp} XP)
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {(
                          [
                            { id: "default" as SpecialRole, label: "DEFAULT" },
                            { id: "council" as SpecialRole, label: "THE COUNCIL" },
                            { id: "architect" as SpecialRole, label: "ARCHITECT" },
                            { id: "admin" as SpecialRole, label: "ADMIN" },
                          ] as const
                        ).map((opt) => {
                          const active = role === opt.id;
                          return (
                            <button
                              key={opt.id}
                              disabled={busy || active}
                              onClick={() => updateMemberRole(m, opt.id)}
                              className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase border transition-colors disabled:cursor-default ${
                                active
                                  ? opt.id === "architect"
                                    ? "bg-bone text-ink border-bone font-bold"
                                    : opt.id === "council"
                                    ? "bg-kraft text-ink border-kraft font-bold"
                                    : opt.id === "admin"
                                    ? "bg-stamp text-bone border-stamp font-bold"
                                    : "bg-bone text-ink border-bone font-bold"
                                  : "bg-ink text-muted border-wire hover:border-bone hover:text-bone disabled:opacity-50"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Confirm Order Approval + Dispatch Date Modal */}
      {approvingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm backdrop-in"
            onClick={() => !confirmBusy && setApprovingOrder(null)}
          />
          <form
            onSubmit={confirmApproveOrder}
            className="relative w-full max-w-sm bg-ink border border-stamp p-6 space-y-5 shadow-2xl modal-in"
          >
            <button
              type="button"
              onClick={() => setApprovingOrder(null)}
              className="absolute top-4 right-4 text-muted hover:text-bone"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5">
              <span className="stamp-solid">CONFIRM PAYMENT</span>
              <h2 className="font-display text-3xl tracking-wide uppercase">
                CONFIRM ORDER?
              </h2>
              <p className="font-mono text-[11px] text-muted">
                {approvingOrder.order_code} · {approvingOrder.customer_name} ·{" "}
                <strong className="text-bone">₹{approvingOrder.total_amount}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
                DISPATCH DATE (INCLUDED IN EMAIL)
              </label>
              <input
                type="date"
                required
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full bg-surface border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-bone"
              />
            </div>

            <p className="font-mono text-[10px] text-muted leading-relaxed">
              Clicking YES marks this order{" "}
              <strong className="text-emerald-400">PAID</strong>, moves it to{" "}
              <strong className="text-bone">Order Confirmed</strong> on the
              buyer&rsquo;s <strong>My Orders</strong> tracker, and credits XP
              server-side.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setApprovingOrder(null)}
                className="py-2.5 border border-wire text-bone font-mono text-[11px] uppercase hover:border-bone disabled:opacity-50"
              >
                NO
              </button>
              <button
                type="submit"
                disabled={confirmBusy}
                className="py-2.5 bg-stamp text-bone font-mono text-[11px] font-bold uppercase hover:bg-stampDark disabled:opacity-50"
              >
                {confirmBusy ? "APPROVING..." : "YES, CONFIRM"}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Confirm Order Deletion Modal */}
      {deletingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm backdrop-in"
            onClick={() => !deleteBusy && setDeletingOrder(null)}
          />
          <div className="relative w-full max-w-sm bg-ink border border-stamp p-6 space-y-5 shadow-2xl modal-in">
            <div className="space-y-2">
              <span className="stamp-solid">UNPAID ORDER</span>
              <h2 className="font-display text-3xl tracking-wide uppercase">
                Do you confirm order deletion?
              </h2>
              <p className="font-mono text-[11px] text-muted">
                {deletingOrder.order_code} · {deletingOrder.customer_name} · ₹
                {deletingOrder.total_amount}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeletingOrder(null)}
                className="py-2.5 border border-wire text-bone font-mono text-[11px] uppercase hover:border-bone disabled:opacity-50"
              >
                NO
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={confirmDeleteOrder}
                className="py-2.5 bg-stamp text-bone font-mono text-[11px] font-bold uppercase hover:bg-stampDark disabled:opacity-50"
              >
                {deleteBusy ? "DELETING..." : "YES, DELETE"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Folder / Subcategory Deletion Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm backdrop-in"
            onClick={() => !pendingDeleteBusy && setPendingDelete(null)}
          />
          <div className="relative w-full max-w-sm bg-ink border border-stamp p-6 space-y-5 shadow-2xl modal-in">
            <div className="space-y-2">
              <span className="stamp-solid">
                {pendingDelete.kind === "folder" ? "DELETE CATEGORY" : "DELETE SUBCATEGORY"}
              </span>
              <h2 className="font-display text-3xl tracking-wide uppercase">
                Confirm Deletion?
              </h2>
              <p className="font-mono text-[11px] text-muted leading-relaxed">
                Are you sure you want to delete{" "}
                <strong className="text-bone">
                  {pendingDelete.item.name}
                </strong>
                ?{" "}
                {pendingDelete.kind === "folder"
                  ? "Any subcategories inside will also be removed. Your designs stay safe (they become unfiled)."
                  : "Your designs stay safe and will remain in the parent folder."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={pendingDeleteBusy}
                onClick={() => setPendingDelete(null)}
                className="py-2.5 border border-wire text-bone font-mono text-[11px] uppercase hover:border-bone disabled:opacity-50"
              >
                NO, CANCEL
              </button>
              <button
                type="button"
                disabled={pendingDeleteBusy}
                onClick={confirmPendingDelete}
                className="py-2.5 bg-stamp text-bone font-mono text-[11px] font-bold uppercase hover:bg-stampDark disabled:opacity-50"
              >
                {pendingDeleteBusy ? "DELETING..." : "YES, DELETE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
