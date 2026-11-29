import "@workspace/ui/globals.css";

import Script from "next/script";

import { HapticsRuntime } from "@workspace/ui/behavior/haptics";
import type { Viewport } from "next";

import { pageMetadata } from "@/lib/page-metadata";

import { SnackbarHost } from "@/components/feedback/snackbar-host";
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
      <body>
        <Script id="restaurant-color-theme" strategy="beforeInteractive">
          {COLOR_THEME_BOOT_SCRIPT}
        </Script>
        <ThemeProvider>
          <HapticsRuntime />
          {children}
          <SnackbarHost />
        </ThemeProvider>
      </body>
    </html>
  );
}
