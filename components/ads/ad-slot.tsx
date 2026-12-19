"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT;

const clientConfigured = Boolean(
  ADSENSE_CLIENT && !ADSENSE_CLIENT.includes("XXXX"),
);
const slotConfigured = Boolean(
  clientConfigured && ADSENSE_SLOT && !ADSENSE_SLOT.includes("XXXX"),
);

/**
 * Google AdSense slot.
 * - With NEXT_PUBLIC_ADSENSE_CLIENT + NEXT_PUBLIC_ADSENSE_SLOT set (see
 *   .env.local), renders a real responsive ad unit.
 * - Without them, renders a subtle placeholder so the slot is visible and
 *   ready — paste your IDs and rebuild to activate real ads.
 */
export function AdSlot() {
  useEffect(() => {
    if (!slotConfigured) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers / not-yet-loaded: ads simply don't fill.
    }
  }, []);

  if (!slotConfigured) {
    // Publisher ID set but no manual slot: rely on Auto Ads (script loaded in
    // layout) and show nothing here.
    if (clientConfigured) return null;
    return (
      <div className="mx-auto w-full max-w-3xl" aria-hidden="true">
        <div className="rounded-3xl border border-dashed border-slate-300/80 bg-white/40 px-4 py-8 text-center dark:border-white/15 dark:bg-white/[0.04]">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Advertisement
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Google AdSense slot ready — paste your publisher &amp; slot IDs in
            `.env.local` (`NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT`)
            to activate.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl text-center">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
