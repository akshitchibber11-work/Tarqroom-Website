"use client";

import React from "react";
import { Upload, Trash2, Sparkles, ShoppingBag, Crop, Plus, Check } from "lucide-react";
import { SAMPLE_CUSTOM_FRAMES } from "@/lib/catalog";
import type { ArtVariant } from "@/lib/types";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { useStore } from "@/components/StoreProvider";
import { getSupabaseClient } from "@/lib/supabaseClient";

type RollStyle = "instant_film_polaroid" | "polaroid";

interface StudioFrame {
  id: string;
  src: string;
  file?: File;
  name: string; // Saved ONLY for order / ZIP metadata — never printed on Polaroid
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

const CUSTOM_PRODUCT_UUID = "00000000-0000-4000-8000-000000000025";
const PRICE_PER_FRAME = 25;
const ROLL_SIZE = 9;

export default function StudioPage() {
  const { addToCart, notify, user, setAuthOpen } = useStore();
  const [rollStyle, setRollStyle] = React.useState<RollStyle>("instant_film_polaroid");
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
      key: `custom-single-${frame.id}-${rollStyle}`,
      productId: CUSTOM_PRODUCT_UUID,
      slug: "custom-polaroid-frame",
      code: "TRQ-CUST",
      title: label,
      variantLabel:
        rollStyle === "instant_film_polaroid"
          ? "Instant Film Polaroid (2×3\")"
          : "Normal Polaroid (2×3\")",
      unitPrice: PRICE_PER_FRAME,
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
        fitMode: "cover",
        zoom: 1,
        posX: 50,
        posY: 50,
      });

      // Check real aspect ratio against 2:3 (0.667) so buyers see if their photo needs adjustment
      const probe = new window.Image();
      probe.onload = () => {
        const ratio = probe.width / probe.height;
        const mismatch = Math.abs(ratio - 2 / 3) > 0.22;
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
      notify(`ADDED ${incoming.length} FRAME(S) TO YOUR ROLL`);
    }
  };

  const loadSampleRoll = () => {
    const samples: StudioFrame[] = SAMPLE_CUSTOM_FRAMES.map((s, idx) => ({
      id: `sample-${Date.now()}-${idx}`,
      src: SAMPLE_ARTS[idx % SAMPLE_ARTS.length],
      name: s.caption.replace(/[^a-z0-9 ]+/gi, " ").trim().slice(0, 24),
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

  const remainingToRoll = Math.max(0, ROLL_SIZE - frames.length);
  const totalPrice = frames.length * PRICE_PER_FRAME;
  const progress = Math.min(100, (frames.length / ROLL_SIZE) * 100);
  const styleLabel =
    rollStyle === "instant_film_polaroid"
      ? "Instant Film Polaroid (2×3\")"
      : "Normal Polaroid (2×3\")";

  const handleAddRoll = () => {
    if (frames.length < ROLL_SIZE) {
      notify(
        `ADD ${remainingToRoll} MORE FRAME(S) TO COMPLETE A 9-FRAME ROLL`,
        "stamp"
      );
      return;
    }
    const zipNames = frames
      .map((f, i) => `${i + 1}:${(f.name.trim() || `frame-${i + 1}`).slice(0, 18)}`)
      .join(", ");

    addToCart({
      key: `custom-roll-${rollStyle}-${Date.now()}`,
      productId: CUSTOM_PRODUCT_UUID,
      slug: "custom-polaroid-frame",
      code: "TRQ-CUST",
      title: `CUSTOM ${styleLabel.toUpperCase()}`,
      variantLabel: `${frames.length} Single-Sided Frames`,
      unitPrice: PRICE_PER_FRAME,
      qty: frames.length,
      art: "after-hours",
      imageUrl: frames[0].isSample ? undefined : frames[0].src,
      accentHex: "#D92B2B",
      customMeta: `ZIP NAMES: ${zipNames.slice(0, 120)}`,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-wire items-end">
        <div className="lg:col-span-7 space-y-3">
          <span className="stamp-solid">2&quot; × 3&quot; PRINT STUDIO</span>
          <h1 className="font-display text-4xl sm:text-6xl tracking-wide leading-[0.92] uppercase">
            BUILD YOUR OWN
            <br />
            <span className="text-stamp">9-FRAME ROLL.</span>
          </h1>
          <p className="text-sm text-muted max-w-xl leading-relaxed">
            Single-sided <strong className="text-bone">2&quot; × 3&quot;</strong>{" "}
            prints on 300 GSM matte card stock. Preview exact cropping before
            you order, and name each file for your print ZIP (names are{" "}
            <strong className="text-bone">not</strong> printed on the photo).
          </p>

          {/* Dual Format Preview Toggle */}
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRollStyle("instant_film_polaroid")}
              className={`px-4 py-2.5 font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase border transition-colors ${
                rollStyle === "instant_film_polaroid"
                  ? "bg-stamp text-bone border-stamp"
                  : "bg-surface text-bone/80 border-wire hover:border-bone"
              }`}
            >
              INSTANT FILM POLAROID (WHITE BORDER)
            </button>
            <button
              type="button"
              onClick={() => setRollStyle("polaroid")}
              className={`px-4 py-2.5 font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase border transition-colors ${
                rollStyle === "polaroid"
                  ? "bg-stamp text-bone border-stamp"
                  : "bg-surface text-bone/80 border-wire hover:border-bone"
              }`}
            >
              NORMAL POLAROID (2×3&quot; FULL)
            </button>
          </div>
        </div>

        {/* Roll progress card */}
        <div className="lg:col-span-5 border border-wire bg-surface p-5 space-y-4">
          <div className="flex justify-between font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="text-muted">ROLL PROGRESS</span>
            <span className={remainingToRoll === 0 ? "text-emerald-400 font-bold" : "text-stamp"}>
              {frames.length} / {ROLL_SIZE} MIN
            </span>
          </div>
          <div className="h-2 w-full bg-wire overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                remainingToRoll === 0 ? "bg-emerald-500" : "bg-stamp"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="font-mono text-[10px] text-muted uppercase">
                TOTAL ({frames.length} × ₹25)
              </div>
              <div className="font-display text-3xl text-bone">₹{totalPrice}</div>
            </div>
            <button
              onClick={handleAddRoll}
              className={`px-5 py-3 font-mono text-[11px] font-bold tracking-[0.14em] uppercase inline-flex items-center gap-2 transition-colors ${
                frames.length >= ROLL_SIZE
                  ? "bg-stamp text-bone hover:bg-stampDark"
                  : "bg-concrete text-muted border border-wire"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {frames.length >= ROLL_SIZE
                ? "ADD ROLL TO BAG"
                : `NEED ${remainingToRoll} MORE`}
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
          DROP PHOTOS TO PREVIEW IN 2&quot; × 3&quot;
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

              {/* Clean 2x3 Preview (zero text printed on the photo!) */}
              <div className="flex items-center justify-center bg-[#0d0d0d] border border-wire/70 py-5 px-4">
                {rollStyle === "instant_film_polaroid" ? (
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
                ) : (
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
                )}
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
                    <Check className="w-3.5 h-3.5" /> ADDED TO CART — ₹25
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> ADD — ₹25
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
