"use client";

import React from "react";
import Link from "next/link";
import { Plus, RotateCw } from "lucide-react";
import type { Product } from "@/lib/types";
import { ArchiveArtwork } from "./ArchiveArtwork";
import { useStore } from "./StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, playSound } = useStore();
  const [flipped, setFlipped] = React.useState(false);
  const isPoster = product.category === "posters";
  const defaultVariant = product.variants[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({
      key: `${product.id}-${defaultVariant.id}`,
      productId: product.id,
      slug: product.slug,
      code: product.code,
      title: product.title,
      variantLabel: defaultVariant.label,
      unitPrice: defaultVariant.price,
      qty: 1,
      art: product.art,
      imageUrl: product.imageUrl,
      accentHex: product.accentHex,
    });
  };

  const handleFlip = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFlipped((v) => !v);
    playSound("paper");
  };

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col border border-wire bg-surface hover:border-bone transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
    >
      {/* Visual container */}
      <div className="relative p-5 sm:p-6 bg-[#101010] border-b border-wire flex items-center justify-center aspect-[4/5] overflow-hidden">
        {product.badge && (
          <span
            className={`absolute top-3 left-3 z-10 ${
              product.badge === "SEALED" || product.badge === "ISSUE 01"
                ? "stamp-solid"
                : "stamp-badge bg-ink/80"
            }`}
          >
            {product.badge}
          </span>
        )}

        {!isPoster && (
          <button
            onClick={handleFlip}
            className="btn-fluid absolute top-3 right-3 z-10 bg-ink/85 border border-wire text-bone/80 px-2 py-1 font-mono text-[9px] tracking-[0.14em] uppercase flex items-center gap-1 hover:border-bone hover:text-bone"
            aria-label={`Flip ${product.title}`}
            title="Inspect reverse side"
          >
            <RotateCw className="w-2.5 h-2.5" /> {flipped ? "FRONT" : "BACK"}
          </button>
        )}

        <button
          onClick={handleQuickAdd}
          className="btn-fluid absolute bottom-3 right-3 z-10 bg-ink/90 border border-wire text-bone px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase flex items-center gap-1 opacity-100 sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 hover:bg-stamp hover:border-stamp"
          aria-label={`Quick add ${product.title}`}
        >
          <Plus className="w-3 h-3" /> ADD
        </button>

        {isPoster ? (
          <div className="w-[82%] h-[88%] border border-wire shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
            <ArchiveArtwork
              variant={product.art}
              code={product.code}
              imageUrl={product.imageUrl}
            />
          </div>
        ) : (
          <div className="flip-stage w-[78%]">
            <div className={`flip-inner ${flipped ? "is-flipped" : ""}`}>
              {/* Front face */}
              <div className="flip-face polaroid-frame w-full group-hover:shadow-[0_26px_48px_rgba(0,0,0,0.65)]">
                <div className="aspect-[4/4.3] w-full overflow-hidden">
                  <ArchiveArtwork
                    variant={product.art}
                    code={product.code}
                    imageUrl={product.imageUrl}
                  />
                </div>
                <div className="pt-2.5 flex items-center justify-between font-mono text-[9px] tracking-[0.1em] text-ink/70 uppercase">
                  <span className="truncate pr-2">{product.code}</span>
                  <span>₹25/EA</span>
                </div>
              </div>

              {/* Back face (stamped archive reverse) */}
              <div className="flip-face flip-back absolute inset-0 polaroid-frame bg-[#ebe4d7] flex flex-col justify-between p-4 text-ink">
                <div className="flex justify-between items-center font-mono text-[8px] tracking-[0.18em] text-ink/60">
                  <span>REVERSE</span>
                  <span>{product.code}</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/tarqroom-logo.png"
                    alt=""
                    className="w-11 h-11 rounded-full object-contain opacity-90"
                  />
                  <div className="font-mono text-[8px] tracking-[0.14em] text-ink/80 uppercase">
                    SPACE FOR PRIVATE NOTE
                  </div>
                  <div className="w-full border-b border-dashed border-ink/30" />
                  <div className="w-4/5 border-b border-dashed border-ink/30" />
                </div>
                <div className="font-mono text-[8px] tracking-[0.14em] text-stamp text-center uppercase">
                  SEALED IN KRAFT · NO REPRINTS
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Info block */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="font-mono text-[9px] tracking-[0.16em] text-muted uppercase">
            {product.editionLabel}
          </div>
          <h3 className="font-display text-xl tracking-wide text-bone mt-1 group-hover:text-stamp transition-colors leading-tight">
            {product.title}
          </h3>
          <p className="text-xs text-muted mt-1">{product.subtitle}</p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-wire/70">
          <div className="font-mono text-xs text-bone font-bold">
            ₹{defaultVariant.price}
            {isPoster && (
              <span className="text-[10px] text-muted font-normal ml-1.5">
                – ₹{product.variants[product.variants.length - 1].price}
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
            {defaultVariant.label}
          </span>
        </div>
      </div>
    </Link>
  );
}
