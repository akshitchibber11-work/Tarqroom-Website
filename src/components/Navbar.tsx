"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  User,
  MoreVertical,
  X,
  Instagram,
  Package,
  Trophy,
  Layers,
  Upload,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { ProfileCardPopover } from "./ProfileCardPopover";

const BASE_NAV_LINKS = [
  { href: "/shop", label: "ARCHIVE" },
  { href: "/studio", label: "BUILD ROLL" },
  { href: "/orders", label: "MY ORDERS" },
  { href: "/leaderboard", label: "LEADERBOARD" },
];

export function Navbar() {
  const pathname = usePathname();
  const { cartCount, setCartOpen, setAuthOpen, user, profile, isAdmin } = useStore();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileCardOpen, setProfileCardOpen] = React.useState(false);

  const navLinks = isAdmin
    ? [...BASE_NAV_LINKS, { href: "/admin", label: "ADMIN" }]
    : BASE_NAV_LINKS;

  return (
    <header className="sticky top-0 z-50 bg-ink/95 backdrop-blur-md border-b border-wire">
      {/* Raw marquee strip (GPU-accelerated for smooth mobile + desktop) */}
      <div className="bg-bone text-ink overflow-hidden py-1.5 border-b border-ink">
        <div className="marquee-track font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase font-medium">
          {[0, 1].map((loop) => (
            <div key={loop} className="flex items-center gap-8 pr-8 shrink-0">
              <span>TARQROOM ARCHIVE</span>
              <span className="text-stamp">●</span>
              <span>POLAROIDS ₹25 / FRAME</span>
              <span className="text-stamp">●</span>
              <span>POSTERS: A5 ₹45 · A4 ₹70 · A3 ₹90</span>
              <span className="text-stamp">●</span>
              <span>DELIVERING TO: UPES BIDHOLI · KANDOLI · PONDHA · PREMNAGAR</span>
              <span className="text-stamp">●</span>
              <span>PAYMENTS VIA INSTAGRAM DM (@TARQROOM)</span>
              <span className="text-stamp">●</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tarqroom-logo.png"
            alt="TARQROOM Seal"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-contain transition-transform duration-700 ease-out group-hover:rotate-[180deg] drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-2xl sm:text-[1.7rem] tracking-[0.04em] text-bone group-hover:text-stamp transition-colors duration-200">
              TARQROOM
            </span>
            <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.22em] text-muted uppercase mt-0.5">
              POLAROID PUBLISHER
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 lg:gap-7">
          {navLinks.map((link) => {
            const active =
              link.href !== "/" && pathname === link.href.split("?")[0] && !link.href.includes("?");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`font-mono text-xs lg:text-[13px] font-medium tracking-[0.14em] uppercase transition-colors duration-200 hover:text-stamp ${
                  active ? "text-stamp" : "text-bone"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Always-active Instagram gradient icon button */}
          <a
            href="https://instagram.com/tarqroom"
            target="_blank"
            rel="noreferrer"
            className="btn-fluid inline-flex items-center justify-center p-2 sm:p-2.5 bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white shadow-[0_0_16px_rgba(221,42,123,0.45)] hover:brightness-110"
            title="TARQROOM on Instagram"
            aria-label="TARQROOM on Instagram"
          >
            <Instagram className="w-4 h-4" />
          </a>

          <div className="relative">
            <button
              onClick={() => {
                if (user) {
                  setProfileCardOpen((v) => !v);
                } else {
                  setAuthOpen(true);
                }
              }}
              className={`inline-flex items-center gap-2 border px-2.5 sm:px-3.5 py-2 font-mono text-[11px] sm:text-xs font-medium tracking-[0.12em] uppercase transition-colors duration-200 ${
                profileCardOpen && user
                  ? "border-stamp text-stamp"
                  : "border-wire text-bone hover:border-stamp hover:text-stamp"
              }`}
              title={user ? "Open profile card" : "Sign in with Google"}
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {user
                  ? isAdmin
                    ? "ADMIN"
                    : (profile?.username ?? user.name).slice(0, 10)
                  : "SIGN IN"}
              </span>
            </button>

            <ProfileCardPopover
              open={profileCardOpen}
              onClose={() => setProfileCardOpen(false)}
            />
          </div>

          <button
            onClick={() => setCartOpen(true)}
            className="btn-fluid inline-flex items-center gap-2 bg-bone text-ink px-3.5 sm:px-4 py-2 font-mono text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase hover:bg-stamp hover:text-bone"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ENVELOPE</span>
            <span className="bg-ink text-bone px-1.5 py-0.5 text-[10px] leading-none">
              {cartCount}
            </span>
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 border border-wire text-bone hover:border-stamp hover:text-stamp transition-colors"
            aria-label="Open navigation menu"
            title="Menu"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <MoreVertical className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile 3-dots slide-in side drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-[95] flex justify-end">
          <div
            className="flex-1 bg-black/75 backdrop-blur-[2px] backdrop-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="w-[78vw] max-w-xs bg-ink border-l border-wire h-full flex flex-col shadow-2xl drawer-in">
            <div className="px-5 py-4 border-b border-wire flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/tarqroom-logo.png"
                  alt="TARQROOM"
                  className="w-8 h-8 rounded-full object-contain"
                />
                <span className="font-display text-2xl tracking-wide text-bone leading-none">
                  TARQROOM
                </span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 border border-wire text-bone hover:border-stamp hover:text-stamp"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
              {[
                { href: "/shop", label: "ARCHIVE", icon: Layers },
                { href: "/studio", label: "BUILD ROLL", icon: Upload },
                { href: "/orders", label: "MY ORDERS", icon: Package },
                { href: "/leaderboard", label: "LEADERBOARD", icon: Trophy },
                ...(isAdmin
                  ? [{ href: "/admin", label: "ADMIN CONSOLE", icon: ShieldCheck }]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 border-b border-wire/60 font-mono text-xs font-medium tracking-[0.16em] uppercase transition-colors ${
                      active
                        ? "text-stamp bg-stamp/10 border-stamp/40"
                        : "text-bone hover:text-stamp"
                    }`}
                  >
                    <Icon className="w-4 h-4 text-stamp shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-5 border-t border-wire space-y-2.5 bg-surface">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setAuthOpen(true);
                }}
                className="w-full py-2.5 border border-wire bg-ink text-bone font-mono text-[11px] font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2 hover:border-stamp hover:text-stamp"
              >
                <User className="w-3.5 h-3.5" />
                {user
                  ? isAdmin
                    ? "ADMIN PROFILE"
                    : (profile?.username ?? user.name).slice(0, 14)
                  : "SIGN IN WITH GOOGLE"}
              </button>

              <a
                href="https://instagram.com/tarqroom"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white font-mono text-[11px] font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2"
              >
                <Instagram className="w-4 h-4" /> @TARQROOM
              </a>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
