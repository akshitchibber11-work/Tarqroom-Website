"use client";

import React from "react";
import Link from "next/link";
import { X, LogOut, ShieldCheck, Check } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { useStore } from "./StoreProvider";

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
            <span className={isAdmin ? "stamp-solid mb-2" : "stamp-badge mb-2"}>
              {user
                ? isAdmin
                  ? "FOUNDER ADMIN"
                  : profile?.rank ?? "INITIATE"
                : "GOOGLE AUTH"}
            </span>
            <h2 className="font-display text-3xl text-bone tracking-wide leading-none">
              {user ? "ARCHIVE PROFILE" : "SIGN IN"}
            </h2>
          </div>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="border border-wire bg-surface p-3.5 font-mono text-[11px] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted">EMAIL</span>
                <span className="text-bone truncate max-w-[190px]">{user.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">RANK</span>
                <span className="text-stamp font-bold">
                  {profile?.rank ?? "INITIATE"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">LEVEL / XP</span>
                <span className="text-bone">
                  LVL {profile?.level ?? 0} · {profile?.current_xp ?? 0} XP
                </span>
              </div>
            </div>

            {profile && (
              <form onSubmit={handleSaveUsername} className="space-y-2">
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
                    className="bg-bone text-ink px-3 py-2 font-mono text-[10px] font-bold uppercase hover:bg-stamp hover:text-bone transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> {savingName ? "..." : "SAVE"}
                  </button>
                </div>
              </form>
            )}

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
              className="w-full py-2.5 border border-wire text-bone font-mono text-[11px] tracking-[0.16em] uppercase flex items-center justify-center gap-2 hover:border-stamp hover:text-stamp transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> SIGN OUT
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted leading-relaxed">
              Sign in with Google to track orders, edit your handle, and redeem
              Admit Card QR codes for XP.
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
                Secured by Supabase Auth. Admin access is restricted to verified
                founder accounts only.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
