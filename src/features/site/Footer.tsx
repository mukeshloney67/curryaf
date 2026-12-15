import Link from "next/link";
import { LogoMark } from "@/design/brand";

const COLS = [
  { head: "Learn", links: [["Australian English", "/accents#au"], ["British English", "/accents#uk"], ["American English", "/accents#us"], ["Try a lesson", "/demo"]] },
  { head: "CurryAF", links: [["How it works", "/how-it-works"], ["Pricing", "/pricing"], ["FAQ", "/faq"], ["About", "/about"]] },
  { head: "Legal", links: [["Privacy", "/privacy"], ["Terms", "/terms"], ["Refunds", "/refunds"]] },
];

/** The wordmark printed three times, once per ink, slightly off register. Lines up on hover. */
function RisoWordmark() {
  const layer = "display absolute inset-0 select-none leading-[0.8] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] mix-blend-multiply";
  return (
    <div aria-hidden="true" className="group relative mx-auto h-[0.8em] w-full max-w-[1440px] overflow-hidden px-[clamp(16px,4vw,48px)] text-[clamp(84px,22vw,330px)]" style={{ fontStretch: "130%" }}>
      <div className="relative h-full">
        <span className={`${layer} text-au group-hover:translate-x-0 translate-x-[0.035em] translate-y-[0.02em]`}>curryaf</span>
        <span className={`${layer} text-[#ff6b5e] group-hover:translate-x-0 -translate-x-[0.03em]`}>curryaf</span>
        <span className={`${layer} text-[#6f86ff] group-hover:translate-y-0 -translate-y-[0.025em]`}>curryaf</span>
      </div>
    </div>
  );
}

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
                    <Link href={href} className="inline-flex min-h-10 items-center text-[15px] font-medium hover:underline hover:decoration-2 hover:underline-offset-4">
                      {label}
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
        <span>Design prototype. Sample content only.</span>
      </div>
    </footer>
  );
}
