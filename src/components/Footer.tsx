"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Instagram } from "lucide-react";
import { sendAutomatedEmail } from "@/lib/emailjs";
import { useStore } from "./StoreProvider";

export function Footer() {
  const { notify } = useStore();
  const [email, setEmail] = React.useState("");

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await sendAutomatedEmail({
      to: email.trim(),
      subject: "YOU'RE IN THE TARQROOM ARCHIVE.",
      template: "DROP_WAITLIST",
      body: "Early access unlocked before Issue 02 drops.",
    });
    notify("ADDED TO DROP LIST (EMAILJS PREVIEW)", "stamp");
    setEmail("");
  };

  return (
    <footer className="border-t border-wire bg-ink mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/tarqroom-logo.png"
              alt="TARQROOM Seal"
              className="w-14 h-14 rounded-full object-contain animate-spin-slow drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            />
            <div className="font-display text-4xl tracking-wide text-bone leading-none">
              TARQROOM<span className="text-stamp">.</span>
            </div>
          </div>
          <p className="text-sm text-muted max-w-sm leading-relaxed">
            Built to mainstream Polaroids — with archival posters (A5/A4/A3) as
            our foundation. Hand-packed local drops for UPES Bidholi, Kandoli
            Campus, Pondha Route &amp; Premnagar.
          </p>
          <form onSubmit={handleJoin} className="pt-2 flex max-w-sm">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ENTER THE REGISTRY (EMAIL)"
              className="flex-1 bg-surface border border-wire px-3.5 py-2.5 font-mono text-[11px] tracking-[0.1em] text-bone placeholder:text-muted/70 focus:outline-none focus:border-bone"
            />
            <button
              type="submit"
              className="btn-fluid bg-stamp text-bone px-4 py-2.5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-stampDark inline-flex items-center gap-1.5"
            >
              JOIN <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
          <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
            PAYMENTS &amp; HANDOVER CONFIRMED VIA{" "}
            <a
              href="https://instagram.com/tarqroom"
              target="_blank"
              rel="noreferrer"
              className="text-bone hover:text-stamp inline-flex items-center gap-1 underline underline-offset-2"
            >
              <Instagram className="w-3 h-3" /> @TARQROOM
            </a>
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <div className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
            ARCHIVE
          </div>
          <ul className="space-y-2 text-sm text-bone/80">
            <li><Link href="/shop?cat=polaroid-issues" className="hover:text-stamp">Polaroid Issues</Link></li>
            <li><Link href="/shop?cat=letter-gifting" className="hover:text-stamp">Letter Editions</Link></li>
            <li><Link href="/shop?cat=blind-drops" className="hover:text-stamp">Blind Drops</Link></li>
            <li><Link href="/shop?cat=posters" className="hover:text-stamp">A5 / A4 / A3 Prints</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <div className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
            TOOLS
          </div>
          <ul className="space-y-2 text-sm text-bone/80">
            <li><Link href="/studio" className="hover:text-stamp">Build Your Roll</Link></li>
            <li><Link href="/checkout" className="hover:text-stamp">Checkout</Link></li>
            <li><Link href="/admin" className="hover:text-stamp">Founder Console</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <div className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase">
            PRICE INDEX
          </div>
          <div className="border border-wire divide-y divide-wire font-mono text-[11px]">
            <div className="flex justify-between px-3 py-2">
              <span className="text-muted">POLAROID FRAME</span>
              <span className="text-bone">₹25</span>
            </div>
            <div className="flex justify-between px-3 py-2">
              <span className="text-muted">A5 PRINT</span>
              <span className="text-bone">₹45</span>
            </div>
            <div className="flex justify-between px-3 py-2">
              <span className="text-muted">A4 PRINT</span>
              <span className="text-bone">₹70</span>
            </div>
            <div className="flex justify-between px-3 py-2">
              <span className="text-muted">A3 PRINT</span>
              <span className="text-bone">₹90</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-wire py-5 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
        <span>© 2026 TARQROOM · DEHRADUN</span>
        <Link
          href="/vault"
          className="text-muted/70 hover:text-stamp transition-colors"
        >
          HAVE A SEAL CODE?
        </Link>
        <span>BIDHOLI · KANDOLI · PONDHA · PREMNAGAR</span>
      </div>
    </footer>
  );
}
