import "@workspace/ui/globals.css";

import { DM_Sans, Geist_Mono } from "next/font/google";
import Script from "next/script";

import { cn } from "@workspace/ui/lib/utils";
import type { Viewport } from "next";

import { COLOR_THEME_BOOT_SCRIPT } from "@/components/theme/color-themes";
import { ThemeProvider } from "@/components/theme-provider";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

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
      className={cn("font-sans", dmSans.variable, fontMono.variable)}
    >
      <body>
        <Script id="restaurant-color-theme" strategy="beforeInteractive">
          {COLOR_THEME_BOOT_SCRIPT}
        </Script>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
