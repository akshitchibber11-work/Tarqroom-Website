/**
 * Supabase adapter (Auth + Postgres + Storage).
 *
 * When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
 * in `.env.local`, the storefront automatically fetches your real catalog and
 * resolves poster / Polaroid design visuals from the `product-designs` bucket.
 *
 * See `SUPABASE_SCHEMA.sql` in the project root for the exact table + bucket setup.
 */

import type { ArtVariant, Product, ProductCategory, ProductVariant, UserSession } from "./types";

export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_DESIGNS_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_DESIGNS_BUCKET ?? "product-designs";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

interface SupabaseProductRow {
  id: string;
  slug: string;
  code: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  category: ProductCategory;
  art?: ArtVariant | null;
  accent_hex?: string | null;
  image_path?: string | null;
  image_url?: string | null;
  badge?: string | null;
  edition_label?: string | null;
  stock?: number | null;
  featured?: boolean | null;
  variants?: ProductVariant[] | null;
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

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      code: row.code,
      title: row.title,
      subtitle: row.subtitle ?? "",
      description: row.description ?? "",
      category: row.category,
      art: row.art ?? (row.category === "posters" ? "red-darkroom" : "after-hours"),
      accentHex: row.accent_hex ?? "#D92B2B",
      imageUrl: resolveSupabaseDesignUrl(row.image_url ?? row.image_path),
      badge: row.badge ?? undefined,
      editionLabel: row.edition_label ?? "EDITION 01",
      stock: typeof row.stock === "number" ? row.stock : 25,
      featured: Boolean(row.featured),
      variants:
        Array.isArray(row.variants) && row.variants.length > 0
          ? row.variants
          : row.category === "posters"
          ? [
              { id: "a5", label: "A5 Print", price: 45, unitNote: "Desk / Shelf" },
              { id: "a4", label: "A4 Print", price: 70, unitNote: "Wall Classic" },
              { id: "a3", label: "A3 Print", price: 90, unitNote: "Statement Anchor" },
            ]
          : [
              { id: "set-9", label: "Set of 9 Frames", price: 225, unitNote: "₹25 / frame" },
              { id: "set-18", label: "Double Roll (18)", price: 450, unitNote: "₹25 / frame" },
            ],
    }));
  } catch {
    return null;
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
