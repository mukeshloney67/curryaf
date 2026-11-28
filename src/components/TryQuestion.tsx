"use client";

import Link from "next/link";
import { useState } from "react";
import { Burst, Check, Chinu, Cross } from "./ui";

const OPTIONS = [
  { key: "a", text: "Banihal Pass" },
  { key: "b", text: "Zoji La" },
  { key: "c", text: "Khardung La" },
  { key: "d", text: "Sinthan Top" },
];
const CORRECT = "b";

/** The "try one question" card in the landing hero. */
export default function TryQuestion() {
  const [picked, setPicked] = useState<string | null>(null);
  const revealed = picked !== null;
  const won = picked === CORRECT;

  return (
    <div id="try" className="relative min-w-0 max-w-[480px] flex-[1_1_380px] px-2.5 pt-10 pb-5">
      <Chinu width={110} mood={!revealed || won ? "grin" : "sad"} className="anim-wiggle absolute -left-9 -top-6 z-[4]" />

      <div className="relative">
        <div className="absolute inset-0 rounded-[32px] border-[3px] border-ink bg-pink" style={{ transform: "rotate(6deg) translate(10px, 8px)" }} />
        <div className="absolute inset-0 rounded-[32px] bg-ink" style={{ transform: "rotate(-4deg) translate(-6px, 6px)" }} />
        <div className="relative flex flex-col gap-3 rounded-[32px] border-[3px] border-ink bg-white px-[22px] pt-[30px] pb-[22px] text-ink">
          <div className="flex items-center justify-between">
            <span className="rounded-full border-[2.5px] border-ink bg-lime px-3 py-1 text-xs font-extrabold tracking-[0.08em]">J&amp;K GK · TRY ONE</span>
            <span className="text-xs font-bold text-zinc-600">no sign-up needed</span>
          </div>
          <h2 className="my-1 font-display text-[32px] leading-none font-extrabold tracking-[-0.04em]">
            Which pass links Srinagar to <span className="font-serif font-normal italic tracking-normal">Leh?</span>
          </h2>

          {OPTIONS.map((o) => {
            const isRight = revealed && o.key === CORRECT;
            const isWrong = revealed && o.key === picked && o.key !== CORRECT;
            let look = "bg-white shadow-hard-sm";
            if (isRight) look = "bg-lime shadow-hard -rotate-[1.5deg] scale-[1.02]";
            else if (isWrong) look = "bg-pink shadow-[2px_2px_0_#0B0B0F] line-through";
            else if (revealed) look = "bg-white opacity-45";
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => setPicked(o.key)}
                disabled={revealed}
                className={`flex min-h-14 w-full cursor-pointer disabled:cursor-default items-center gap-3 rounded-full border-[3px] border-ink py-2 pr-4 pl-2 text-base font-extrabold text-ink transition-transform duration-150 ${look}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[22px] italic text-lime">{o.key}</span>
                <span className="flex-1 text-left">{o.text}</span>
                {isRight && <Check label="Correct" />}
                {isWrong && <Cross label="Wrong" />}
              </button>
            );
          })}

          {revealed && (
            <p className="mt-1 rounded-2xl bg-cream px-3.5 py-3 text-sm leading-normal">
              <span className="font-serif text-xl italic">why:</span> Zoji La on the Srinagar–Leh highway (NH-1) links the Kashmir Valley with Ladakh. Snow closes it for part of every winter.
            </p>
          )}

          {revealed && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPicked(null)} className="min-h-11 cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-sm font-extrabold">try again</button>
              <Link href="/quiz" className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-ink px-4 text-sm font-extrabold text-lime">play today&apos;s drop →</Link>
            </div>
          )}
        </div>

        {revealed && (
          <span className={`anim-pop absolute -top-[22px] -right-3.5 z-[5] rounded-2xl border-[3px] border-ink px-3.5 py-1.5 font-display text-[22px] font-extrabold text-ink shadow-[4px_4px_0_#0B0B0F] ${won ? "bg-lime" : "bg-white"}`}>
            {won ? "nailed it." : "close one."}
          </span>
        )}
      </div>

      <Burst size={120} className="absolute! -right-10 -bottom-10 z-[3]">
        <span className="font-display text-[34px] leading-none font-extrabold">15</span>
        <span className="text-[11px] font-extrabold tracking-[0.08em]">Qs A DAY</span>
      </Burst>
    </div>
  );
}
