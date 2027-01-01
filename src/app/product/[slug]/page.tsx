"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Package,
  ShieldCheck,
  Mail,
  Maximize2,
  X,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { ProductCard } from "@/components/ProductCard";
import type { RawProductCategory } from "@/lib/types";

interface FormatOption {
  id: RawProductCategory;
  label: string;
  price: number;
  note: string;
  frame: "instant" | "mini-a4" | "poster";
}

const FORMAT_OPTIONS: FormatOption[] = [
  {
    id: "instant_film_polaroid",
    label: "Instant Film Polaroid",
    price: 25,
    note: "Classic White Border",
    frame: "instant",
  },
  {
    id: "polaroid",
    label: "Polaroid",
    price: 25,
    note: "Mini A4 Print",
    frame: "mini-a4",
  },
  {
    id: "poster_a5",
    label: "A5 Poster",
    price: 45,
    note: "Desk / Shelf",
    frame: "poster",
  },
  {
    id: "poster_a4",
    label: "A4 Poster",
    price: 70,
    note: "Wall Classic",
    frame: "poster",
  },
  {
    id: "poster_a3",
    label: "A3 Poster",
    price: 90,
    note: "Statement Anchor",
    frame: "poster",
  },
];

function getInitialFormat(raw?: RawProductCategory, fallbackPrice?: number): RawProductCategory {
  if (raw === "instant_film_polaroid") return "instant_film_polaroid";
  if (raw === "polaroid") return "polaroid";
  if (raw === "poster_a5" || fallbackPrice === 45) return "poster_a5";
  if (raw === "poster_a3" || fallbackPrice === 90) return "poster_a3";
  return "poster_a4";
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { products, subfolders, addToCart } = useStore();

  const decodedSlug = React.useMemo(() => {
    try {
      return decodeURIComponent(params.slug ?? "").trim().toLowerCase();
    } catch {
      return (params.slug ?? "").trim().toLowerCase();
    }
  }, [params.slug]);

  const product = products.find(
    (p) => p.slug.trim().toLowerCase() === decodedSlug
  );
  const [formatId, setFormatId] = React.useState<RawProductCategory>("poster_a4");
  const [giftNote, setGiftNote] = React.useState("");
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  React.useEffect(() => {
    if (product) {
      setFormatId(getInitialFormat(product.rawCategory, product.variants[0]?.price));
    }
  }, [product]);

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <div className="stamp-badge">NOT FOUND</div>
        <h1 className="font-display text-4xl">RELEASE NOT IN ARCHIVE</h1>
        <Link
          href="/shop"
          className="inline-block bg-bone text-ink px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase"
        >
          BACK TO SHOP
        </Link>
      </div>
    );
  }

  const activeFormat =
    FORMAT_OPTIONS.find((f) => f.id === formatId) ?? FORMAT_OPTIONS[3];

  const productSubfolder = product.subcategoryId
    ? subfolders.find((sf) => sf.id === product.subcategoryId)
    : undefined;

  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);

  const handleAdd = () => {
    addToCart({
      key: `${product.id}-${activeFormat.id}-${giftNote.trim().slice(0, 12)}`,
      productId: product.id,
      slug: product.slug,
      code: product.code,
      title: product.title,
      variantLabel: activeFormat.label,
      unitPrice: activeFormat.price,
      qty: 1,
      art: product.art,
      imageUrl: product.imageUrl,
      accentHex: product.accentHex,
      giftNote: giftNote.trim() || undefined,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-muted hover:text-bone mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> BACK TO ARCHIVE
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Live Category-Aware Preview Stage + Full Image Trigger */}
        <div className="lg:col-span-6 relative bg-[#101010] border border-wire p-6 sm:p-12 flex flex-col items-center justify-center min-h-[420px]">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 bg-ink/90 border border-wire px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-bone hover:border-stamp hover:text-stamp transition-colors"
          >
            <Maximize2 className="w-3 h-3" /> FULL PREVIEW
          </button>

          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="w-full flex items-center justify-center focus:outline-none cursor-zoom-in"
            aria-label="Open full image preview"
          >
            {activeFormat.frame === "instant" ? (
              <div className="polaroid-frame w-full max-w-[300px] rotate-[-1deg] hover:rotate-0 transition-transform duration-300">
                <div className="aspect-[4/4.3] w-full overflow-hidden">
                  <ArchiveArtwork
                    variant={product.art}
                    code={product.code}
                    imageUrl={product.imageUrl}
                    fit="contain"
                  />
                </div>
                <div className="pt-3 flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-ink">
                  <span className="font-bold truncate pr-2">{product.title}</span>
                  <span className="text-stamp font-bold shrink-0">₹25</span>
                </div>
              </div>
            ) : activeFormat.frame === "mini-a4" ? (
              <div className="w-full max-w-[230px] aspect-[1/1.414] bg-ink border border-wire p-1.5 shadow-2xl transition-all duration-300">
                <ArchiveArtwork
                  variant={product.art}
                  code={product.code}
                  imageUrl={product.imageUrl}
                  fit="contain"
                />
              </div>
            ) : (
              <div
                className={`w-full aspect-[1/1.414] bg-ink border border-wire p-2 shadow-2xl transition-all duration-300 ${
                  activeFormat.id === "poster_a5"
                    ? "max-w-[250px]"
                    : activeFormat.id === "poster_a3"
                    ? "max-w-[360px]"
                    : "max-w-[310px]"
                }`}
              >
                <ArchiveArtwork
                  variant={product.art}
                  code={product.code}
                  imageUrl={product.imageUrl}
                  fit="contain"
                />
              </div>
            )}
          </button>

          <div className="mt-5 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
            {activeFormat.label} · 300 GSM Card Stock
          </div>
          {productSubfolder && (
            <Link
              href={`/shop?folder=${encodeURIComponent(productSubfolder.category_id)}&sub=${encodeURIComponent(productSubfolder.id)}`}
              className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-stamp hover:text-bone underline underline-offset-4 transition-colors"
            >
              View Similar Designs from {productSubfolder.name} →
            </Link>
          )}
        </div>

        {/* Details & Format Switcher */}
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            {product.badge && <span className="stamp-solid">{product.badge}</span>}
            <span className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
              {product.editionLabel}
            </span>
          </div>

          <div>
            <h1 className="font-display text-4xl sm:text-6xl tracking-wide leading-[0.94] uppercase">
              {product.title}
            </h1>
            <p className="text-sm font-mono text-muted mt-2 tracking-[0.06em]">
              {product.subtitle}
            </p>
          </div>

          <div className="font-display text-4xl text-bone">
            ₹{activeFormat.price}
            <span className="font-mono text-xs text-muted font-normal ml-3 uppercase tracking-[0.14em]">
              {activeFormat.label} · {activeFormat.note}
            </span>
          </div>

          <p className="text-sm sm:text-base text-bone/80 leading-relaxed max-w-lg">
            {product.description}
          </p>

          {/* Format / Preview Toggle (changes both live frame preview & price!) */}
          <div className="space-y-2.5 pt-2">
            <div className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
              SWITCH FORMAT &amp; PREVIEW
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {FORMAT_OPTIONS.map((opt) => {
                const active = opt.id === activeFormat.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormatId(opt.id)}
                    className={`p-3 border text-left transition-colors ${
                      active
                        ? "border-stamp bg-stamp/10 text-bone"
                        : "border-wire bg-surface text-bone/80 hover:border-bone"
                    }`}
                  >
                    <div className="font-mono text-[11px] font-bold tracking-[0.04em] leading-snug">
                      {opt.label}
                    </div>
                    <div className="font-mono text-xs text-muted mt-0.5">
                      ₹{opt.price} · {opt.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional back-of-envelope / letter note */}
          <div className="space-y-2">
            <label className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase flex items-center gap-1.5">
              <Mail className="w-3 h-3 text-stamp" />
              OPTIONAL LETTER / GIFT NOTE (FREE)
            </label>
            <textarea
              rows={2}
              maxLength={140}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder="Write a short message, date, or lyric to slip inside the kraft envelope..."
              className="w-full bg-surface border border-wire px-3.5 py-2.5 text-sm text-bone placeholder:text-muted/60 focus:outline-none focus:border-bone"
            />
          </div>

          <button
            onClick={handleAdd}
            className="btn-fluid w-full sm:w-auto px-10 py-4 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.2em] uppercase hover:bg-stampDark"
          >
            ADD TO BAG — ₹{activeFormat.price}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-wire font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
            <div className="flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-stamp shrink-0" />
              300 GSM CARD STOCK
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-stamp shrink-0" />
              BIDHOLI · KANDOLI · PONDHA · PREMNAGAR
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-stamp shrink-0" />
              FREE DROP ₹499+
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-wire">
          <h2 className="font-display text-3xl tracking-wide uppercase mb-6">
            PAIR IT WITH
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Full Image Preview Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/95 flex items-center justify-center p-4 sm:p-8 backdrop-in"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 z-10 p-2.5 bg-ink border border-wire text-bone hover:border-stamp hover:text-stamp"
            aria-label="Close full image preview"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-4xl w-full h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {product.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={product.imageUrl}
                alt={product.title}
                className="max-w-full max-h-full object-contain border border-wire shadow-2xl"
              />
            ) : (
              <div className="w-full max-w-md aspect-[3/4] border border-wire">
                <ArchiveArtwork
                  variant={product.art}
                  code={product.code}
                  fit="contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
