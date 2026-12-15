import { Bricolage_Grotesque, Instrument_Serif, Inter } from "next/font/google";
import { NavTracker } from "@/components/BackLink";
import MotionPref from "@/components/MotionPref";
import { Toaster } from "@/components/toast";

/**
 * Parked JKSSB-era screens and the admin panel. They still run against the real backend and
 * real sign-in, unchanged, at their old addresses. Nothing in the redesigned site links here.
 * They are kept until Phase 2 decides what replaces them.
 */
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export default function LegacyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`legacy-root ${bricolage.variable} ${instrument.variable} ${inter.variable}`}>
      {children}
      <Toaster />
      <NavTracker />
      <MotionPref />
    </div>
  );
}
