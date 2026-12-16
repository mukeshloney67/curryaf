"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ACCENT_ORDER, ACCENTS } from "@/design/accents";
import { AccentBadge, Logo } from "@/design/brand";
import { Icon } from "@/design/icons";
import { ButtonLink } from "@/design/ui";
import { RollText, ScrollRuler, SmoothScroll } from "@/design/kinetic";
import { useHydrated, useProto } from "@/prototype/store";

export const PUBLIC_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/accents", label: "Accents" },
  { href: "/demo", label: "Try a lesson" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

/** `ruler` adds the scroll progress ticks on the right edge (long pages only). */
export function PublicNav({ tone = "paper", ruler = false }: { tone?: "paper" | "clear"; ruler?: boolean }) {
  const path = usePathname();
  const s = useProto();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = hydrated && s.signedIn;

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <SmoothScroll />
      {ruler && <ScrollRuler />}
      <header
        className={`sticky top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
          scrolled || open ? "bg-paper/95 shadow-[0_1px_0_rgb(23_19_43/0.08)] backdrop-blur-sm" : tone === "clear" ? "bg-transparent" : "bg-paper"
        }`}
      >
        <nav aria-label="Main" className="shell-wide flex h-[68px] items-center gap-3 lg:h-[76px]">
          <Logo />
          <ul className="ml-6 hidden items-center gap-1 lg:flex">
            {PUBLIC_LINKS.map((l) => {
              const on = path === l.href;
              return (
                <li key={l.href}>
                  <Link href={l.href} aria-current={on ? "page" : undefined} className={`relative inline-flex min-h-11 items-center rounded-full px-3.5 text-[15px] font-medium transition-colors ${on ? "text-night" : "text-night/70 hover:text-night"}`}>
                    {on && <motion.span layoutId="pubnav" className="absolute inset-0 rounded-full bg-night/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                    <RollText text={l.label} className="relative" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="ml-auto flex items-center gap-2">
            {signedIn ? (
              <ButtonLink href="/home" size="sm" iconRight="arrowRight">
                Open the app
              </ButtonLink>
            ) : (
              <>
                <Link href="/login" className="hidden min-h-11 items-center rounded-full px-4 text-[15px] font-semibold hover:bg-night/[0.06] sm:inline-flex">
                  <RollText text="Log in" />
                </Link>
                <ButtonLink href="/join" size="sm" className="sm:min-h-11 sm:px-5 sm:text-[15px]">
                  Start free
                </ButtonLink>
              </>
            )}
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full hover:bg-night/[0.06] lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              <Icon name={open ? "x" : "menu"} />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "calc(100dvh - 68px)" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              className="overflow-y-auto bg-paper lg:hidden"
            >
              <div className="shell flex flex-col gap-1 pt-2 pb-8">
                {PUBLIC_LINKS.map((l, i) => (
                  <motion.div key={l.href} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i + 0.05 }}>
                    <Link href={l.href} className="display flex min-h-14 items-center justify-between border-b border-night/10 text-[28px]">
                      {l.label}
                      <Icon name="arrowRight" size={22} />
                    </Link>
                  </motion.div>
                ))}
                <p className="mt-6 mb-2 text-sm font-semibold text-mute">Pick an accent</p>
                <div className="grid grid-cols-3 gap-2">
                  {ACCENT_ORDER.map((id) => (
                    <Link key={id} href={`/accents#${id}`} data-accent={id} className="flex flex-col items-center gap-2 rounded-card bg-accent-tint px-2 py-4 text-center">
                      <AccentBadge id={id} size={44} />
                      <span className="voice text-lg leading-none">{ACCENTS[id].name}</span>
                    </Link>
                  ))}
                </div>
                {!signedIn && (
                  <div className="mt-6 grid grid-cols-2 gap-2">
                    <ButtonLink href="/login" variant="light" size="lg">
                      Log in
                    </ButtonLink>
                    <ButtonLink href="/join" size="lg">
                      Start free
                    </ButtonLink>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
