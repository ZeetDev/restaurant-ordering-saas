import "@workspace/ui/globals.css";

import { DM_Sans, Fraunces, JetBrains_Mono } from "next/font/google";
import Script from "next/script";

import { HapticsRuntime } from "@workspace/ui/behavior/haptics";
import type { Viewport } from "next";

import { pageMetadata } from "@/lib/page-metadata";

import { SnackbarHost } from "@/components/feedback/snackbar-host";
import { COLOR_THEME_BOOT_SCRIPT } from "@/components/theme/color-themes";
import { ThemeProvider } from "@/components/theme-provider";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains_mono",
});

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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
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
