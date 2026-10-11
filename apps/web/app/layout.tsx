import "@workspace/ui/globals.css";

import { Figtree, Geist_Mono } from "next/font/google";
import Script from "next/script";

import { cn } from "@workspace/ui/lib/utils";

import { COLOR_THEME_BOOT_SCRIPT } from "@/components/theme/color-themes";
import { ThemeProvider } from "@/components/theme-provider";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", figtree.variable)}
    >
      <Script id="restaurant-color-theme" strategy="beforeInteractive">
        {COLOR_THEME_BOOT_SCRIPT}
      </Script>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
