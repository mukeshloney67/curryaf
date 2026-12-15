import Link from "next/link";
import { ACCENT_ORDER, ACCENTS } from "@/design/accents";
import { Logo, Mascot } from "@/design/brand";
import { ButtonLink } from "@/design/ui";

const LOST = { au: "I've gone walkabout.", uk: "I've taken a wrong turn.", us: "I got totally turned around." };

export default function NotFound() {
  return (
    <div className="site-root min-h-dvh">
      <header className="shell-wide flex h-[72px] items-center">
        <Logo />
      </header>
      <main id="main" className="shell-wide grid grid-cols-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:py-20">
        <div>
          <p className="display text-[clamp(96px,16vw,220px)] leading-[0.8] text-night/10" aria-hidden="true">
            404
          </p>
          <h1 className="display-tight mt-4 text-[clamp(36px,5vw,64px)]">This page doesn&apos;t exist</h1>
          <p className="mt-4 max-w-[46ch] text-[18px] leading-relaxed text-night/75">The link might be old, or the address has a typo. Here&apos;s how to say you&apos;re lost, at least:</p>
          <ul className="mt-6 flex flex-col gap-2">
            {ACCENT_ORDER.map((id) => (
              <li key={id} data-accent={id} className="flex items-center gap-3 rounded-[20px] bg-accent-tint px-4 py-3">
                <span className="w-24 shrink-0 text-sm font-semibold text-mute">{ACCENTS[id].name}</span>
                <span className={`${ACCENTS[id].voice} text-[22px] leading-tight`}>{LOST[id]}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/" size="lg">
              Go to the homepage
            </ButtonLink>
            <Link href="/home" className="inline-flex min-h-14 items-center px-4 text-[17px] font-semibold underline decoration-2 underline-offset-4">
              Open the app
            </Link>
          </div>
        </div>
        <div className="flex justify-center">
          <Mascot mood="wow" size={280} bob label="CurryAF mascot looking surprised" />
        </div>
      </main>
    </div>
  );
}
