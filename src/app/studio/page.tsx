"use client";

import React from "react";
import { Upload, RotateCw, Trash2, Sparkles, ShoppingBag } from "lucide-react";
import { SAMPLE_CUSTOM_FRAMES } from "@/lib/catalog";
import type { ArtVariant, CustomFrame } from "@/lib/types";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { useStore } from "@/components/StoreProvider";

const SAMPLE_ARTS: ArtVariant[] = [
  "after-hours",
  "raw-cinema",
  "monochrome-roof",
  "analog-heart",
  "jazz-vinyl",
  "midnight-highway",
];

const PRICE_PER_FRAME = 25;
const ROLL_SIZE = 9;

export default function StudioPage() {
  const { addToCart, notify } = useStore();
  const [frames, setFrames] = React.useState<CustomFrame[]>([]);
  const [flippedIds, setFlippedIds] = React.useState<Record<string, boolean>>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newFrames: CustomFrame[] = [];
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith("image/")) return;
      newFrames.push({
        id: `${Date.now()}-${idx}-${Math.random()}`,
        src: URL.createObjectURL(file),
        caption: file.name.replace(/\.[^/.]+$/, "").slice(0, 22),
        dateStamp: "27.12.26",
        backNote: "",
      });
    });
    if (newFrames.length > 0) {
      setFrames((prev) => [...prev, ...newFrames]);
      notify(`ADDED ${newFrames.length} FRAME(S) TO YOUR ROLL`);
    }
  };

  const loadSampleRoll = () => {
    const samples: CustomFrame[] = SAMPLE_CUSTOM_FRAMES.map((s, idx) => ({
      id: `sample-${Date.now()}-${idx}`,
      src: SAMPLE_ARTS[idx % SAMPLE_ARTS.length],
      caption: s.caption,
      dateStamp: s.dateStamp,
      backNote: s.backNote,
      isSample: true,
    }));
    setFrames((prev) => [...prev, ...samples]);
    notify("LOADED 6 SAMPLE FILM FRAMES");
  };

  const updateFrame = (id: string, patch: Partial<CustomFrame>) => {
    setFrames((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch } : f))
    );
  };

  const removeFrame = (id: string) => {
    setFrames((prev) => prev.filter((f) => f.id !== id));
  };

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const remainingToRoll = Math.max(0, ROLL_SIZE - frames.length);
  const totalPrice = frames.length * PRICE_PER_FRAME;
  const progress = Math.min(100, (frames.length / ROLL_SIZE) * 100);

  const handleAddRoll = () => {
    if (frames.length < ROLL_SIZE) {
      notify(`ADD ${remainingToRoll} MORE FRAME(S) TO COMPLETE A 9-FRAME ROLL`, "stamp");
      return;
    }
    const notesCount = frames.filter((f) => f.backNote.trim().length > 0).length;
    addToCart({
      key: `custom-roll-${Date.now()}`,
      productId: "custom-roll",
      slug: "issue-01-after-hours",
      code: "TRQ-CUST",
      title: `CUSTOM POLAROID ROLL`,
      variantLabel: `${frames.length} Custom Frames`,
      unitPrice: totalPrice,
      qty: 1,
      art: "after-hours",
      imageUrl: frames[0].isSample ? undefined : frames[0].src,
      accentHex: "#D92B2B",
      customMeta: `${notesCount} BACK-NOTE(S) · ₹25/FRAME`,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-wire items-end">
        <div className="lg:col-span-7 space-y-3">
          <span className="stamp-solid">POLAROID STUDIO</span>
          <h1 className="font-display text-5xl sm:text-6xl tracking-wide leading-[0.92] uppercase">
            BUILD YOUR OWN
            <br />
            <span className="text-stamp">9-FRAME ROLL.</span>
          </h1>
          <p className="text-sm text-muted max-w-xl leading-relaxed">
            Upload photos straight from your phone or PC. Stamp a caption and
            date on the front—or flip any frame over to write a secret{" "}
            <span className="text-bone">letter note on the back.</span> ₹25 per
            frame, minimum 9 frames per published roll (₹225).
          </p>
        </div>

        {/* Sticky-feel summary card */}
        <div className="lg:col-span-5 border border-wire bg-surface p-5 space-y-4">
          <div className="flex justify-between font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="text-muted">ROLL PROGRESS</span>
            <span className={remainingToRoll === 0 ? "text-bone font-bold" : "text-stamp"}>
              {frames.length} / {ROLL_SIZE} MIN
            </span>
          </div>
          <div className="h-2 w-full bg-wire overflow-hidden">
            <div
              className="h-full bg-stamp transition-all duration-300"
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
              className={`px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center gap-2 transition-colors ${
                frames.length >= ROLL_SIZE
                  ? "bg-stamp text-bone hover:bg-stampDark"
                  : "bg-concrete text-muted border border-wire"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {frames.length >= ROLL_SIZE ? "ADD ROLL TO BAG" : `NEED ${remainingToRoll} MORE`}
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
        className="my-8 border border-dashed border-wire hover:border-stamp bg-surface/60 p-8 sm:p-10 text-center transition-colors"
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
          DROP PHOTOS HERE TO DEVELOP
        </h2>
        <p className="text-xs text-muted font-mono mt-1 mb-5">
          JPG / PNG / WEBP · INSTANT LOCAL PREVIEW · READY FOR SUPABASE STORAGE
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

      {/* Frame grid */}
      {frames.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {frames.map((frame, index) => {
            const flipped = Boolean(flippedIds[frame.id]);
            return (
              <div
                key={frame.id}
                className="border border-wire bg-surface p-4 space-y-3"
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-muted">
                  <span>FRAME {String(index + 1).padStart(2, "0")}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleFlip(frame.id)}
                      className="inline-flex items-center gap-1 text-bone hover:text-stamp"
                    >
                      <RotateCw className="w-3 h-3" /> {flipped ? "FRONT" : "BACK NOTE"}
                    </button>
                    <button
                      onClick={() => removeFrame(frame.id)}
                      className="text-muted hover:text-stamp"
                      aria-label="Remove frame"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Live Polaroid card */}
                <div className="polaroid-frame">
                  {flipped ? (
                    <div className="aspect-[4/4.3] bg-[#ebe5da] border border-ink/15 p-4 flex flex-col justify-between text-ink">
                      <div className="flex justify-between font-mono text-[8px] tracking-[0.2em] text-ink/50">
                        <span>BACK / LETTER</span>
                        <span>{frame.dateStamp}</span>
                      </div>
                      <textarea
                        value={frame.backNote}
                        onChange={(e) =>
                          updateFrame(frame.id, { backNote: e.target.value })
                        }
                        maxLength={120}
                        rows={4}
                        placeholder="Write a note, memory, or lyric for the back of this Polaroid..."
                        className="w-full bg-transparent border-b border-dashed border-ink/30 text-sm text-ink placeholder:text-ink/40 focus:outline-none resize-none font-mono"
                      />
                      <div className="font-mono text-[8px] tracking-[0.18em] text-stamp">
                        TARQROOM ARCHIVE SEAL
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-[4/4.3] overflow-hidden bg-concrete">
                      {frame.isSample ? (
                        <ArchiveArtwork
                          variant={frame.src as ArtVariant}
                          code={`FR-${String(index + 1).padStart(2, "0")}`}
                        />
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={frame.src}
                          alt={frame.caption}
                          className="w-full h-full object-cover contrast-[1.05] saturate-[0.93]"
                        />
                      )}
                    </div>
                  )}
                  <div className="pt-2.5 flex items-center justify-between gap-2 font-mono text-[10px] text-ink">
                    <span className="truncate">{frame.caption || "untitled"}</span>
                    <span className="text-ink/50 shrink-0">{frame.dateStamp}</span>
                  </div>
                </div>

                {/* Caption & Date inputs */}
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={frame.caption}
                    onChange={(e) =>
                      updateFrame(frame.id, { caption: e.target.value })
                    }
                    placeholder="Caption..."
                    className="col-span-2 bg-ink border border-wire px-2.5 py-1.5 font-mono text-[10px] text-bone focus:outline-none focus:border-bone"
                  />
                  <input
                    type="text"
                    value={frame.dateStamp}
                    onChange={(e) =>
                      updateFrame(frame.id, { dateStamp: e.target.value })
                    }
                    placeholder="DD.MM.YY"
                    className="bg-ink border border-wire px-2 py-1.5 font-mono text-[10px] text-bone focus:outline-none focus:border-bone"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
