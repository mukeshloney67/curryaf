import type { Metadata } from "next";
import Link from "next/link";
import { ArrowCircle, Chinu, Grain, Logo, Marquee } from "@/components/ui";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#07070A] text-white">
      <Grain id="grain-404" opacity={0.1} light />

      <div className="page-wrap relative w-full pt-6">
        <Logo size={26} />
      </div>

      <main className="page-wrap relative flex w-full flex-1 flex-wrap items-center justify-between gap-10 pt-[30px] pb-[60px]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col">
          <span className="-rotate-3 self-start rounded-full bg-pink px-3.5 py-1.5 text-sm font-extrabold text-ink">error 404</span>
          <h1 className="relative mt-4 font-display text-[clamp(200px,26vw,380px)] leading-[0.8] font-extrabold tracking-[-0.09em]">
            <span aria-hidden="true" className="anim-glitch absolute top-1 left-1.5 text-electric">404</span>
            <span className="relative text-lime">404</span>
          </h1>
          <p className="mt-[22px] font-serif text-[clamp(40px,4.4vw,66px)] leading-none italic">bro thought this page existed.</p>
          <p className="mt-3.5 max-w-[520px] text-lg leading-normal text-zinc-400">The link is broken or the page moved. Your streak is safe though. Pick a way back:</p>
          <div className="mt-[26px] flex flex-wrap gap-3">
            <Link href="/" className="flex h-[62px] items-center gap-3 rounded-full bg-lime pr-2 pl-6 font-display text-xl font-extrabold text-ink">
              take me home <ArrowCircle size={46} />
            </Link>
            <Link href="/quiz" className="flex h-[62px] items-center rounded-full border-2 border-white px-6 font-serif text-2xl italic">
              or do today&apos;s drop
            </Link>
          </div>
        </div>

        <div className="flex min-w-0 flex-[0_1_380px] flex-col items-center gap-[18px]">
          <div className="relative">
            <Chinu width={190} outline="#FFFFFF" mood="confused" label="Chinu, the Chinar leaf mascot, looking confused" className="anim-wiggle" />
            <span aria-hidden="true" className="absolute -top-2.5 -right-6 rotate-[14deg] font-display text-7xl font-extrabold text-pink">?</span>
          </div>
          <div className="flex rotate-2 flex-col gap-1.5 rounded-[26px] bg-white px-5 py-[18px] text-ink shadow-[6px_6px_0_#D4FF3F]">
            <span className="text-xs font-extrabold tracking-[0.14em]">WHILE YOU&apos;RE LOST, A FACT</span>
            <span className="font-display text-xl leading-tight font-bold tracking-[-0.02em]">The Jawahar Tunnel under the Banihal Pass opened in 1956. Unlike this page, it actually goes somewhere.</span>
          </div>
        </div>
      </main>

      <div className="relative overflow-hidden border-t-[3px] border-[#07070A] bg-lime py-2.5 text-[#07070A]" aria-hidden="true">
        <Marquee className="font-display text-lg font-extrabold [animation-duration:20s]" text="PAGE NOT FOUND ✦ STREAK STILL SAFE ✦ NO CAP ✦ GO HOME BESTIE ✦ LOCK BACK IN ✦" />
      </div>
    </div>
  );
}
