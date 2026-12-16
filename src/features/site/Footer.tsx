import Link from "next/link";
import { LogoMark } from "@/design/brand";
import { RollText } from "@/design/kinetic";
import { RisoWordmark } from "./RisoWordmark";

const COLS = [
  { head: "Learn", links: [["Australian English", "/accents#au"], ["British English", "/accents#uk"], ["American English", "/accents#us"], ["Try a lesson", "/demo"]] },
  { head: "CurryAF", links: [["How it works", "/how-it-works"], ["Pricing", "/pricing"], ["FAQ", "/faq"], ["About", "/about"]] },
  { head: "Legal", links: [["Privacy", "/privacy"], ["Terms", "/terms"], ["Refunds", "/refunds"]] },
];

export function Footer() {
  return (
    <footer className="overflow-hidden bg-white pt-16">
      <div className="grid grid-cols-1 shell-wide gap-12 pb-14 md:grid-cols-[1.2fr_2fr]">
        <div className="max-w-[340px]">
          <LogoMark size={44} />
          <p className="mt-4 text-[15px] leading-relaxed text-mute">English practice in three accents. Speak it, hear it, use it, ten minutes at a time.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={c.head}>
              <h2 className="mb-3 text-sm font-semibold text-mute">{c.head}</h2>
              <ul className="flex flex-col">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-10 items-center text-[15px] font-medium">
                      <RollText text={label} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <RisoWordmark />
      <div className="shell-wide flex flex-wrap items-center justify-between gap-3 border-t border-night/10 py-5 text-[13px] text-mute">
        <span>© 2026 CurryAF</span>
        <span>Learn Australian, British and American English</span>
      </div>
    </footer>
  );
}
