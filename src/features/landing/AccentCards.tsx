"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { ACCENT_ORDER, ACCENTS, type AccentId } from "@/design/accents";
import { ClipPlayer } from "@/design/audio";
import { Mascot } from "@/design/brand";
import { ParallaxBox, Scene } from "@/design/scenes";
import { ButtonLink } from "@/design/ui";
import { EXPRESSIONS } from "@/content/library";

const NAME_SIZE: Record<AccentId, string> = { au: "text-[clamp(40px,4.2vw,58px)]", uk: "text-[clamp(48px,5vw,70px)]", us: "text-[clamp(56px,6vw,84px)]" };

function Card({ id, open, onOpen, cta = "join" }: { id: AccentId; open: boolean; onOpen: () => void; cta?: "join" | "page" }) {
  const A = ACCENTS[id];
  const more = EXPRESSIONS.filter((e) => e.accent === id && e.formality !== "work").slice(1, 4);
  return (
    <motion.article
      id={id}
      data-accent={id}
      onMouseEnter={onOpen}
      onFocus={onOpen}
      layout
      transition={{ type: "spring", stiffness: 260, damping: 32 }}
      className={`group relative flex min-h-[600px] w-[86vw] max-w-[420px] shrink-0 snap-center flex-col overflow-hidden rounded-[36px] bg-accent text-on-accent sm:w-[400px] lg:w-auto lg:max-w-none lg:min-w-0 lg:shrink lg:snap-none ${open ? "lg:flex-[1.55]" : "lg:flex-1"}`}
      aria-labelledby={`card-${id}`}
    >
      <ParallaxBox className="relative m-3 mb-0 h-[230px] overflow-hidden rounded-[26px] ring-2 ring-night/10">
        <Scene id={id} label={`Illustration of ${A.place}`} />
        <AnimatePresence>
          {open && (
            <motion.div className="absolute right-3 bottom-[-6px]" initial={{ y: 80, rotate: 12 }} animate={{ y: 0, rotate: 0 }} exit={{ y: 80, rotate: 12 }} transition={{ type: "spring", stiffness: 380, damping: 18 }}>
              <Mascot accent={id} mood="grin" size={84} />
            </motion.div>
          )}
        </AnimatePresence>
      </ParallaxBox>
      <div className="flex flex-1 flex-col p-6 pt-5 sm:p-7 sm:pt-6">
        <p className="text-sm font-semibold opacity-80">{A.mood}</p>
        <h3 id={`card-${id}`} className={`voice mt-1 leading-[0.95] ${NAME_SIZE[id]}`}>
          {A.name}
          <span className="sr-only"> English</span>
        </h3>
        <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed opacity-90">{A.pitch}</p>

        <div className="mt-5 rounded-[22px] bg-white p-4 text-night">
          <p className="voice text-[22px] leading-tight" style={id === "us" ? { fontSize: 27 } : id === "au" ? { fontSize: 19 } : undefined}>
            “{A.sample.text}”
          </p>
          <p className="mt-1 text-sm text-mute">{A.sample.meaning}</p>
          <ClipPlayer text={A.sample.text} label={`“${A.sample.text}” in ${A.long}`} className="mt-3" bars={26} height={30} />
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 hidden flex-wrap gap-2 lg:flex" aria-label={`More ${A.name} expressions`}>
              {more.map((e) => (
                <li key={e.id} className="rounded-full bg-night/15 px-3 py-1.5 text-sm font-medium">
                  {e.text}
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        <div className="mt-auto pt-6">
          <ButtonLink href={cta === "join" ? `/join?accent=${id}` : A.href} variant="light" size="lg" iconRight="arrowRight" className="ring-0" block>
            Learn {A.name} English
          </ButtonLink>
        </div>
      </div>
    </motion.article>
  );
}

export function AccentCards({ cta = "join" }: { cta?: "join" | "page" }) {
  const [open, setOpen] = useState<AccentId>("uk");
  const track = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(1);
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const w = el.scrollWidth / 3;
    setVisible(Math.round(el.scrollLeft / w));
  };
  return (
    <div>
      <div ref={track} onScroll={onScroll} className="no-scrollbar -mx-[clamp(16px,4vw,48px)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(16px,4vw,48px)] pb-2 lg:mx-0 lg:overflow-visible lg:px-0">
        {ACCENT_ORDER.map((id) => (
          <Card key={id} id={id} open={open === id} onOpen={() => setOpen(id)} cta={cta} />
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-2 lg:hidden" aria-hidden="true">
        {ACCENT_ORDER.map((id, i) => (
          <span key={id} className={`h-2 rounded-full transition-all duration-300 ${visible === i ? "w-6 bg-night" : "w-2 bg-night/25"}`} />
        ))}
      </div>
    </div>
  );
}
