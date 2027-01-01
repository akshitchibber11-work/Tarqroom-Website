"use client";

import React from "react";
import { Upload, Trash2, Sparkles, ShoppingBag, Crop, Plus, Check, ShieldCheck } from "lucide-react";
import { SAMPLE_CUSTOM_FRAMES } from "@/lib/catalog";
import type { ArtVariant } from "@/lib/types";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { useStore } from "@/components/StoreProvider";
import { getSupabaseClient } from "@/lib/supabaseClient";

type StudioFormat =
  | "instant_film_polaroid"
  | "polaroid"
  | "poster_a5"
  | "poster_a4"
  | "poster_a3";

interface StudioFormatMeta {
  id: StudioFormat;
  label: string;
  shortLabel: string;
  price: number;
  productId: string;
  slug: string;
  code: string;
  ratioLabel: string;
  targetRatio: number;
}

const STUDIO_FORMATS: StudioFormatMeta[] = [
  {
    id: "instant_film_polaroid",
    label: "Instant Film Polaroid (White Border)",
    shortLabel: "Instant Film Polaroid (2×3\")",
    price: 25,
    productId: "00000000-0000-4000-8000-000000000025",
    slug: "custom-polaroid-frame",
    code: "TRQ-CUST",
    ratioLabel: "2\" × 3\"",
    targetRatio: 2 / 3,
  },
  {
    id: "polaroid",
    label: "Normal Polaroid (2×3\" Full)",
    shortLabel: "Normal Polaroid (2×3\")",
    price: 25,
    productId: "00000000-0000-4000-8000-000000000025",
    slug: "custom-polaroid-frame",
    code: "TRQ-CUST",
    ratioLabel: "2\" × 3\"",
    targetRatio: 2 / 3,
  },
  {
    id: "poster_a5",
    label: "A5 Poster — ₹45",
    shortLabel: "A5 Poster (Custom)",
    price: 45,
    productId: "00000000-0000-4000-8000-000000000045",
    slug: "custom-poster-a5",
    code: "TRQ-CA5",
    ratioLabel: "A5 (1:1.41)",
    targetRatio: 1 / 1.414,
  },
  {
    id: "poster_a4",
    label: "A4 Poster — ₹70",
    shortLabel: "A4 Poster (Custom)",
    price: 70,
    productId: "00000000-0000-4000-8000-000000000070",
    slug: "custom-poster-a4",
    code: "TRQ-CA4",
    ratioLabel: "A4 (1:1.41)",
    targetRatio: 1 / 1.414,
  },
  {
    id: "poster_a3",
    label: "A3 Poster — ₹90",
    shortLabel: "A3 Poster (Custom)",
    price: 90,
    productId: "00000000-0000-4000-8000-000000000090",
    slug: "custom-poster-a3",
    code: "TRQ-CA3",
    ratioLabel: "A3 (1:1.41)",
    targetRatio: 1 / 1.414,
  },
];

function getFormatMeta(id: StudioFormat): StudioFormatMeta {
  return STUDIO_FORMATS.find((f) => f.id === id) ?? STUDIO_FORMATS[0];
}

interface StudioFrame {
  id: string;
  src: string;
  file?: File;
  name: string; // Saved ONLY for order / ZIP metadata — never printed on Polaroid/Poster
  format: StudioFormat;
  isSample?: boolean;
  fitMode: "cover" | "contain";
  zoom: number;
  posX: number;
  posY: number;
  aspectWarn?: boolean;
}

const SAMPLE_ARTS: ArtVariant[] = [
  "after-hours",
  "raw-cinema",
  "monochrome-roof",
  "analog-heart",
  "jazz-vinyl",
  "midnight-highway",
];

const ROLL_SIZE = 9;

export default function StudioPage() {
  const { addToCart, notify, user, setAuthOpen } = useStore();
  const [defaultFormat, setDefaultFormat] = React.useState<StudioFormat>("instant_film_polaroid");
  const [frames, setFrames] = React.useState<StudioFrame[]>([]);
  const [addedIds, setAddedIds] = React.useState<Record<string, boolean>>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Convert local blob URL to a lightweight persistent data URL so cart survives refresh
  const toPersistentThumb = (url: string): Promise<string> =>
    new Promise((resolve) => {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const maxDim = 560;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(url);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => resolve(url);
      img.src = url;
    });

  const handleAddSingleFrame = async (frame: StudioFrame, index: number) => {
    if (!user) {
      notify("SIGN IN WITH GOOGLE TO ORDER", "stamp");
      setAuthOpen(true);
      return;
    }

    const fmt = getFormatMeta(frame.format);
    const safeLabel = (frame.name.trim() || `frame-${index + 1}`)
      .replace(/[^a-z0-9-_ ]+/gi, "")
      .trim();
    const label = safeLabel.toUpperCase();
    const persistentImg = frame.isSample
      ? undefined
      : await toPersistentThumb(frame.src);

    // Upload full-res original privately into `custom-orders/<uid>/...` (admin & owner ONLY!)
    let privatePath: string | null = null;
    if (frame.file && user.id) {
      const sb = getSupabaseClient();
      if (sb) {
        const ext = frame.file.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileKey = safeLabel.toLowerCase().replace(/\s+/g, "-").slice(0, 24) || `frame-${index + 1}`;
        const storagePath = `${user.id}/${fileKey}-${Date.now()}.${ext}`;
        const { error } = await sb.storage
          .from("custom-orders")
          .upload(storagePath, frame.file, { upsert: true });
        if (!error) {
          privatePath = storagePath;
        }
      }
    }

    addToCart({
      key: `custom-single-${frame.id}-${fmt.id}`,
      productId: fmt.productId,
      slug: fmt.slug,
      code: fmt.code,
      title: label,
      variantLabel: fmt.shortLabel,
      unitPrice: fmt.price,
      qty: 1,
      art: frame.isSample ? (frame.src as ArtVariant) : "after-hours",
      imageUrl: persistentImg,
      accentHex: "#D92B2B",
      customMeta: privatePath
        ? `PRIVATE:${privatePath}`
        : `ZIP LABEL: ${safeLabel}`,
    });
    setAddedIds((prev) => ({ ...prev, [frame.id]: true }));
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const fmt = getFormatMeta(defaultFormat);
    const incoming: StudioFrame[] = [];
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith("image/")) return;
      const objUrl = URL.createObjectURL(file);
      const id = `${Date.now()}-${idx}-${Math.random()}`;
      incoming.push({
        id,
        src: objUrl,
        file,
        name: file.name.replace(/\.[^/.]+$/, "").slice(0, 26) || `frame-${idx + 1}`,
        format: defaultFormat,
        fitMode: "cover",
        zoom: 1,
        posX: 50,
        posY: 50,
      });

      // Check real aspect ratio against selected format so buyers see if their photo needs adjustment
      const probe = new window.Image();
      probe.onload = () => {
        const ratio = probe.width / probe.height;
        const mismatch = Math.abs(ratio - fmt.targetRatio) > 0.22;
        if (mismatch) {
          setFrames((prev) =>
            prev.map((f) => (f.id === id ? { ...f, aspectWarn: true } : f))
          );
        }
      };
      probe.src = objUrl;
    });

    if (incoming.length > 0) {
      setFrames((prev) => [...prev, ...incoming]);
      notify(`ADDED ${incoming.length} FILE(S) TO STUDIO`);
    }
  };

  const loadSampleRoll = () => {
    const samples: StudioFrame[] = SAMPLE_CUSTOM_FRAMES.map((s, idx) => ({
      id: `sample-${Date.now()}-${idx}`,
      src: SAMPLE_ARTS[idx % SAMPLE_ARTS.length],
      name: s.caption.replace(/[^a-z0-9 ]+/gi, " ").trim().slice(0, 24),
      format: defaultFormat,
      isSample: true,
      fitMode: "cover",
      zoom: 1,
      posX: 50,
      posY: 50,
    }));
    setFrames((prev) => [...prev, ...samples]);
    notify("LOADED 6 SAMPLE FILM FRAMES");
  };

  const updateFrame = (id: string, patch: Partial<StudioFrame>) => {
    setFrames((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch } : f))
    );
  };

  const removeFrame = (id: string) => {
    setFrames((prev) => prev.filter((f) => f.id !== id));
  };

  const polaroidOnlyRoll = frames.every(
    (f) => f.format === "instant_film_polaroid" || f.format === "polaroid"
  );
  const remainingToRoll = polaroidOnlyRoll ? Math.max(0, ROLL_SIZE - frames.length) : 0;
  const totalPrice = frames.reduce((sum, f) => sum + getFormatMeta(f.format).price, 0);
  const progress =
    frames.length === 0
      ? 0
      : polaroidOnlyRoll
      ? Math.min(100, (frames.length / ROLL_SIZE) * 100)
      : 100;

  const handleAddRoll = async () => {
    if (frames.length === 0) {
      notify("UPLOAD AT LEAST 1 PHOTO FIRST", "stamp");
      return;
    }
    if (!user) {
      notify("SIGN IN WITH GOOGLE TO ORDER", "stamp");
      setAuthOpen(true);
      return;
    }
    for (let i = 0; i < frames.length; i++) {
      if (!addedIds[frames[i].id]) {
        // eslint-disable-next-line no-await-in-loop
        await handleAddSingleFrame(frames[i], i);
      }
    }
    notify(`ADDED ${frames.length} CUSTOM PRINT(S) TO BAG`, "stamp");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-wire items-end">
        <div className="lg:col-span-7 space-y-3">
          <span className="stamp-solid">CUSTOM PRINT STUDIO</span>
          <h1 className="font-display text-4xl sm:text-6xl tracking-wide leading-[0.92] uppercase">
            UPLOAD CUSTOM
            <br />
            <span className="text-stamp">POLAROIDS &amp; POSTERS.</span>
          </h1>
          <p className="text-sm text-muted max-w-xl leading-relaxed">
            Single-sided prints on <strong className="text-bone">300 GSM matte card stock</strong>.
            Choose <strong className="text-bone">Polaroids (₹25)</strong> or{" "}
            <strong className="text-bone">A5 (₹45) · A4 (₹70) · A3 (₹90) Posters</strong>{" "}
            from the dropdown — preview exact cropping before you order.
          </p>

          {/* Default Format Selector */}
          <div className="pt-2 space-y-2 max-w-md">
            <label className="block font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
              DEFAULT UPLOAD FORMAT
            </label>
            <select
              value={defaultFormat}
              onChange={(e) => {
                const next = e.target.value as StudioFormat;
                setDefaultFormat(next);
                setFrames((prev) => prev.map((f) => ({ ...f, format: next })));
                setAddedIds({});
              }}
              className="w-full bg-surface border border-wire px-3.5 py-2.5 font-mono text-xs text-bone focus:outline-none focus:border-stamp"
            >
              {STUDIO_FORMATS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Studio progress card */}
        <div className="lg:col-span-5 border border-wire bg-surface p-5 space-y-4">
          <div className="flex justify-between font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="text-muted">CUSTOM QUEUE</span>
            <span className={frames.length > 0 && remainingToRoll === 0 ? "text-emerald-400 font-bold" : "text-stamp"}>
              {frames.length} FILE{frames.length === 1 ? "" : "S"}
              {polaroidOnlyRoll ? ` / ${ROLL_SIZE} ROLL` : " READY"}
            </span>
          </div>
          <div className="h-2 w-full bg-wire overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                frames.length > 0 && remainingToRoll === 0 ? "bg-emerald-500" : "bg-stamp"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="font-mono text-[10px] text-muted uppercase">
                ESTIMATED TOTAL
              </div>
              <div className="font-display text-3xl text-bone">₹{totalPrice}</div>
            </div>
            <button
              onClick={handleAddRoll}
              className={`px-5 py-3 font-mono text-[11px] font-bold tracking-[0.14em] uppercase inline-flex items-center gap-2 transition-colors ${
                frames.length > 0
                  ? "bg-stamp text-bone hover:bg-stampDark"
                  : "bg-concrete text-muted border border-wire"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {frames.length > 0 ? "ADD ALL TO BAG" : "UPLOAD FIRST"}
            </button>
          </div>
        </div>
      </div>

      {/* Upload dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="my-8 border border-dashed border-wire hover:border-stamp bg-surface/60 p-7 sm:p-10 text-center transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Upload className="w-7 h-7 text-stamp mx-auto mb-3" />
        <h2 className="font-display text-2xl tracking-wide uppercase">
          DROP PHOTOS TO PREVIEW IN {getFormatMeta(defaultFormat).ratioLabel}
        </h2>
        <p className="text-xs text-muted font-mono mt-1 mb-5">
          JPG / PNG / WEBP · ORIGINAL UN-CROPPED FILES KEPT SAFE FOR ZIP PRINT
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-bone text-ink px-6 py-2.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase hover:bg-stamp hover:text-bone transition-colors"
          >
            SELECT FROM DEVICE
          </button>
          <button
            onClick={loadSampleRoll}
            className="border border-wire text-bone px-5 py-2.5 font-mono text-[11px] tracking-[0.14em] uppercase inline-flex items-center gap-1.5 hover:border-bone transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-stamp" /> TRY SAMPLE FILM
          </button>
        </div>
      </div>

      {/* Frame grid with live 2x3 crop preview */}
      {frames.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {frames.map((frame, index) => (
            <div
              key={frame.id}
              className="border border-wire bg-surface p-4 space-y-3"
            >
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-muted">
                <span>FRAME {String(index + 1).padStart(2, "0")}</span>
                <div className="flex items-center gap-2">
                  {frame.aspectWarn && (
                    <span className="text-[#FACC15] text-[9px] font-bold">
                      ADJUST CROP
                    </span>
                  )}
                  <button
                    onClick={() => removeFrame(frame.id)}
                    className="text-muted hover:text-stamp"
                    aria-label="Remove frame"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Clean Format-Aware Preview (zero text printed on the photo!) */}
              <div className="flex items-center justify-center bg-[#0d0d0d] border border-wire/70 py-5 px-4">
                {frame.format === "instant_film_polaroid" ? (
                  <div className="polaroid-frame w-full max-w-[210px] pb-7">
                    <div className="aspect-[2/2.35] w-full overflow-hidden bg-concrete relative">
                      {frame.isSample ? (
                        <ArchiveArtwork
                          variant={frame.src as ArtVariant}
                          code={`FR-${String(index + 1).padStart(2, "0")}`}
                        />
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={frame.src}
                          alt={`Frame ${index + 1}`}
                          className={`w-full h-full ${
                            frame.fitMode === "contain"
                              ? "object-contain bg-ink"
                              : "object-cover"
                          }`}
                          style={{
                            objectPosition: `${frame.posX}% ${frame.posY}%`,
                            transform: `scale(${frame.zoom})`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                ) : frame.format === "polaroid" ? (
                  <div className="w-full max-w-[185px] aspect-[2/3] bg-ink border border-wire overflow-hidden shadow-2xl">
                    {frame.isSample ? (
                      <ArchiveArtwork
                        variant={frame.src as ArtVariant}
                        code={`FR-${String(index + 1).padStart(2, "0")}`}
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={frame.src}
                        alt={`Frame ${index + 1}`}
                        className={`w-full h-full ${
                          frame.fitMode === "contain"
                            ? "object-contain bg-ink"
                            : "object-cover"
                        }`}
                        style={{
                          objectPosition: `${frame.posX}% ${frame.posY}%`,
                          transform: `scale(${frame.zoom})`,
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="w-full max-w-[195px] aspect-[1/1.414] bg-ink border border-wire p-1.5 overflow-hidden shadow-2xl">
                    {frame.isSample ? (
                      <ArchiveArtwork
                        variant={frame.src as ArtVariant}
                        code={`FR-${String(index + 1).padStart(2, "0")}`}
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={frame.src}
                        alt={`Poster ${index + 1}`}
                        className={`w-full h-full ${
                          frame.fitMode === "contain"
                            ? "object-contain bg-ink"
                            : "object-cover"
                        }`}
                        style={{
                          objectPosition: `${frame.posX}% ${frame.posY}%`,
                          transform: `scale(${frame.zoom})`,
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Per-frame format & price dropdown */}
              <div className="space-y-1">
                <label className="block font-mono text-[9px] text-muted uppercase tracking-[0.12em]">
                  PRINT SIZE &amp; PRICE
                </label>
                <select
                  value={frame.format}
                  onChange={(e) => {
                    const nextFmt = e.target.value as StudioFormat;
                    updateFrame(frame.id, { format: nextFmt });
                    setAddedIds((prev) => {
                      const copy = { ...prev };
                      delete copy[frame.id];
                      return copy;
                    });
                  }}
                  className="w-full bg-ink border border-wire px-2.5 py-1.5 font-mono text-[11px] text-bone focus:outline-none focus:border-stamp"
                >
                  {STUDIO_FORMATS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Crop / Fit + Zoom controls (for uploaded photos) */}
              {!frame.isSample && (
                <div className="space-y-2 border-t border-wire/70 pt-2.5 font-mono text-[10px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-muted uppercase">
                      <Crop className="w-3 h-3 text-stamp" /> CROP
                    </span>
                    <div className="inline-flex border border-wire">
                      <button
                        type="button"
                        onClick={() => updateFrame(frame.id, { fitMode: "cover" })}
                        className={`px-2 py-0.5 uppercase ${
                          frame.fitMode === "cover"
                            ? "bg-stamp text-bone"
                            : "text-muted hover:text-bone"
                        }`}
                      >
                        FILL
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFrame(frame.id, { fitMode: "contain", zoom: 1 })}
                        className={`px-2 py-0.5 uppercase ${
                          frame.fitMode === "contain"
                            ? "bg-stamp text-bone"
                            : "text-muted hover:text-bone"
                        }`}
                      >
                        FIT
                      </button>
                    </div>
                  </div>

                  {frame.fitMode === "cover" && (
                    <div className="grid grid-cols-3 gap-2 text-[9px] text-muted">
                      <label className="space-y-1">
                        <span>ZOOM {frame.zoom.toFixed(1)}×</span>
                        <input
                          type="range"
                          min={1}
                          max={2}
                          step={0.1}
                          value={frame.zoom}
                          onChange={(e) =>
                            updateFrame(frame.id, { zoom: Number(e.target.value) })
                          }
                          className="w-full accent-[#d92b2b]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>X {frame.posX}%</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={frame.posX}
                          onChange={(e) =>
                            updateFrame(frame.id, { posX: Number(e.target.value) })
                          }
                          className="w-full accent-[#d92b2b]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>Y {frame.posY}%</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={frame.posY}
                          onChange={(e) =>
                            updateFrame(frame.id, { posY: Number(e.target.value) })
                          }
                          className="w-full accent-[#d92b2b]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Internal ZIP filename only (NOT printed on the Polaroid) */}
              <div className="space-y-1">
                <label className="block font-mono text-[9px] text-muted uppercase tracking-[0.12em]">
                  FILE LABEL (FOR ORDER ZIP ONLY)
                </label>
                <input
                  type="text"
                  value={frame.name}
                  onChange={(e) =>
                    updateFrame(frame.id, { name: e.target.value })
                  }
                  placeholder="e.g. window seat"
                  className="w-full bg-ink border border-wire px-2.5 py-1.5 font-mono text-[11px] text-bone focus:outline-none focus:border-bone"
                />
              </div>

              {/* Per-frame ADD button (persists across page refresh!) */}
              <button
                type="button"
                onClick={() => handleAddSingleFrame(frame, index)}
                className={`btn-fluid w-full py-2.5 font-mono text-[10px] font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-1.5 border transition-colors ${
                  addedIds[frame.id]
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                    : "border-stamp bg-stamp text-bone hover:bg-stampDark"
                }`}
              >
                {addedIds[frame.id] ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> ADDED — ₹{getFormatMeta(frame.format).price}
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> ADD — ₹{getFormatMeta(frame.format).price}
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Privacy Policy Notice */}
      <div className="mt-12 border border-wire bg-surface p-5 sm:p-6 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-stamp shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-bone uppercase">
            PRIVACY POLICY · CUSTOM UPLOADS
          </div>
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            Your custom uploaded photos are <strong className="text-bone">never stored in our public database or archive</strong>.
            They are strictly accessed only to print your order on demand and are{" "}
            <strong className="text-bone">not retained afterwards</strong> — built
            for your privacy.
          </p>
        </div>
      </div>
    </div>
  );
}
