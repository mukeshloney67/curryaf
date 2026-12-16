import type { ReactNode } from "react";
import { KineticText } from "@/design/kinetic";
import { Footer } from "./Footer";
import { PublicNav } from "./PublicNav";

/** Signed-out page frame: nav, main landmark, footer. */
export function PublicShell({ children, accent }: { children: ReactNode; accent?: "au" | "uk" | "us" | "all" }) {
  return (
    <div data-accent={accent}>
      <PublicNav />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}

/** Opening block for a public page. The big headline is the page's one loud thing. */
export function PageIntro({ title, sub, children, side, className = "" }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; side?: ReactNode; className?: string }) {
  return (
    <header className={`shell-wide grid grid-cols-1 items-end gap-10 pt-14 pb-14 sm:pt-20 sm:pb-20 ${side ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" : ""} ${className}`}>
      <div>
        {typeof title === "string" ? <KineticText as="h1" trigger="mount" text={title} className="display text-[clamp(44px,7vw,96px)]" /> : <h1 className="display text-[clamp(44px,7vw,96px)]">{title}</h1>}
        {sub && <p className="mt-6 max-w-[54ch] text-[18px] leading-relaxed text-night/75 sm:text-[20px]">{sub}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
      {side && <div className="min-w-0">{side}</div>}
    </header>
  );
}

export function Block({ id, title, sub, children, className = "", tone }: { id: string; title: ReactNode; sub?: ReactNode; children: ReactNode; className?: string; tone?: "white" | "tint" | "night" }) {
  const bg = tone === "white" ? "bg-white" : tone === "tint" ? "bg-accent-tint" : tone === "night" ? "bg-night text-white" : "";
  return (
    <section aria-labelledby={id} className={`${bg} py-16 sm:py-24 ${className}`}>
      <div className="shell-wide">
        <div className="mb-10 max-w-[760px] sm:mb-12">
          {typeof title === "string" ? (
            <KineticText as="h2" id={id} text={title} className="display text-[clamp(32px,4.6vw,64px)]" />
          ) : (
            <h2 id={id} className="display text-[clamp(32px,4.6vw,64px)]">
              {title}
            </h2>
          )}
          {sub && <p className={`mt-4 max-w-[56ch] text-[17px] leading-relaxed ${tone === "night" ? "text-white/70" : "text-night/75"}`}>{sub}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
