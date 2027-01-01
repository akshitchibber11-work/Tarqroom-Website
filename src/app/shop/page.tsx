"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Folder, ChevronDown } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCategory } from "@/lib/types";

const TABS: { id: "all" | ProductCategory; label: string }[] = [
  { id: "all", label: "ALL ARCHIVE" },
  { id: "polaroid-issues", label: "POLAROID ISSUES" },
  { id: "letter-gifting", label: "LETTER & GIFTING" },
  { id: "blind-drops", label: "BLIND DROPS" },
  { id: "posters", label: "POSTERS (A5/A4/A3)" },
];

function ShopContent() {
  const { products, folders, subfolders } = useStore();
  const searchParams = useSearchParams();
  const initialCat = (searchParams.get("cat") as "all" | ProductCategory) || "all";
  const initialFolder = searchParams.get("folder") || "all";
  const initialSub = searchParams.get("sub") || "all";

  const [category, setCategory] = React.useState<"all" | ProductCategory>(initialCat);
  const [folderId, setFolderId] = React.useState<string>(initialFolder);
  const [subfolderId, setSubfolderId] = React.useState<string>(initialSub);
  const [query, setQuery] = React.useState("");
  const [isMobile, setIsMobile] = React.useState(false);
  const [visibleCount, setVisibleCount] = React.useState(16);

  React.useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      setVisibleCount((prev) => (mobile ? Math.min(prev, 4) : Math.max(prev, 16)));
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const pageSize = isMobile ? 4 : 16;

  React.useEffect(() => {
    setVisibleCount(pageSize);
  }, [category, folderId, subfolderId, query, pageSize]);

  React.useEffect(() => {
    const paramCat = searchParams.get("cat") as "all" | ProductCategory | null;
    if (paramCat) setCategory(paramCat);
    const paramFolder = searchParams.get("folder");
    if (paramFolder) setFolderId(paramFolder);
    const paramSub = searchParams.get("sub");
    if (paramSub) setSubfolderId(paramSub);
  }, [searchParams]);

  const activeSubfolders =
    folderId === "all"
      ? []
      : subfolders.filter((s) => s.category_id === folderId);
  const activeFolderObj = folders.find((f) => f.id === folderId);

  const filtered = products.filter((p) => {
    const matchCat = category === "all" || p.category === category;
    const matchFolder = folderId === "all" || p.folderId === folderId;
    const matchSub =
      subfolderId === "all" ||
      folderId === "all" ||
      p.subcategoryId === subfolderId;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.subtitle.toLowerCase().includes(q);
    return matchCat && matchFolder && matchSub && matchQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-wire">
        <div>
          <span className="stamp-badge mb-3">CATALOG INDEX</span>
          <h1 className="font-display text-5xl sm:text-6xl tracking-wide uppercase leading-none">
            THE ARCHIVE
          </h1>
          <p className="text-sm text-muted mt-2 max-w-lg">
            Polaroid issues at ₹25/frame (sets of 9 &amp; 18). Archival prints at
            A5 ₹45, A4 ₹70, and A3 ₹90.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SEARCH CODE OR TITLE..."
            className="w-full bg-surface border border-wire pl-10 pr-3 py-2.5 font-mono text-[11px] tracking-[0.1em] text-bone placeholder:text-muted/70 focus:outline-none focus:border-bone"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 pt-6 pb-3">
        {TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setCategory(tab.id)}
              className={`px-4 py-2 font-mono text-[10px] tracking-[0.16em] uppercase border transition-colors ${
                active
                  ? "bg-stamp text-bone border-stamp"
                  : "bg-surface text-bone/80 border-wire hover:border-bone"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        <span className="ml-auto self-center font-mono text-[10px] tracking-[0.16em] text-muted">
          {filtered.length} RELEASE(S)
        </span>
      </div>

      {/* Folder chips (dynamic from Supabase `public.categories`) */}
      {folders.length > 0 && (
        <div className="space-y-2.5 pb-6">
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <button
              onClick={() => {
                setFolderId("all");
                setSubfolderId("all");
              }}
              className={`shrink-0 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase border inline-flex items-center gap-1.5 transition-colors ${
                folderId === "all"
                  ? "border-bone bg-bone text-ink font-bold"
                  : "border-wire bg-ink text-muted hover:text-bone hover:border-bone"
              }`}
            >
              <Folder className="w-3 h-3" /> ALL FOLDERS
            </button>
            {folders.map((f) => {
              const active = folderId === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setFolderId(f.id);
                    setSubfolderId("all");
                  }}
                  className={`shrink-0 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase border inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? "border-stamp bg-stamp/15 text-stamp font-bold"
                      : "border-wire bg-ink text-bone/80 hover:border-stamp hover:text-stamp"
                  }`}
                >
                  <Folder className="w-3 h-3" /> {f.name}
                </button>
              );
            })}
          </div>

          {/* Row 3: Sub-folder chips (progressive reveal — only when active folder has subfolders) */}
          {activeSubfolders.length > 0 && (
            <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <button
                onClick={() => setSubfolderId("all")}
                className={`shrink-0 px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border transition-colors ${
                  subfolderId === "all"
                    ? "border-kraft bg-kraft text-ink font-bold"
                    : "border-wire bg-surface text-muted hover:text-bone hover:border-kraft"
                }`}
              >
                ALL {activeFolderObj?.name ?? "SUBFOLDERS"}
              </button>
              {activeSubfolders.map((sf) => {
                const active = subfolderId === sf.id;
                return (
                  <button
                    key={sf.id}
                    onClick={() => setSubfolderId(sf.id)}
                    className={`shrink-0 px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border transition-colors ${
                      active
                        ? "border-kraft bg-kraft/20 text-kraft font-bold"
                        : "border-wire bg-surface text-bone/80 hover:border-kraft hover:text-kraft"
                    }`}
                  >
                    ↳ {sf.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="border border-wire bg-surface py-20 text-center space-y-3">
          <div className="stamp-badge">NO MATCHES</div>
          <p className="text-sm text-muted">
            Try clearing your search or switching archive category.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {filtered.slice(0, visibleCount).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="pt-8 text-center">
              <button
                onClick={() => setVisibleCount((prev) => prev + pageSize)}
                className="btn-fluid inline-flex items-center gap-2 border border-wire bg-surface px-6 sm:px-8 py-3 font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-bone hover:border-stamp hover:text-stamp"
              >
                <ChevronDown className="w-4 h-4" />
                LOAD MORE (+{Math.min(pageSize, filtered.length - visibleCount)})
              </button>
              <div className="mt-2 font-mono text-[10px] text-muted uppercase tracking-[0.14em]">
                SHOWING {Math.min(visibleCount, filtered.length)} OF {filtered.length}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-6 py-20 font-mono text-xs text-muted">
          LOADING ARCHIVE...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
