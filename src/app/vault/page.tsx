"use client";

import React from "react";
import Link from "next/link";
import { Lock, Unlock, ArrowRight } from "lucide-react";
import { VAULT_CODES } from "@/lib/catalog";
import { ArchiveArtwork } from "@/components/ArchiveArtwork";
import { useStore } from "@/components/StoreProvider";

export default function VaultPage() {
  const { playSound, notify } = useStore();
  const [code, setCode] = React.useState("");
  const [unlocked, setUnlocked] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (VAULT_CODES.includes(cleaned)) {
      setUnlocked(true);
      setError("");
      playSound("stamp");
      notify("VAULT UNSEALED", "stamp");
    } else {
      setError("INVALID SEAL CODE. CHECK THE CARD INSIDE YOUR ENVELOPE.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      {!unlocked ? (
        <div className="border border-wire bg-surface p-8 sm:p-14 text-center space-y-6 relative overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-stamp/10 blur-3xl pointer-events-none" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tarqroom-logo.png"
            alt="TARQROOM Seal"
            className="w-20 h-20 rounded-full object-contain mx-auto animate-spin-slow drop-shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
          />

          <div className="space-y-2">
            <span className="stamp-solid inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> RESTRICTED ROUTE
            </span>
            <h1 className="font-display text-5xl sm:text-6xl tracking-wide uppercase leading-none">
              THE VAULT
            </h1>
            <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
              This room is not linked in the archive. Enter the stamped code
              found on the card inside your sealed TARQROOM envelope.
            </p>
          </div>

          <form
            onSubmit={handleUnlock}
            className="max-w-sm mx-auto space-y-3 pt-2"
          >
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError("");
              }}
              placeholder="ENTER SEAL CODE (E.G. TRQ-001)"
              className="w-full bg-ink border border-wire px-4 py-3 text-center font-mono text-xs tracking-[0.22em] text-bone uppercase placeholder:text-muted/60 focus:outline-none focus:border-stamp"
            />
            {error && (
              <p className="font-mono text-[10px] tracking-[0.1em] text-stamp">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="btn-fluid w-full py-3.5 bg-stamp text-bone font-mono text-xs font-bold tracking-[0.2em] uppercase hover:bg-stampDark"
            >
              BREAK THE SEAL
            </button>
          </form>

          <p className="font-mono text-[9px] tracking-[0.16em] text-muted/60 uppercase pt-2">
            DEMO PREVIEW CODE: TRQ-001 · OR DARKROOM
          </p>
        </div>
      ) : (
        <div className="border border-stamp/60 bg-surface p-8 sm:p-12 space-y-8 modal-in">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-wire">
            <div className="space-y-1">
              <span className="stamp-solid inline-flex items-center gap-1.5">
                <Unlock className="w-3 h-3" /> SEAL BROKEN
              </span>
              <h1 className="font-display text-4xl sm:text-5xl tracking-wide uppercase">
                INNER SANCTUM
              </h1>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/tarqroom-logo.png"
              alt="TARQROOM Seal"
              className="w-14 h-14 rounded-full object-contain"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5">
              <div className="polaroid-frame rotate-[-2deg] max-w-[240px] mx-auto">
                <div className="aspect-[4/4.3]">
                  <ArchiveArtwork variant="red-darkroom" code="TRQ-VLT-00" />
                </div>
                <div className="pt-2.5 flex justify-between font-mono text-[9px] text-ink font-bold">
                  <span>PRIVATE PROOF</span>
                  <span className="text-stamp">UNLISTED</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
                // FOUNDER&rsquo;S TELEGRAM
              </div>
              <p className="font-mono text-xs sm:text-sm text-bone/90 leading-relaxed">
                &ldquo;If you&rsquo;re reading this, you opened an envelope with
                your own hands instead of scrolling past it. Keep the card.
                Holders of this code receive unlisted proof sheets 24 hours
                before any Issue goes public.&rdquo;
              </p>
              <div className="font-mono text-[10px] tracking-[0.16em] text-stamp">
                — TARQROOM ARCHIVE, INDIA
              </div>
              <div className="pt-3 flex flex-wrap gap-3">
                <Link
                  href="/shop"
                  className="btn-fluid bg-bone text-ink px-6 py-3 font-mono text-[11px] font-bold tracking-[0.16em] uppercase inline-flex items-center gap-2 hover:bg-stamp hover:text-bone"
                >
                  RETURN TO ARCHIVE <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
