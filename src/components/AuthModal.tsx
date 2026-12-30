"use client";

import React from "react";
import { X, LogOut, ShieldCheck } from "lucide-react";
import { isSupabaseConfigured, signInWithGoogleMock } from "@/lib/supabase";
import { useStore } from "./StoreProvider";

export function AuthModal() {
  const { authOpen, setAuthOpen, user, setUser } = useStore();
  const [loading, setLoading] = React.useState(false);

  if (!authOpen) return null;

  const handleGoogle = async () => {
    setLoading(true);
    const session = await signInWithGoogleMock();
    setUser(session);
    setLoading(false);
    setAuthOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm backdrop-in"
        onClick={() => setAuthOpen(false)}
      />
      <div className="relative w-full max-w-sm bg-ink border border-wire p-6 space-y-5 shadow-2xl modal-in">
        <button
          onClick={() => setAuthOpen(false)}
          className="absolute top-4 right-4 text-muted hover:text-bone transition-colors"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tarqroom-logo.png"
            alt="TARQROOM Seal"
            className="w-11 h-11 rounded-full object-contain shrink-0 mt-0.5"
          />
          <div>
            <span className="stamp-badge mb-2">
              {user ? user.memberId : "THE INITIATION"}
            </span>
            <h2 className="font-display text-3xl text-bone tracking-wide leading-none">
              {user ? "ARCHIVE KEEPER" : "CLAIM MEMBER NO."}
            </h2>
          </div>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          {user
            ? `Your permanent archive number is etched into the ledger. Early Blind Drop access is unlocked.`
            : "Claim a sequential TARQROOM member number via Google. Lower numbers stay permanent."}
        </p>

        {user ? (
          <div className="space-y-4">
            <div className="border border-wire bg-surface p-3.5 font-mono text-[11px] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted">MEMBER NO.</span>
                <span className="text-stamp font-bold">{user.memberId}</span>
              </div>
              <div className="text-bone font-bold">{user.name}</div>
              <div className="text-muted">{user.email}</div>
            </div>
            <button
              onClick={() => {
                setUser(null);
                setAuthOpen(false);
              }}
              className="w-full py-2.5 border border-wire text-bone font-mono text-[11px] tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:border-stamp hover:text-stamp"
            >
              <LogOut className="w-3.5 h-3.5" /> SIGN OUT
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              onClick={handleGoogle}
              disabled={loading}
              className="w-full py-3 bg-bone text-ink font-mono text-[11px] font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2.5 hover:bg-stamp hover:text-bone transition-colors disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              {loading ? "CONNECTING..." : "CONTINUE WITH GOOGLE"}
            </button>
            <div className="flex items-start gap-2 pt-2 text-[10px] font-mono text-muted">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-stamp mt-0.5" />
              <span>
                {isSupabaseConfigured
                  ? "Connected to Supabase Auth."
                  : "Mockup mode active — ready to wire straight to Supabase Google OAuth via .env.local."}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
