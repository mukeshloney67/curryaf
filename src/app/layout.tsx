import type { Metadata, Viewport } from "next";
import { Anybody, Big_Shoulders, Lexend, Libre_Caslon_Text, Shrikhand } from "next/font/google";
import "./globals.css";

/* The CurryAF voice: wide, heavy, variable width. */
const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody", display: "swap" });
/* Interface and reading text: Lexend was drawn to make reading easier. */
const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap" });
/* One voice per accent. Caslon for London, Big Shoulders for Chicago signage, Shrikhand for surf posters. */
const caslon = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-caslon", display: "swap" });
const shoulders = Big_Shoulders({ subsets: ["latin"], axes: ["opsz"], variable: "--font-shoulders", display: "swap", adjustFontFallback: false });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "CurryAF · Speak English like a local",
    template: "%s · CurryAF",
  },
  description:
    "Practise speaking, listening, pronunciation and slang in British, American or Australian English. Ten minutes a day, and it actually feels fun.",
};

export const viewport: Viewport = {
  themeColor: "#F6F4FB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anybody.variable} ${lexend.variable} ${caslon.variable} ${shoulders.variable} ${shrikhand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
