import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Serif, Inter } from "next/font/google";
import { NavTracker } from "@/components/BackLink";
import MotionPref from "@/components/MotionPref";
import { Toaster } from "@/components/toast";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CurryAF · crack the JKSSB GK section, daily",
    template: "%s · CurryAF",
  },
  description:
    "Daily current affairs, static GK and J&K GK quizzes built on the real JKSSB pattern. Ten minutes a day. Works on 2G.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${instrument.variable} ${inter.variable}`}>
      <body>
        {children}
        <Toaster />
        <NavTracker />
        <MotionPref />
      </body>
    </html>
  );
}
