import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { AppBackground } from "@/components/app-background";
import { PwaRegister } from "@/components/pwa-register";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cloud Notes — Your notes, everywhere",
  description:
    "A secure, cloud-based notes app. Register once, then pick up your notes on any device.",
  icons: {
    icon: "/icon.svg",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Cloud Notes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4ff" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const adsenseConfigured = Boolean(
  adsenseClient && !adsenseClient.includes("XXXX"),
);

// Runs before first paint so the correct light/dark class is present (no flash).
const themeInitScript = `(function(){try{var t=localStorage.getItem('cloud-notes-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {adsenseConfigured ? (
          <Script
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
          />
        ) : null}
        <ThemeProvider>
          <AppBackground />
          <PwaRegister />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
