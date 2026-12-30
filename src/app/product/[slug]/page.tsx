"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Package, ShieldCheck, Mail } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { ProductCard } from "@/components/ProductCard";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { products, addToCart } = useStore();

  const product = products.find((p) => p.slug === params.slug);
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [giftNote, setGiftNote] = React.useState("");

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

  const isPoster = product.category === "posters";
  const variant = product.variants[selectedIdx] ?? product.variants[0];
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);

  const handleAdd = () => {
    addToCart({
      key: `${product.id}-${variant.id}-${giftNote.trim().slice(0, 12)}`,
      productId: product.id,
      slug: product.slug,
      code: product.code,
      title: product.title,
      variantLabel: variant.label,
      unitPrice: variant.price,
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
        {/* Preview stage */}
        <div className="lg:col-span-6 bg-[#101010] border border-wire p-8 sm:p-14 flex items-center justify-center min-h-[420px]">
          {isPoster ? (
            <div className="w-full max-w-sm aspect-[3/4] border border-wire shadow-2xl">
              <ArchiveArtwork
                variant={product.art}
                code={product.code}
                imageUrl={product.imageUrl}
              />
            </div>
          ) : (
            <div className="polaroid-frame w-full max-w-xs rotate-[-1deg] hover:rotate-0 transition-transform duration-300">
              <div className="aspect-[4/4.3]">
                <ArchiveArtwork
                  variant={product.art}
                  code={product.code}
                  imageUrl={product.imageUrl}
                />
              </div>
              <div className="pt-3 flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-ink">
                <span className="font-bold">{product.code}</span>
                <span className="text-stamp font-bold">₹25 / FRAME</span>
              </div>
            </div>
          )}
        </div>

        {/* Details & actions */}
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
            ₹{variant.price}
            <span className="font-mono text-xs text-muted font-normal ml-3 uppercase tracking-[0.14em]">
              {variant.unitNote}
            </span>
          </div>

          <p className="text-sm sm:text-base text-bone/80 leading-relaxed max-w-lg">
            {product.description}
          </p>

          {/* Variant selector */}
          <div className="space-y-2.5 pt-2">
            <div className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
              {isPoster ? "SELECT PRINT SIZE" : "SELECT PACK SIZE"}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {product.variants.map((v, i) => {
                const active = i === selectedIdx;
                return (
                  <button
                    key={v.id}
                    onClick={() => setSelectedIdx(i)}
                    className={`p-3 border text-left transition-colors ${
                      active
                        ? "border-stamp bg-stamp/10 text-bone"
                        : "border-wire bg-surface text-bone/80 hover:border-bone"
                    }`}
                  >
                    <div className="font-mono text-[11px] font-bold tracking-[0.08em]">
                      {v.label}
                    </div>
                    <div className="font-mono text-xs text-muted mt-0.5">
                      ₹{v.price} · {v.unitNote}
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
            className="w-full sm:w-auto px-10 py-4 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.2em] uppercase hover:bg-stampDark transition-colors"
          >
            ADD TO BAG — ₹{variant.price}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-wire font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
            <div className="flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-stamp shrink-0" />
              SEALED KRAFT SLEEVE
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
    </div>
  );
}
