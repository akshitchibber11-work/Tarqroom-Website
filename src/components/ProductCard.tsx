"use client";

import React from "react";
import Link from "next/link";
import { Plus, RotateCw } from "lucide-react";
import type { Product, SaleRule } from "@/lib/types";
import { ArchiveArtwork } from "./ArchiveArtwork";
import { useStore } from "./StoreProvider";

function findMatchingSale(product: Product, sales: SaleRule[]): SaleRule | null {
  const raw = product.rawCategory ?? (product.category === "posters" ? "poster" : "polaroid");
  for (const sale of sales) {
    if (sale.applies_to === "all_items") return sale;
    if (
      sale.applies_to === "polaroids_only" &&
      (raw === "polaroid" || raw === "instant_film_polaroid" || product.category === "polaroid-issues")
    ) {
      return sale;
    }
    if (sale.applies_to === "a4_only" && raw === "poster_a4") return sale;
    if (sale.applies_to === "a3_only" && raw === "poster_a3") return sale;
    if (
      sale.applies_to === "all_posters" &&
      (raw === "poster" || raw === "poster_a4" || raw === "poster_a3" || raw === "poster_a5" || product.category === "posters")
    ) {
      return sale;
    }
  }
  return null;
}

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, playSound, sales } = useStore();
  const [flipped, setFlipped] = React.useState(false);
  const raw = product.rawCategory ?? (product.category === "posters" ? "poster" : "instant_film_polaroid");
  const isInstantFilm = raw === "instant_film_polaroid" || product.category === "letter-gifting";
  const isPoster = product.category === "posters";
  const isMiniA4Polaroid = raw === "polaroid" && !isInstantFilm && !isPoster;
  const defaultVariant = product.variants[0];

  const matchedSale = findMatchingSale(product, sales);
  const percentOff =
    matchedSale?.discount_type === "percentage" && matchedSale.discount_percent
      ? matchedSale.discount_percent
      : null;
  const salePrice = percentOff
    ? Math.max(1, Math.round(defaultVariant.price * (1 - percentOff / 100)))
    : defaultVariant.price;
  const freebieLine =
    matchedSale?.discount_type === "freebie" && matchedSale.freebie_text
      ? matchedSale.freebie_text
      : null;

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
      <div className="relative p-3 sm:p-6 bg-[#101010] border-b border-wire flex items-center justify-center aspect-[4/5] overflow-hidden">
        {/* Yellow % discount ribbon */}
        {percentOff ? (
          <span className="absolute top-3 left-3 z-20 bg-[#FACC15] text-ink px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] uppercase shadow-md">
            {percentOff}% OFF
          </span>
        ) : (
          product.badge && (
            <span
              className={`absolute top-3 left-3 z-10 ${
                product.badge === "SEALED" || product.badge === "ISSUE 01"
                  ? "stamp-solid"
                  : "stamp-badge bg-ink/80"
              }`}
            >
              {product.badge}
            </span>
          )
        )}

        {isInstantFilm && (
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
          className="btn-fluid absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-10 bg-ink/90 border border-wire text-bone px-2 py-1 sm:px-2.5 sm:py-1.5 font-mono text-[9px] sm:text-[10px] tracking-[0.14em] uppercase flex items-center gap-1 opacity-100 sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 hover:bg-stamp hover:border-stamp"
          aria-label={`Quick add ${product.title}`}
        >
          <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> ADD
        </button>

        {isPoster ? (
          /* Zoomed-out clean poster frame (shows full design without heavy crop) */
          <div className="w-[74%] aspect-[1/1.414] bg-ink border border-wire/80 p-1.5 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
            <ArchiveArtwork
              variant={product.art}
              code={product.code}
              imageUrl={product.imageUrl}
            />
          </div>
        ) : isMiniA4Polaroid ? (
          /* Regular Polaroid: sleek miniature A4 portrait (no thick white chin) */
          <div className="w-[62%] aspect-[1/1.414] bg-ink border border-wire p-1 shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]">
            <ArchiveArtwork
              variant={product.art}
              code={product.code}
              imageUrl={product.imageUrl}
            />
          </div>
        ) : (
          /* Instant Film Polaroid: classic white border frame + 3D flip back */
          <div className="flip-stage w-[76%]">
            <div className={`flip-inner ${flipped ? "is-flipped" : ""}`}>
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
                <div className="font-mono text-[8px] tracking-[0.06em] text-stamp text-center leading-snug font-bold">
                  All Orders Printed In Premium Quality 300 GSM Card Stock. Lasts Forever!
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Info block */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-1.5 sm:gap-2.5">
        <div>
          <div className="font-mono text-[8px] sm:text-[9px] tracking-[0.14em] text-muted uppercase truncate">
            {product.editionLabel}
          </div>
          <h3 className="font-display text-sm sm:text-xl tracking-wide text-bone mt-0.5 sm:mt-1 group-hover:text-stamp transition-colors leading-tight line-clamp-2">
            {product.title}
          </h3>
          <p className="hidden sm:block text-xs text-muted mt-1">{product.subtitle}</p>
          {freebieLine && (
            <p className="font-mono text-[9px] sm:text-[10px] text-stamp font-bold mt-1 leading-snug">
              {freebieLine}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-1.5 sm:pt-2 border-t border-wire/70">
          <div className="font-mono text-[10px] sm:text-xs font-bold flex items-center gap-1.5 sm:gap-2">
            {percentOff ? (
              <>
                <span className="text-muted line-through font-normal">
                  ₹{defaultVariant.price}
                </span>
                <span className="text-[#FACC15]">₹{salePrice}</span>
              </>
            ) : (
              <span className="text-bone">
                <span className="sm:hidden text-[9px] text-muted font-normal mr-1">MRP</span>
                ₹{defaultVariant.price}
                {isPoster && product.variants.length > 1 && (
                  <span className="hidden sm:inline text-[10px] text-muted font-normal ml-1.5">
                    – ₹{product.variants[product.variants.length - 1].price}
                  </span>
                )}
              </span>
            )}
          </div>
          <span className="hidden sm:inline font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
            {defaultVariant.label}
          </span>
        </div>
      </div>
    </Link>
  );
}
