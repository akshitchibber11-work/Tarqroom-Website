"use client";

import React from "react";
import Link from "next/link";
import { LogOut, Check, Pencil, ShieldCheck, X } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { useStore } from "./StoreProvider";

interface ProfileCardPopoverProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Compact gamified profile popover card anchored beneath the signed-in
 * navbar button. Reads live `public.profiles` data from Supabase without
 * modifying any Google Sign-In flow.
 */
export function ProfileCardPopover({ open, onClose }: ProfileCardPopoverProps) {
  const { user, profile, isAdmin, signOut, refreshProfile, notify } = useStore();
  const [editing, setEditing] = React.useState(false);
  const [usernameDraft, setUsernameDraft] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (profile?.username) {
      setUsernameDraft(profile.username);
    }
  }, [profile?.username]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open, onClose]);

  if (!open || !user) return null;

  const level = profile?.level ?? 0;
  const totalXp = profile?.current_xp ?? 0;
  const xpIntoLevel = totalXp % 100;
  const xpPct = Math.min(100, Math.max(0, xpIntoLevel));
  const rank = profile?.rank ?? "INITIATE";
  const displayUsername = profile?.username ?? user.name;

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const cleaned = usernameDraft.trim();
    if (!sb || !user.id || cleaned.length < 2) return;
    setSaving(true);
    const { error } = await sb
      .from("profiles")
      .update({ username: cleaned })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      notify(`UPDATE FAILED: ${error.message}`, "stamp");
    } else {
      await refreshProfile();
      setEditing(false);
      notify("USERNAME SAVED", "stamp");
    }
  };

  return (
    <div
      ref={cardRef}
      className="absolute right-0 top-[calc(100%+10px)] w-72 sm:w-80 bg-ink border border-wire shadow-[0_24px_60px_rgba(0,0,0,0.85)] z-[70] modal-in"
    >
      {/* Top header strip */}
      <div className="px-4 py-3 border-b border-wire bg-surface flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tarqroom-logo.png"
            alt="TARQROOM"
            className="w-7 h-7 rounded-full object-contain shrink-0"
          />
          <span className={isAdmin ? "stamp-solid" : "stamp-badge"}>
            {isAdmin ? "ADMIN" : rank}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-muted hover:text-bone transition-colors"
          aria-label="Close profile card"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4">
        {/* Username + Email */}
        <div className="space-y-1">
          {editing ? (
            <form onSubmit={handleSaveUsername} className="flex items-center gap-1.5">
              <input
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value)}
                minLength={2}
                maxLength={28}
                autoFocus
                className="flex-1 min-w-0 bg-surface border border-wire px-2 py-1 font-mono text-xs text-bone focus:outline-none focus:border-bone"
              />
              <button
                type="submit"
                disabled={saving}
                className="bg-bone text-ink px-2 py-1 font-mono text-[10px] font-bold uppercase hover:bg-stamp hover:text-bone transition-colors inline-flex items-center gap-1"
              >
                <Check className="w-3 h-3" /> {saving ? "..." : "OK"}
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-2xl tracking-wide text-bone leading-none truncate">
                {displayUsername}
              </div>
              {profile && (
                <button
                  onClick={() => {
                    setUsernameDraft(displayUsername);
                    setEditing(true);
                  }}
                  className="text-muted hover:text-bone p-1 shrink-0"
                  title="Edit username"
                  aria-label="Edit username"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
          <div className="font-mono text-[10px] text-muted truncate">
            {user.email}
          </div>
        </div>

        {/* Gamified Level & XP block (placeholder-ready for admin flip awards) */}
        <div className="border border-wire bg-surface p-3 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
            <span className="text-bone font-bold">LEVEL {level}</span>
            <span className="text-stamp font-bold">{xpIntoLevel} / 100 XP</span>
          </div>

          <div className="h-1.5 w-full bg-wire overflow-hidden">
            <div
              className="h-full bg-stamp transition-all duration-500 ease-out"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          <div className="font-mono text-[9px] text-muted text-center tracking-[0.06em]">
            (Order to gain XP)
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-1">
          {isAdmin && (
            <Link
              href="/admin"
              onClick={onClose}
              className="btn-fluid w-full py-2 bg-stamp text-bone font-mono text-[10px] font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 hover:bg-stampDark"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> OPEN ADMIN CONSOLE
            </Link>
          )}

          <button
            onClick={async () => {
              await signOut();
              onClose();
            }}
            className="w-full py-2 border border-wire text-bone/85 font-mono text-[10px] tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 hover:border-stamp hover:text-stamp transition-colors"
          >
            <LogOut className="w-3 h-3" /> SIGN OUT
          </button>
        </div>
      </div>
    </div>
  );
}
