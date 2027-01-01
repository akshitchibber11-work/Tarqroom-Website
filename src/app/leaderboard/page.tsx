"use client";

import React from "react";
import { Trophy, Flame, RefreshCw, ShieldCheck, Crown } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { useStore } from "@/components/StoreProvider";

interface LeaderboardEntry {
  username: string;
  level: number;
  current_xp: number;
  rank: string;
  special_role?: "default" | "admin" | "council" | "architect";
}

export default function LeaderboardPage() {
  const { profile } = useStore();
  const [rows, setRows] = React.useState<LeaderboardEntry[]>([]);
  const [soldCount, setSoldCount] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadLeaderboard = React.useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [boardRes, soldRes] = await Promise.all([
      sb.rpc("get_cult_leaderboard"),
      sb.rpc("get_total_items_sold"),
    ]);
    if (!boardRes.error && Array.isArray(boardRes.data)) {
      setRows((boardRes.data as LeaderboardEntry[]).slice(0, 8));
    }
    if (!soldRes.error && typeof soldRes.data === "number") {
      setSoldCount(soldRes.data);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadLeaderboard();
    // Auto-refresh every 5 minutes (300000 ms)
    const timer = window.setInterval(loadLeaderboard, 300000);
    return () => window.clearInterval(timer);
  }, [loadLeaderboard]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-wire">
        <div>
          <span className="stamp-solid mb-2 inline-flex items-center gap-1.5">
            <Trophy className="w-3 h-3" /> AUTO-UPDATING
          </span>
          <h1 className="font-display text-4xl sm:text-6xl tracking-wide uppercase leading-none">
            CULT LEADERBOARD
          </h1>
          <p className="text-xs sm:text-sm font-mono text-muted mt-2">
            Top 8 ranked by level &amp; archive standing. Updates every 5 mins.
          </p>
        </div>
        <button
          onClick={loadLeaderboard}
          className="border border-wire bg-surface p-3 text-bone hover:border-stamp hover:text-stamp transition-colors shrink-0"
          title="Refresh ranks"
          aria-label="Refresh leaderboard"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {soldCount !== null && (
        <div className="inline-flex items-center gap-2 border border-stamp/60 bg-stamp/10 px-3.5 py-2 font-mono text-xs text-bone">
          <Flame className="w-3.5 h-3.5 text-stamp" />
          <span className="font-bold">{soldCount}+ Posters Sold!</span>
        </div>
      )}

      {loading && rows.length === 0 ? (
        <div className="border border-wire bg-surface py-16 text-center font-mono text-xs text-muted uppercase tracking-[0.18em]">
          LOADING RANKS...
        </div>
      ) : rows.length === 0 ? (
        <div className="border border-wire bg-surface py-16 text-center space-y-2">
          <div className="stamp-badge">NO RANKINGS YET</div>
          <p className="text-sm text-muted">
            Sign in with Google and place an order to claim #1.
          </p>
        </div>
      ) : (
        <div className="border border-wire bg-surface divide-y divide-wire">
          {rows.map((entry, idx) => {
            const pos = idx + 1;
            const xpInLevel = entry.current_xp % 100;
            const isYou = profile?.username === entry.username;
            return (
              <div
                key={`${entry.username}-${idx}`}
                className={`p-4 sm:p-5 flex items-center gap-3 sm:gap-5 ${
                  isYou ? "bg-stamp/10" : "hover:bg-concrete/40"
                } transition-colors`}
              >
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center font-display text-xl sm:text-2xl border ${
                    pos === 1
                      ? "bg-stamp text-bone border-stamp"
                      : pos === 2
                      ? "bg-bone text-ink border-bone"
                      : pos === 3
                      ? "bg-kraft text-ink border-kraft"
                      : "bg-ink text-muted border-wire"
                  }`}
                >
                  {pos}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl sm:text-2xl tracking-wide text-bone leading-none truncate">
                      {entry.username}
                    </span>
                    {entry.special_role === "admin" ? (
                      <span className="stamp-solid text-[8px] py-0.5 px-1.5 inline-flex items-center gap-1">
                        <ShieldCheck className="w-2.5 h-2.5" /> ADMIN
                      </span>
                    ) : entry.special_role === "architect" ? (
                      <span className="bg-bone text-ink border border-bone font-mono text-[8px] font-bold tracking-[0.14em] uppercase py-0.5 px-1.5 inline-flex items-center gap-1">
                        <Crown className="w-2.5 h-2.5 text-stamp" /> THE COUNCIL: ARCHITECT
                      </span>
                    ) : entry.special_role === "council" ? (
                      <span className="bg-kraft text-ink border border-kraft font-mono text-[8px] font-bold tracking-[0.14em] uppercase py-0.5 px-1.5 inline-flex items-center gap-1">
                        <Crown className="w-2.5 h-2.5" /> THE COUNCIL
                      </span>
                    ) : (
                      <span className="stamp-badge text-[8px] py-0.5 px-1.5 inline-flex items-center gap-1">
                        <Flame className="w-2.5 h-2.5" /> {entry.rank}
                      </span>
                    )}
                    {isYou && (
                      <span className="font-mono text-[9px] text-stamp font-bold uppercase">
                        YOU
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-ink border border-wire overflow-hidden max-w-xs">
                      <div
                        className="h-full bg-stamp transition-all duration-500"
                        style={{ width: `${xpInLevel}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-muted shrink-0">
                      {xpInLevel}/100 XP
                    </span>
                  </div>
                </div>

                <div className="text-right font-mono shrink-0">
                  <div className="text-sm sm:text-base font-bold text-bone">
                    LVL {entry.level}
                  </div>
                  <div className="text-[9px] text-muted uppercase">
                    {entry.current_xp} XP
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
