"use client";

import React from "react";
import { useStore } from "./StoreProvider";

/**
 * Ultra-lightweight GPU-composited snowfall overlay (22 tiny dots).
 * Zero canvas loop, zero JS timers — runs silky-smooth even on low-end phones.
 * Toggled live from /admin → APPEARANCE (`public.site_settings`).
 */
const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 98) + 1,
  size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
  delay: ((i * 0.43) % 7).toFixed(2),
  duration: (8 + (i % 6) * 1.4).toFixed(2),
  opacity: (0.28 + (i % 4) * 0.14).toFixed(2),
}));

export function Snowfall() {
  const { snowfallEnabled } = useStore();
  if (!snowfallEnabled) return null;

  return (
    <div
      className="fixed inset-0 z-[35] pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="snow-dot"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `-${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
