"use client";

import React from "react";
import type { ArtVariant } from "@/lib/types";

interface ArchiveArtworkProps {
  variant: ArtVariant;
  code?: string;
  imageUrl?: string;
  className?: string;
  fit?: "cover" | "contain";
}

/**
 * Self-contained archival 35mm / brutalist artwork generator.
 * Renders real uploaded Supabase images whenever `imageUrl` loads cleanly,
 * and falls back gracefully to darkroom artwork on missing/404 images so
 * broken image icons never appear.
 */
export function ArchiveArtwork({
  variant,
  code = "TRQ-001",
  imageUrl,
  className = "",
  fit = "cover",
}: ArchiveArtworkProps) {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    // Route remote Supabase Storage images through Next.js on-the-fly WebP optimizer
    // for crisp, tiny thumbnails on mobile /shop while keeping full-res originals in Supabase!
    const isSupabasePublic =
      imageUrl.includes(".supabase.co/storage/v1/object/public/") &&
      fit !== "contain";
    const displaySrc = isSupabasePublic
      ? `/_next/image?url=${encodeURIComponent(imageUrl)}&w=640&q=75`
      : imageUrl;

    return (
      <div className={`relative w-full h-full overflow-hidden bg-concrete ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={displaySrc}
          alt={code}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            // If optimizer route fails locally/offline, try raw URL once before fallback art
            if (e.currentTarget.src !== imageUrl && displaySrc !== imageUrl) {
              e.currentTarget.src = imageUrl;
            } else {
              setImgFailed(true);
            }
          }}
          className={`w-full h-full ${
            fit === "contain" ? "object-contain bg-ink" : "object-cover"
          } contrast-[1.06] saturate-[0.92]`}
        />
        <span className="absolute bottom-2 right-2 font-mono text-[9px] tracking-[0.16em] text-bone/75 bg-ink/60 px-1.5 py-0.5">
          {code}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#111] ${className}`}>
      {variant === "after-hours" && (
        <div className="relative w-full h-full bg-gradient-to-b from-[#0b0a0f] via-[#1c1317] to-[#2e1414]">
          <div className="absolute top-[22%] left-[52%] -translate-x-1/2 w-24 h-24 rounded-full bg-[#d92b2b] opacity-85 blur-[1px]" />
          <div className="absolute top-[28%] left-[52%] -translate-x-1/2 w-40 h-40 rounded-full bg-[#d92b2b]/25 blur-xl" />
          <div className="absolute bottom-0 inset-x-0 h-[38%] bg-[#090909]" />
          <div className="absolute bottom-[36%] inset-x-0 h-[2px] bg-[#f2ede4]/25" />
          <div className="absolute bottom-[10%] left-4 right-4 flex justify-between font-mono text-[9px] tracking-[0.2em] text-[#f2ede4]/65">
            <span>02:14 AM</span>
            <span>35MM</span>
          </div>
          <div className="absolute top-3 left-3 border border-[#f2ede4]/35 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.2em] text-[#f2ede4]/80">
            NIGHT ROLL
          </div>
        </div>
      )}

      {variant === "raw-cinema" && (
        <div className="relative w-full h-full bg-gradient-to-br from-[#1d1712] via-[#342318] to-[#0c0a09]">
          <div className="absolute inset-x-0 top-0 h-[12%] bg-black" />
          <div className="absolute inset-x-0 bottom-0 h-[12%] bg-black" />
          <div className="absolute top-[26%] right-[16%] w-20 h-36 bg-[#e07a3f]/25 border border-[#e07a3f]/40 rotate-6" />
          <div className="absolute top-[34%] left-[14%] w-24 h-24 rounded-full border border-[#f2ede4]/50" />
          <div className="absolute top-[48%] left-0 right-0 h-[1px] bg-[#f2ede4]/20" />
          <div className="absolute bottom-[16%] inset-x-4 text-center font-mono text-[9px] italic tracking-[0.14em] text-[#f2ede4]/85">
            “stay until the credits fade.”
          </div>
        </div>
      )}

      {variant === "monochrome-roof" && (
        <div className="relative w-full h-full bg-[#e8e3d9] text-[#0a0a0a]">
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#2a2a2a]/85 to-transparent" />
          <div className="absolute top-0 right-0 w-[46%] h-full bg-[#0d0d0d] opacity-90" />
          <div className="absolute top-[18%] left-[14%] w-[42%] h-[58%] border-2 border-[#0a0a0a] bg-[#f2ede4]/80">
            <div className="w-full h-full grid grid-cols-3 grid-rows-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="border border-[#0a0a0a]/20" />
              ))}
            </div>
          </div>
          <div className="absolute bottom-3 left-3 font-mono text-[9px] tracking-[0.22em] text-[#f2ede4]/80">
            B&amp;W / 400
          </div>
        </div>
      )}

      {variant === "letter-seal" && (
        <div className="relative w-full h-full kraft-surface flex items-center justify-center">
          <div className="absolute inset-3 border border-[#14100b]/25 border-dashed" />
          <div className="w-[74%] h-[54%] bg-[#f2ede4] border border-[#14100b]/35 shadow-xl rotate-[-3deg] relative p-3 flex flex-col justify-between">
            <div className="flex justify-between font-mono text-[7px] tracking-[0.18em] text-[#14100b]/60">
              <span>AIR MAIL</span>
              <span>ARCHIVE</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-[1px] bg-[#14100b]/25 w-full" />
              <div className="h-[1px] bg-[#14100b]/25 w-4/5" />
              <div className="h-[1px] bg-[#14100b]/25 w-3/5" />
            </div>
            <div className="font-mono text-[8px] text-[#d92b2b] tracking-[0.16em]">
              FOR YOUR EYES →
            </div>
          </div>
          <div className="absolute bottom-[22%] right-[16%] w-10 h-10 rounded-full bg-[#d92b2b] border-2 border-[#7d1414] shadow-lg flex items-center justify-center font-mono text-[8px] font-bold text-[#f2ede4]">
            TRQ
          </div>
        </div>
      )}

      {variant === "blind-envelope" && (
        <div className="relative w-full h-full bg-[#151311] flex items-center justify-center">
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg,#f2ede4 0,#f2ede4 1px,transparent 1px,transparent 12px)",
            }}
          />
          <div className="relative w-[78%] h-[68%] kraft-surface shadow-2xl border border-[#0a0a0a] flex flex-col items-center justify-center p-3">
            <div className="absolute top-2 left-2 font-mono text-[7px] tracking-[0.18em] text-[#14100b]/70">
              DO NOT PEEK
            </div>
            <div className="border-2 border-[#d92b2b] text-[#d92b2b] px-3 py-1.5 font-display text-lg tracking-wider -rotate-6">
              SEALED
            </div>
            <div className="mt-3 font-mono text-[8px] tracking-[0.2em] text-[#14100b] text-center">
              09 UNKNOWN FRAMES
            </div>
          </div>
        </div>
      )}

      {variant === "polaroid-grid" && (
        <div className="relative w-full h-full bg-[#141414] p-4 grid grid-cols-3 gap-2">
          {["#d92b2b", "#f2ede4", "#333", "#2b2b2b", "#d92b2b", "#e8e1d5", "#f2ede4", "#222", "#b89b72"].map(
            (color, idx) => (
              <div key={idx} className="bg-[#f2ede4] p-1 pb-2.5 shadow">
                <div className="w-full h-full min-h-[34px]" style={{ backgroundColor: color }} />
              </div>
            )
          )}
        </div>
      )}

      {variant === "analog-heart" && (
        <div className="relative w-full h-full bg-gradient-to-br from-[#2a1212] via-[#5e1f1c] to-[#120b0b] flex items-center justify-center">
          <div className="w-28 h-28 rounded-full border border-[#f2ede4]/40 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-[#d92b2b]/85 blur-[0.5px]" />
          </div>
          <div className="absolute top-4 left-4 font-mono text-[8px] tracking-[0.2em] text-[#f2ede4]/70">
            KEEP / 01
          </div>
          <div className="absolute bottom-4 right-4 font-mono text-[9px] tracking-[0.14em] text-[#f2ede4]/85">
            ♥ ALWAYS
          </div>
        </div>
      )}

      {variant === "jazz-vinyl" && (
        <div className="relative w-full h-full bg-[#161410] flex items-center justify-center">
          <div className="relative w-[70%] aspect-square rounded-full bg-[#090909] border border-[#f2ede4]/20 flex items-center justify-center shadow-2xl">
            <div className="w-[78%] h-[78%] rounded-full border border-[#f2ede4]/10 flex items-center justify-center">
              <div className="w-[66%] h-[66%] rounded-full border border-[#f2ede4]/10 flex items-center justify-center">
                <div className="w-[42%] h-[42%] rounded-full bg-[#d4a359] flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-[#0a0a0a]" />
                </div>
              </div>
            </div>
          </div>
          <div className="absolute top-3 left-3 font-mono text-[8px] tracking-[0.2em] text-[#d4a359]">
            SIDE A / 33 RPM
          </div>
        </div>
      )}

      {variant === "red-darkroom" && (
        <div className="relative w-full h-full bg-[#0c0c0c] flex flex-col justify-between p-4">
          <div className="flex justify-between font-mono text-[8px] tracking-[0.2em] text-[#f2ede4]/60">
            <span>STUDY 01</span>
            <span>DARKROOM</span>
          </div>
          <div className="relative my-auto h-[58%] w-full bg-[#d92b2b] overflow-hidden flex items-end p-3">
            <div className="w-full h-[38%] bg-[#0c0c0c]/90" />
            <div className="absolute top-3 right-3 w-12 h-12 rounded-full bg-[#f2ede4]" />
          </div>
          <div className="font-display text-lg tracking-wide text-[#f2ede4] leading-none">
            SILENCE IN RED
          </div>
        </div>
      )}

      {variant === "concrete-sun" && (
        <div className="relative w-full h-full bg-[#f2ede4] text-[#0a0a0a] p-4 flex flex-col justify-between">
          <div className="font-mono text-[8px] tracking-[0.2em] text-[#0a0a0a]/60">
            BRUTAL / 02
          </div>
          <div className="relative flex-1 flex items-center justify-center">
            <div className="w-28 h-28 rounded-full bg-[#0a0a0a]" />
            <div className="absolute bottom-3 left-0 right-0 h-14 bg-[#e2b46f] mix-blend-multiply opacity-85" />
          </div>
          <div className="flex justify-between items-end font-mono text-[9px] tracking-[0.16em]">
            <span>CONCRETE</span>
            <span>SUN</span>
          </div>
        </div>
      )}

      {variant === "midnight-highway" && (
        <div className="relative w-full h-full bg-gradient-to-b from-[#070709] via-[#150c10] to-[#080808]">
          <div className="absolute inset-x-0 bottom-[38%] h-[1px] bg-[#f2ede4]/15" />
          <div className="absolute bottom-0 left-[22%] w-[4px] h-[42%] bg-gradient-to-t from-[#d92b2b] to-transparent rotate-[22deg] origin-bottom" />
          <div className="absolute bottom-0 left-[30%] w-[2px] h-[42%] bg-gradient-to-t from-[#ff7a59] to-transparent rotate-[20deg] origin-bottom" />
          <div className="absolute bottom-0 right-[24%] w-[4px] h-[42%] bg-gradient-to-t from-[#d92b2b] to-transparent -rotate-[22deg] origin-bottom" />
          <div className="absolute top-4 left-4 font-display text-xl tracking-wide text-[#f2ede4] leading-none">
            HIGHWAY
            <br />
            <span className="text-[#d92b2b]">04</span>
          </div>
        </div>
      )}

      {variant === "static-tv" && (
        <div className="relative w-full h-full bg-[#1a1a1a] flex flex-col justify-between p-4">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, #f2ede4 0px, #f2ede4 1px, transparent 1px, transparent 4px)",
            }}
          />
          <div className="relative font-mono text-[8px] tracking-[0.22em] text-[#f2ede4]/60">
            CH 09 / NO SIGNAL
          </div>
          <div className="relative font-display text-3xl leading-[0.88] text-[#f2ede4] tracking-tight">
            RAW
            <br />
            <span className="text-[#d92b2b]">NOISE</span>
          </div>
          <div className="relative h-2 w-full grid grid-cols-5">
            <div className="bg-[#f2ede4]" />
            <div className="bg-[#e2b46f]" />
            <div className="bg-[#d92b2b]" />
            <div className="bg-[#444]" />
            <div className="bg-[#0a0a0a]" />
          </div>
        </div>
      )}

      {(variant === "neon-alley" ||
        variant === "desert-tape" ||
        variant === "city-blur") && (
        <div className="relative w-full h-full bg-gradient-to-br from-[#1f1d1a] via-[#111] to-[#2e1414] flex items-center justify-center">
          <div className="border border-[#f2ede4]/30 px-4 py-2 font-mono text-[10px] tracking-[0.2em] text-[#f2ede4]">
            {code}
          </div>
        </div>
      )}

      {/* Subtle corner film code */}
      <span className="pointer-events-none absolute top-2 right-2 font-mono text-[8px] tracking-[0.16em] text-bone/40 mix-blend-difference">
        {code}
      </span>
    </div>
  );
}
