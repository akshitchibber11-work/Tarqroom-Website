"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Mail,
  Package,
  Smartphone,
  Grid3x3,
  BookOpen,
  Sparkles,
  Upload,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { EXHAUSTED_RELEASES } from "@/lib/catalog";

const POLAROID_USES = [
  {
    icon: Mail,
    title: "LETTER GIFTING",
    code: "01",
    desc: "Photo on the front. A date, lyric, or private letter on the back. Sealed inside a raw kraft envelope.",
  },
  {
    icon: Grid3x3,
    title: "WALL GRID KITS",
    code: "02",
    desc: "People hang huge posters because grids feel hard. We ship 9- and 18-frame issues built to align cleanly.",
  },
  {
    icon: Package,
    title: "BLIND DROPS",
    code: "03",
    desc: "Stamped mystery envelopes. No previews. No repeats inside a pack. Pure archive roulette.",
  },
  {
    icon: Smartphone,
    title: "PHONE & WALLET",
    code: "04",
    desc: "Clear-case inserts, laptop lids, dashboards, mirrors — Polaroids travel everywhere your room can't.",
  },
  {
    icon: BookOpen,
    title: "ZINE & SCRAPBOOK",
    code: "05",
    desc: "Build physical memory volumes instead of letting 14,000 camera-roll photos die in cloud storage.",
  },
  {
    icon: Sparkles,
    title: "CUSTOM ROLLS",
    code: "06",
    desc: "Upload 9 frames from your own roll, stamp captions & dates, and we publish it like an official issue.",
  },
];

export default function HomePage() {
  const { products, sales, addToCart, user, setAuthOpen } = useStore();

  const realDesigns = React.useMemo(
    () =>
      products.filter(
        (p) =>
          !p.slug.startsWith("custom-") &&
          p.imageUrl &&
          /^https?:\/\//i.test(p.imageUrl) &&
          !p.imageUrl.includes("tarqroom-logo.png")
      ),
    [products]
  );

  const polaroidFeatured = realDesigns
    .filter((p) => p.category !== "posters" && p.featured)
    .slice(0, 6);
  const posters = realDesigns.filter((p) => p.category === "posters").slice(0, 4);
  const blindDrop = realDesigns.find((p) => p.category === "blind-drops");

  // Rotate 3 random REAL uploaded designs from the database every 30 seconds
  const pickThree = React.useCallback((list: typeof products) => {
    if (list.length <= 3) return list;
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, []);

  const [heroTriplet, setHeroTriplet] = React.useState(() => realDesigns.slice(0, 3));
  const [tripletFade, setTripletFade] = React.useState(false);

  React.useEffect(() => {
    if (realDesigns.length === 0) return;
    setHeroTriplet(pickThree(realDesigns));
    const interval = window.setInterval(() => {
      setTripletFade(true);
      window.setTimeout(() => {
        setHeroTriplet(pickThree(realDesigns));
        setTripletFade(false);
      }, 280);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [realDesigns, pickThree]);

  const card1 = heroTriplet[0] ?? realDesigns[0];
  const card2 = heroTriplet[1] ?? realDesigns[1] ?? realDesigns[0];
  const card3 = heroTriplet[2] ?? realDesigns[2] ?? realDesigns[0];

  return (
    <div className="bg-ink text-bone">
      {/* Live Sale Banner (only shown when an active scheduled sale exists) */}
      {sales.length > 0 && (
        <div className="bg-[#FACC15] text-ink border-b border-ink py-2 px-4 text-center font-mono text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase">
          {sales[0].discount_type === "percentage" && sales[0].discount_percent
            ? `${sales[0].title} — ${sales[0].discount_percent}% OFF LIVE NOW`
            : `${sales[0].title} — ${sales[0].freebie_text ?? "LIMITED OFFER LIVE"}`}
        </div>
      )}

      {/* HERO — Raw Cult Archive (tightened desktop padding so quality bar stays visible above fold) */}
      <section className="relative border-b border-wire overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-3 hero-enter" style={{ animationDelay: "40ms" }}>
              <span className="stamp-solid">LOCAL DROPS ONLY</span>
              <span className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
                BIDHOLI · KANDOLI · PONDHA · PREMNAGAR
              </span>
            </div>

            <h1
              className="font-display text-[2.95rem] sm:text-[5rem] lg:text-[6.2rem] leading-[0.88] tracking-tight text-bone uppercase hero-enter"
              style={{ animationDelay: "120ms" }}
            >
              POLAROIDS
              <br />
              FIRST.
              <br />
              <span className="text-stamp">POSTERS</span> ALWAYS.
            </h1>

            <p
              className="text-base sm:text-lg text-bone/75 max-w-xl leading-relaxed hero-enter"
              style={{ animationDelay: "220ms" }}
            >
              We&rsquo;re here to{" "}
              <span className="text-bone font-medium">
                make Polaroids mainstream
              </span>{" "}
              — built for gifting, letters, mirrors, desks, and grids — while
              keeping crisp{" "}
              <span className="text-bone font-medium">
                A5, A4 &amp; A3 posters
              </span>{" "}
              as the foundation of every wall.
            </p>

            {/* Transparent price strip */}
            <div
              className="flex flex-wrap gap-x-6 gap-y-2 py-3 border-y border-wire font-mono text-[11px] tracking-[0.14em] uppercase hero-enter"
              style={{ animationDelay: "300ms" }}
            >
              <span>
                POLAROID <strong className="text-stamp">₹25</strong>
              </span>
              <span className="text-wire">|</span>
              <span>
                A5 <strong className="text-bone">₹45</strong>
              </span>
              <span>
                A4 <strong className="text-bone">₹70</strong>
              </span>
              <span>
                A3 <strong className="text-bone">₹90</strong>
              </span>
            </div>

            <div
              className="flex flex-wrap gap-3 pt-2 hero-enter"
              style={{ animationDelay: "380ms" }}
            >
              <Link
                href="/shop"
                className="btn-fluid bg-stamp text-bone px-7 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase inline-flex items-center gap-2.5 hover:bg-stampDark"
              >
                SHOP ISSUE 01 <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/studio"
                className="btn-fluid border border-bone text-bone px-7 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase inline-flex items-center gap-2.5 hover:bg-bone hover:text-ink"
              >
                <Upload className="w-3.5 h-3.5" /> BUILD YOUR ROLL
              </Link>
            </div>
          </div>

          {/* Right Polaroid stack visual + rotating circular seal */}
          <div className="lg:col-span-5 relative flex items-center justify-center min-h-[320px] sm:min-h-[390px] lg:min-h-[355px] overflow-visible px-2 sm:px-0 mt-6 lg:mt-0">
            {/* Clickable rotating TARQROOM seal pushed up-right — opens Profile Card */}
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="absolute -top-8 right-0 sm:-top-12 sm:-right-8 lg:-top-14 lg:-right-12 w-16 h-16 sm:w-24 sm:h-24 rounded-full z-40 group cursor-pointer focus:outline-none"
              title={user ? "Open your profile card" : "Sign in to view your profile"}
              aria-label="Open TARQROOM profile"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tarqroom-logo.png"
                alt="TARQROOM Official Seal"
                className="w-full h-full rounded-full object-contain animate-spin-slow drop-shadow-[0_12px_28px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-110"
              />
            </button>

            <div
              className={`relative w-full h-full flex items-center justify-center transition-opacity duration-300 ${
                tripletFade ? "opacity-30" : "opacity-100"
              }`}
            >
              {card1 && (
                <Link
                  href={`/product/${card1.slug}`}
                  className="absolute left-0 sm:left-2 top-8 w-32 sm:w-52 polaroid-frame animate-float-a z-10 hover:z-40 hover:scale-[1.04]"
                >
                  <div className="aspect-square">
                    <ArchiveArtwork
                      variant={card1.art}
                      code={card1.code}
                      imageUrl={card1.imageUrl}
                    />
                  </div>
                  <div className="pt-2 font-mono text-[8px] sm:text-[9px] text-ink/80 flex justify-between gap-1 uppercase">
                    <span className="truncate font-bold">{card1.title}</span>
                    <span className="shrink-0">₹{card1.variants[0]?.price ?? 225}</span>
                  </div>
                </Link>
              )}

              {card2 && (
                <Link
                  href={`/product/${card2.slug}`}
                  className="relative w-44 sm:w-64 polaroid-frame animate-float-b z-20 hover:z-40 hover:scale-[1.05]"
                >
                  <div className="aspect-[4/4.3]">
                    <ArchiveArtwork
                      variant={card2.art}
                      code={card2.code}
                      imageUrl={card2.imageUrl}
                    />
                  </div>
                  <div className="pt-2.5 flex items-center justify-between gap-2 font-mono text-[9px] sm:text-[10px] text-ink font-bold uppercase">
                    <span className="truncate">{card2.title}</span>
                    <span className="text-stamp shrink-0">
                      ₹{card2.variants[0]?.price ?? 225}
                    </span>
                  </div>
                </Link>
              )}

              {card3 && (
                <Link
                  href={`/product/${card3.slug}`}
                  className="absolute right-0 sm:right-2 bottom-2 w-32 sm:w-48 polaroid-frame animate-float-c z-30 hover:z-40 hover:scale-[1.04]"
                >
                  <div className="aspect-square">
                    <ArchiveArtwork
                      variant={card3.art}
                      code={card3.code}
                      imageUrl={card3.imageUrl}
                    />
                  </div>
                  <div className="pt-2 font-mono text-[8px] sm:text-[9px] text-ink/80 flex justify-between gap-1 uppercase">
                    <span className="truncate font-bold">{card3.title}</span>
                    <span className="shrink-0">₹{card3.variants[0]?.price ?? 225}</span>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* QUALITY STATEMENT BAR */}
      <section className="border-b border-wire bg-bone text-ink">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 lg:py-8 space-y-2">
          <p className="font-display text-3xl sm:text-5xl lg:text-[3.3rem] leading-[0.98] tracking-wide uppercase">
            YOUR WALLS DESERVE BETTER.{" "}
            <span className="text-stamp">BUILT TO STAY, NOT CURL.</span>
          </p>
          <p className="font-mono text-[11px] sm:text-xs tracking-[0.14em] uppercase text-ink/75 max-w-2xl">
            Thick matte stock. Deep, crisp ink. Cut clean and sealed by hand —
            Polaroids and posters that actually feel worth putting up.
          </p>
        </div>
      </section>

      {/* POLAROID ISSUES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="stamp-badge mb-3">THE FLAGSHIP</span>
              <h2 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
                POLAROID ISSUES
              </h2>
              <p className="text-sm text-muted mt-2 max-w-lg">
                Published in curated sets of 9 (₹225) and 18 (₹450). Zero wasted
                frames, stamped sleeves, ready to gift or grid.
              </p>
            </div>
            <Link
              href="/shop?cat=polaroid-issues"
              className="font-mono text-[11px] tracking-[0.16em] uppercase text-bone hover:text-stamp inline-flex items-center gap-1.5 border-b border-wire pb-1"
            >
              VIEW ALL ARCHIVES <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {polaroidFeatured.map((product, i) => (
            <Reveal key={product.id} delayMs={i * 70}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* BLIND DROP SPOTLIGHT */}
      {blindDrop && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-wire bg-surface">
            <div className="lg:col-span-5 p-8 sm:p-12 bg-[#12100d] flex items-center justify-center border-b lg:border-b-0 lg:border-r border-wire">
              <div className="w-full max-w-xs aspect-[4/5] shadow-2xl border border-wire/60">
                <ArchiveArtwork variant="blind-envelope" code="TRQ-BLD-005" />
              </div>
            </div>
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3">
                <span className="stamp-solid">SEALED</span>
                <span className="font-mono text-[10px] tracking-[0.2em] text-muted">
                  {blindDrop.editionLabel}
                </span>
              </div>
              <h2 className="font-display text-4xl sm:text-6xl tracking-wide leading-[0.92] uppercase">
                DON&rsquo;T CHOOSE.
                <br />
                LET THE <span className="text-stamp">ARCHIVE</span> PICK.
              </h2>
              <p className="text-sm sm:text-base text-muted max-w-lg leading-relaxed">
                Every Blind Drop arrives inside a stamped kraft envelope with 9
                hand-picked Polaroids — zero spoilers, zero duplicates inside a
                pack, and the thrill of opening something physical.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() =>
                    addToCart({
                      key: `${blindDrop.id}-blind-9`,
                      productId: blindDrop.id,
                      slug: blindDrop.slug,
                      code: blindDrop.code,
                      title: blindDrop.title,
                      variantLabel: blindDrop.variants[0].label,
                      unitPrice: blindDrop.variants[0].price,
                      qty: 1,
                      art: blindDrop.art,
                      accentHex: blindDrop.accentHex,
                    })
                  }
                  className="bg-stamp text-bone px-7 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase hover:bg-stampDark transition-colors"
                >
                  SEAL MY PACK — ₹225
                </button>
                <Link
                  href={`/product/${blindDrop.slug}`}
                  className="font-mono text-xs tracking-[0.16em] uppercase text-bone/80 hover:text-bone border-b border-wire pb-1"
                >
                  DETAILS
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* POSTERS FOUNDATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="stamp-badge mb-3">THE FOUNDATION</span>
            <h2 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
              ARCHIVAL PRINTS
            </h2>
            <p className="text-sm text-muted mt-2">
              Anchor pieces designed to pair with your Polaroid wall —{" "}
              <span className="text-bone font-mono text-xs">
                A5 ₹45 · A4 ₹70 · A3 ₹90
              </span>
              .
            </p>
          </div>
          <Link
            href="/shop?cat=posters"
            className="font-mono text-[11px] tracking-[0.16em] uppercase text-bone hover:text-stamp inline-flex items-center gap-1.5 border-b border-wire pb-1"
          >
            SHOP ALL PRINTS <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {posters.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* EXHAUSTED ARCHIVE — sacred scarcity / graveyard */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-wire">
            <div>
              <span className="stamp-badge mb-3 border-muted text-muted">
                THE GRAVEYARD
              </span>
              <h2 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none text-bone/90">
                EXHAUSTED ARCHIVE
              </h2>
              <p className="text-sm text-muted mt-2 max-w-lg">
                Past runs that closed forever. Never reprinted, never discounted.
                When an issue leaves the darkroom, it stays in the ledger.
              </p>
            </div>
            <Link
              href="/vault"
              className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted hover:text-stamp border-b border-wire pb-1"
            >
              ENTER SEAL CODE →
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {EXHAUSTED_RELEASES.map((item, i) => (
            <Reveal key={item.id} delayMs={i * 80}>
              <div className="border border-wire/70 bg-surface/60 p-5 relative overflow-hidden group">
                <div className="relative aspect-[4/4.3] polaroid-frame grayscale contrast-125 opacity-60">
                  <ArchiveArtwork variant={item.art} code={item.code} />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="border-2 border-stamp text-stamp bg-ink/85 px-3 py-1 font-display text-lg tracking-widest -rotate-12">
                      EXHAUSTED
                    </span>
                  </div>
                </div>
                <div className="pt-4 space-y-1">
                  <div className="flex justify-between font-mono text-[9px] tracking-[0.16em] text-muted uppercase">
                    <span>{item.code}</span>
                    <span>{item.retiredDate}</span>
                  </div>
                  <div className="font-display text-xl tracking-wide text-bone/75">
                    {item.title}
                  </div>
                  <div className="font-mono text-[10px] text-stamp/80 uppercase tracking-[0.12em]">
                    {item.runLabel} · NEVER REPRINTED
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* UNBOXING RITUAL — tasteful, zero cost leaks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Reveal>
          <div className="border border-wire kraft-surface p-8 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative overflow-hidden">
            <div className="md:col-span-7 space-y-3">
              <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-ink/70">
                // PACKING RITUAL
              </div>
              <h2 className="font-display text-3xl sm:text-5xl tracking-wide leading-none uppercase text-ink">
                SEALED IN KRAFT.
                <br />
                STAMPED BY HAND.
              </h2>
              <p className="text-sm text-ink/80 max-w-xl leading-relaxed">
                Every TARQROOM order leaves in a protective clear sleeve inside a
                signature raw kraft envelope marked with our archive seal — built
                to feel like receiving a record or a letter, not a courier parcel.
              </p>
              <div className="pt-2">
                <Link
                  href="/studio"
                  className="btn-fluid bg-ink text-bone px-7 py-3.5 font-mono text-xs font-bold tracking-[0.18em] uppercase inline-flex items-center gap-2 hover:bg-stamp"
                >
                  START YOUR ROLL <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="md:col-span-5 flex items-center justify-center md:justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tarqroom-logo.png"
                alt="TARQROOM Official Envelope Seal"
                className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-contain animate-spin-slow drop-shadow-[0_14px_28px_rgba(20,16,11,0.45)]"
              />
            </div>
          </div>
        </Reveal>
      </section>

      {/* 6 WAYS POLAROIDS LIVE */}
      <section className="border-t border-wire bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-12">
            <span className="stamp-badge mb-3">BEYOND THE WALL</span>
            <h2 className="font-display text-4xl sm:text-5xl tracking-wide uppercase leading-none">
              SIX WAYS TO USE A POLAROID
            </h2>
            <p className="text-sm text-muted mt-2">
              A poster lives on one wall. A Polaroid lives in envelopes, phone
              cases, mirrors, letters, and midnight playlists.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-wire">
            {POLAROID_USES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.code}
                  className="p-6 sm:p-8 border-r border-b border-wire hover:bg-concrete/70 transition-colors space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-stamp" />
                    <span className="font-mono text-[10px] tracking-[0.2em] text-muted">
                      /{item.code}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl tracking-wide text-bone">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
