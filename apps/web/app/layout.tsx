import "@workspace/ui/globals.css";
import "./fonts.css";

import Script from "next/script";

import type { Viewport } from "next";

import { pageMetadata } from "@/lib/page-metadata";

import { COLOR_THEME_BOOT_SCRIPT } from "@/components/theme/color-themes";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata = pageMetadata("Restaurant workspace");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="font-sans">
      <head>
        <link
          rel="preload"
          href="/fonts/dm-sans-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/geist-mono-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <Script id="restaurant-color-theme" strategy="beforeInteractive">
          {COLOR_THEME_BOOT_SCRIPT}
        </Script>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
