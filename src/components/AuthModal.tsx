"use client";

import React from "react";
import Link from "next/link";
import { X, LogOut, ShieldCheck, Check, Trophy, Flame } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { useStore } from "./StoreProvider";

function getNextRankLabel(xp: number): string {
  if (xp < 100) return "KEEPER";
  if (xp < 250) return "COLLECTOR";
  if (xp < 500) return "ARCHIVIST";
  return "MAX RANK";
}

export function AuthModal() {
  const {
    authOpen,
    setAuthOpen,
    user,
    profile,
    isAdmin,
    signInWithGoogle,
    signOut,
    refreshProfile,
    notify,
  } = useStore();
  const [loading, setLoading] = React.useState(false);
  const [usernameDraft, setUsernameDraft] = React.useState("");
  const [savingName, setSavingName] = React.useState(false);

  React.useEffect(() => {
    if (profile?.username) {
      setUsernameDraft(profile.username);
    }
  }, [profile?.username]);

  if (!authOpen) return null;

  const handleGoogle = async () => {
    setLoading(true);
    await signInWithGoogle();
    setLoading(false);
  };

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const cleaned = usernameDraft.trim();
    if (!sb || !user?.id || cleaned.length < 2) return;
    setSavingName(true);
    const { error } = await sb
      .from("profiles")
      .update({ username: cleaned })
      .eq("id", user.id);
    setSavingName(false);
    if (error) {
      notify(`UPDATE FAILED: ${error.message}`, "stamp");
    } else {
      await refreshProfile();
      notify("USERNAME UPDATED", "stamp");
    }
  };

  const level = profile?.level ?? 0;
  const totalXp = profile?.current_xp ?? 0;
  const xpIntoLevel = totalXp % 100;
  const xpPct = Math.min(100, Math.max(0, xpIntoLevel));
  const rank = profile?.rank ?? "INITIATE";
  const nextRank = getNextRankLabel(totalXp);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm backdrop-in"
        onClick={() => setAuthOpen(false)}
      />
      <div className="relative w-full max-w-sm bg-ink border border-wire shadow-[0_30px_90px_rgba(0,0,0,0.9)] modal-in overflow-hidden">
        {/* Subtle darkroom top glow */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-36 bg-stamp/20 blur-3xl pointer-events-none" />

        {/* Header bar */}
        <div className="relative px-6 pt-6 pb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tarqroom-logo.png"
                alt="TARQROOM Seal"
                className="w-14 h-14 rounded-full object-contain border border-wire/80 shadow-[0_0_24px_rgba(217,43,43,0.3)]"
              />
              {user && (
                <span className="absolute -bottom-1 -right-1 bg-stamp text-bone font-mono text-[9px] font-bold px-1.5 py-0.5 border border-ink leading-none">
                  L{level}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <span className={isAdmin ? "stamp-solid mb-1.5" : "stamp-badge mb-1.5"}>
                {user ? (isAdmin ? "FOUNDER ADMIN" : rank) : "GOOGLE AUTH"}
              </span>
              <h2 className="font-display text-3xl text-bone tracking-wide leading-none truncate">
                {user ? (profile?.username ?? user.name) : "SIGN IN"}
              </h2>
            </div>
          </div>

          <button
            onClick={() => setAuthOpen(false)}
            className="text-muted hover:text-stamp transition-colors p-1 shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative px-6 pb-6 space-y-4">
          {user ? (
            <>
              {/* Gamified XP Status Card */}
              <div className="border border-wire bg-gradient-to-br from-[#161616] to-[#0d0d0d] p-4 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-muted uppercase tracking-[0.14em]">
                    EMAIL
                  </span>
                  <span className="text-bone truncate max-w-[190px]">
                    {user.email}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-wire/70 font-mono">
                  <div className="bg-ink/80 border border-wire/70 px-3 py-2">
                    <div className="text-[8px] text-muted uppercase tracking-[0.16em]">
                      RANK
                    </div>
                    <div className="text-xs text-stamp font-bold flex items-center gap-1 mt-0.5">
                      <Flame className="w-3 h-3" /> {rank}
                    </div>
                  </div>
                  <div className="bg-ink/80 border border-wire/70 px-3 py-2">
                    <div className="text-[8px] text-muted uppercase tracking-[0.16em]">
                      LEVEL
                    </div>
                    <div className="text-xs text-bone font-bold mt-0.5">
                      LVL {level} · {totalXp} XP
                    </div>
                  </div>
                </div>

                {/* Segmented XP Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.12em] uppercase">
                    <span className="text-bone font-bold">
                      {xpIntoLevel} / 100 XP
                    </span>
                    <span className="text-muted">NEXT: {nextRank}</span>
                  </div>
                  <div className="relative h-2.5 w-full bg-ink border border-wire overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#b01f1f] via-[#d92b2b] to-[#ff5e5e] transition-all duration-700 ease-out shadow-[0_0_14px_rgba(217,43,43,0.65)]"
                      style={{ width: `${xpPct}%` }}
                    />
                    {/* Subtle 10-segment tick lines */}
                    <div
                      className="absolute inset-0 pointer-events-none opacity-35"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(90deg, transparent, transparent 9.2%, #0a0a0a 9.2%, #0a0a0a 10%)",
                      }}
                    />
                  </div>
                  <div className="font-mono text-[9px] text-muted text-center tracking-[0.06em]">
                    (Order to gain XP)
                  </div>
                </div>
              </div>

              {/* Edit Username */}
              {profile && (
                <form onSubmit={handleSaveUsername} className="space-y-1.5">
                  <label className="block font-mono text-[9px] tracking-[0.16em] text-muted uppercase">
                    EDIT USERNAME
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={usernameDraft}
                      onChange={(e) => setUsernameDraft(e.target.value)}
                      minLength={2}
                      maxLength={28}
                      className="flex-1 bg-surface border border-wire px-3 py-2 font-mono text-xs text-bone focus:outline-none focus:border-bone"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="bg-bone text-ink px-3.5 py-2 font-mono text-[10px] font-bold uppercase hover:bg-stamp hover:text-bone transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> {savingName ? "..." : "SAVE"}
                    </button>
                  </div>
                </form>
              )}

              {/* Actions */}
              <div className="space-y-2 pt-1">
                <Link
                  href="/leaderboard"
                  onClick={() => setAuthOpen(false)}
                  className="btn-fluid w-full py-2.5 border border-wire bg-surface text-bone font-mono text-[10px] font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:border-stamp hover:text-stamp"
                >
                  <Trophy className="w-3.5 h-3.5" /> VIEW CULT LEADERBOARD
                </Link>

                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setAuthOpen(false)}
                    className="btn-fluid w-full py-2.5 bg-stamp text-bone font-mono text-[11px] font-bold tracking-[0.16em] uppercase flex items-center justify-center hover:bg-stampDark"
                  >
                    OPEN ADMIN CONSOLE
                  </Link>
                )}

                <button
                  onClick={async () => {
                    await signOut();
                    setAuthOpen(false);
                  }}
                  className="w-full py-2.5 border border-wire text-bone/80 font-mono text-[10px] tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:border-stamp hover:text-stamp transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" /> SIGN OUT
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted leading-relaxed">
                Sign in with Google to order, climb the cult leaderboard, edit
                your handle, and unlock XP drops.
              </p>
              <button
                onClick={handleGoogle}
                disabled={loading}
                className="btn-fluid w-full py-3 bg-bone text-ink font-mono text-[11px] font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2.5 hover:bg-stamp hover:text-bone disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                {loading ? "REDIRECTING TO GOOGLE..." : "CONTINUE WITH GOOGLE"}
              </button>
              <div className="flex items-start gap-2 pt-2 text-[10px] font-mono text-muted">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-stamp mt-0.5" />
                <span>
                  Secured by Supabase Auth. Admin access is restricted to
                  verified founder accounts only.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
