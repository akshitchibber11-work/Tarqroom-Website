"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, User, Menu, X, Volume2, VolumeX, Instagram } from "lucide-react";
import { useStore } from "./StoreProvider";
import { ProfileCardPopover } from "./ProfileCardPopover";

const BASE_NAV_LINKS = [
  { href: "/shop", label: "ARCHIVE" },
  { href: "/studio", label: "BUILD ROLL" },
  { href: "/shop?cat=blind-drops", label: "BLIND DROPS" },
  { href: "/shop?cat=posters", label: "POSTERS" },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    cartCount,
    setCartOpen,
    setAuthOpen,
    user,
    profile,
    isAdmin,
    soundEnabled,
    toggleSound,
  } = useStore();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileCardOpen, setProfileCardOpen] = React.useState(false);

  const navLinks = isAdmin
    ? [...BASE_NAV_LINKS, { href: "/admin", label: "ADMIN" }]
    : BASE_NAV_LINKS;

  return (
    <header className="sticky top-0 z-50 bg-ink/95 backdrop-blur-md border-b border-wire">
      {/* Raw marquee strip (GPU-accelerated for smooth mobile + desktop) */}
      <div className="bg-bone text-ink overflow-hidden py-1.5 border-b border-ink">
        <div className="marquee-track font-mono text-[10px] tracking-[0.2em] uppercase font-medium">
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/tarqroom-logo.png"
            alt="TARQROOM Seal"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-contain transition-transform duration-700 ease-out group-hover:rotate-[180deg] drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl sm:text-2xl tracking-[0.04em] text-bone group-hover:text-stamp transition-colors duration-300">
              TARQROOM
            </span>
            <span className="font-mono text-[7px] sm:text-[8px] tracking-[0.22em] sm:tracking-[0.26em] text-muted uppercase">
              POLAROID PUBLISHER
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => {
            const active =
              link.href !== "/" && pathname === link.href.split("?")[0] && !link.href.includes("?");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`font-mono text-[11px] tracking-[0.16em] uppercase transition-colors ${
                  active ? "text-stamp" : "text-bone/80 hover:text-bone"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <a
            href="https://instagram.com/tarqroom"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center border border-wire p-2 text-bone/85 hover:border-stamp hover:text-stamp transition-colors"
            title="TARQROOM on Instagram"
            aria-label="TARQROOM on Instagram"
          >
            <Instagram className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={toggleSound}
            className={`hidden lg:inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[9px] tracking-[0.14em] uppercase transition-colors ${
              soundEnabled
                ? "border-stamp text-stamp"
                : "border-wire text-muted hover:text-bone hover:border-bone"
            }`}
            title="Toggle analog darkroom sound cues"
          >
            {soundEnabled ? (
              <Volume2 className="w-3 h-3" />
            ) : (
              <VolumeX className="w-3 h-3" />
            )}
            <span>{soundEnabled ? "SND: ON" : "SND: OFF"}</span>
          </button>

          <div className="relative">
            <button
              onClick={() => {
                if (user) {
                  setProfileCardOpen((v) => !v);
                } else {
                  setAuthOpen(true);
                }
              }}
              className={`inline-flex items-center gap-2 border px-2.5 sm:px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                profileCardOpen && user
                  ? "border-stamp text-stamp"
                  : "border-wire text-bone/85 hover:border-bone"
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
            className="btn-fluid inline-flex items-center gap-2 bg-bone text-ink px-3.5 py-2 font-mono text-[10px] font-bold tracking-[0.16em] uppercase hover:bg-stamp hover:text-bone"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ENVELOPE</span>
            <span className="bg-ink text-bone px-1.5 py-0.5 text-[9px] leading-none">
              {cartCount}
            </span>
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 border border-wire text-bone"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-wire bg-ink px-4 py-4 flex flex-col gap-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="font-mono text-xs tracking-[0.18em] text-bone/90 py-1.5 border-b border-wire/60"
            >
              {link.label}
            </Link>
          ))}
          <button
            onClick={() => {
              setMobileOpen(false);
              setAuthOpen(true);
            }}
            className="text-left font-mono text-xs tracking-[0.18em] text-stamp py-1.5"
          >
            {user ? `ACCOUNT (${user.email})` : "SIGN IN WITH GOOGLE"}
          </button>
        </div>
      )}
    </header>
  );
}
