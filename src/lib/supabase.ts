/**
 * Supabase adapter (Auth + Postgres + Storage).
 *
 * When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
 * in `.env.local`, the storefront automatically fetches your real catalog and
 * resolves poster / Polaroid design visuals from the `product-designs` bucket.
 *
 * See `SUPABASE_SCHEMA.sql` in the project root for the exact table + bucket setup.
 */

import type {
  ArtVariant,
  CategoryFolder,
  Product,
  ProductCategory,
  ProductVariant,
  RawProductCategory,
  SaleRule,
  SubFolder,
  UserSession,
} from "./types";

export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_DESIGNS_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_DESIGNS_BUCKET ?? "product-designs";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

interface SupabaseProductRow {
  id: string;
  slug: string;
  code?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  category: string;
  folder_id?: string | null;
  subcategory_id?: string | null;
  art?: ArtVariant | null;
  accent_hex?: string | null;
  image_path?: string | null;
  image_url?: string | null;
  badge?: string | null;
  offer_tag?: string | null;
  edition_label?: string | null;
  stock?: number | null;
  stock_qty?: number | null;
  price?: number | null;
  featured?: boolean | null;
  variants?: ProductVariant[] | null;
}

function mapCategory(raw: string): ProductCategory {
  if (raw === "poster" || raw === "posters" || raw === "poster_a4" || raw === "poster_a3" || raw === "poster_a5") {
    return "posters";
  }
  if (raw === "blind_drop" || raw === "blind-drops") return "blind-drops";
  if (raw === "letter-gifting") return "letter-gifting";
  return "polaroid-issues";
}

/**
 * Turns a Supabase Storage path (e.g. "polaroids/issue-01.jpg") into a public URL.
 * If a full https:// URL is already provided, returns it untouched.
 */
export function resolveSupabaseDesignUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("/")) {
    return pathOrUrl;
  }
  if (!SUPABASE_URL) return undefined;
  const clean = pathOrUrl.replace(/^\/+/, "");
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_DESIGNS_BUCKET}/${clean}`;
}

/**
 * Loads live poster & Polaroid releases from Supabase REST API.
 * Returns `null` when Supabase is not configured or the table is empty,
 * so the storefront seamlessly falls back to the local starter catalog.
 */
export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=*&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    const rows: SupabaseProductRow[] = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const HIDDEN_CUSTOM_SLUGS = new Set([
      "custom-polaroid-frame",
      "custom-poster-a5",
      "custom-poster-a4",
      "custom-poster-a3",
    ]);
    const visibleRows = rows.filter((row) => !HIDDEN_CUSTOM_SLUGS.has(row.slug));
    return visibleRows.map((row) => {
      const cat = mapCategory(row.category);
      const stockNum =
        typeof row.stock_qty === "number"
          ? row.stock_qty
          : typeof row.stock === "number"
          ? row.stock
          : 25;
      const basePrice = typeof row.price === "number" && row.price > 0 ? row.price : cat === "posters" ? 70 : 25;
      return {
        id: row.id,
        slug: row.slug,
        code: row.slug.toUpperCase().slice(0, 11),
        title: row.title,
        subtitle: row.subtitle ?? (cat === "posters" ? "Archival Matte Poster" : "Curated Polaroid Release"),
        description: row.description ?? "",
        category: cat,
        rawCategory: row.category as RawProductCategory,
        folderId: row.folder_id ?? null,
        subcategoryId: row.subcategory_id ?? null,
        art: row.art ?? (cat === "posters" ? "red-darkroom" : cat === "blind-drops" ? "blind-envelope" : "after-hours"),
        accentHex: row.accent_hex ?? "#D92B2B",
        imageUrl: resolveSupabaseDesignUrl(row.image_url ?? row.image_path),
        badge: row.offer_tag ?? row.badge ?? undefined,
        editionLabel: row.edition_label ?? `${stockNum} IN STOCK`,
        stock: stockNum,
        featured: row.featured !== false,
        variants:
          Array.isArray(row.variants) && row.variants.length > 0
            ? row.variants
            : [
                {
                  id: "standard",
                  label: cat === "posters" ? "Standard Print" : "Standard Pack",
                  price: basePrice,
                  unitNote: cat === "posters" ? "Archival Matte" : "₹25 / frame",
                },
              ],
      };
    });
  } catch {
    return null;
  }
}

export async function fetchCategoriesFromSupabase(): Promise<CategoryFolder[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/categories?select=id,name,slug,description,created_at&order=name.asc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? (rows as CategoryFolder[]) : [];
  } catch {
    return [];
  }
}

export async function fetchSubcategoriesFromSupabase(): Promise<SubFolder[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/subcategories?select=id,category_id,name,slug,description,created_at&order=name.asc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? (rows as SubFolder[]) : [];
  } catch {
    return [];
  }
}

export async function fetchSiteSettings(): Promise<{ snowfallEnabled: boolean }> {
  if (!isSupabaseConfigured) return { snowfallEnabled: false };
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/site_settings?select=key,value&key=eq.snowfall`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return { snowfallEnabled: false };
    const rows = await res.json();
    const first = Array.isArray(rows) ? rows[0] : null;
    return { snowfallEnabled: Boolean(first?.value?.enabled) };
  } catch {
    return { snowfallEnabled: false };
  }
}

export async function fetchActiveSales(): Promise<SaleRule[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/sales?select=*&is_active=eq.true&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const now = Date.now();
    return (rows as SaleRule[]).filter((s) => {
      const start = new Date(s.starts_at).getTime();
      const end = new Date(s.ends_at).getTime();
      return !Number.isNaN(start) && !Number.isNaN(end) && now >= start && now <= end;
    });
  } catch {
    return [];
  }
}

export async function signInWithGoogleMock(): Promise<UserSession> {
  await new Promise((r) => setTimeout(r, 450));
  const num = String(Math.floor(140 + Math.random() * 60)).padStart(5, "0");
  return {
    name: "Archive Keeper",
    email: "keeper@tarqroom.in",
    memberId: `TRQ-MEM-${num}`,
    provider: "google",
    signedInAt: new Date().toISOString(),
  };
}
