"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { Icon } from "@/design/icons";

export type FaqGroup = "Learning" | "Accents" | "Account" | "Privacy";
export const FAQS: { q: string; a: string; group: FaqGroup }[] = [
  { group: "Accents", q: "Which accent should I learn?", a: "Pick the one you'll use most: where you want to study, work, travel or the shows you watch. Not sure? Choose 'Explore all three' when you start, and switch any time. Your progress in each accent is saved separately." },
  { group: "Accents", q: "Are these three different languages?", a: "No. It's one language with three popular varieties. Most words and grammar are shared. The differences are in pronunciation, some vocabulary, slang and spelling, which is exactly what CurryAF focuses on." },
  { group: "Learning", q: "What level do I need to be?", a: "Anyone from beginner to advanced. You tell us your level when you start (or say you're not sure), and lessons adapt from there. Beginners start with everyday phrases; advanced learners go straight to fast speech, slang and banter." },
  { group: "Learning", q: "How does speaking feedback work?", a: "You record yourself saying a phrase and CurryAF highlights which words sounded natural and which need another go, with a tip for each. It's practice, not a test: try as many times as you like." },
  { group: "Learning", q: "Will this help with IELTS or TOEFL?", a: "CurryAF builds real-world speaking, listening and vocabulary, which supports any exam. It isn't an exam course, though, so pair it with official practice materials if you have a test coming up." },
  { group: "Learning", q: "How long does it take each day?", a: "You choose: 5, 10, 15 or 30 minutes. Ten minutes a day is the sweet spot for most people." },
  { group: "Account", q: "Is it free?", a: "Yes. Every lesson in all three accents is free, apart from a few Plus bonus lessons, along with speaking feedback, daily challenges and leagues. Free includes 3 conversations and 10 revision cards a day; CurryAF Plus removes those limits and unlocks every scenario." },
  { group: "Account", q: "Does it work offline?", a: "You need a connection to load lessons and save progress. If you drop offline mid-lesson, finish it and we'll save it when you're back." },
];

/** Extra answers shown only on the FAQ page. */
export const MORE_FAQS: typeof FAQS = [
  { group: "Accents", q: "Can I switch accents or learn more than one?", a: "Yes. Switch from the accent bar at the top of the app (or the Accents button on your phone). Each accent keeps its own path, so nothing is lost when you hop between them." },
  { group: "Accents", q: "Which British, American or Australian accent do you teach?", a: "Widely understood, modern versions of each: the kind you hear on national TV, in cities and from younger speakers. Lessons point out common regional differences, so you'll recognise them when you hear them." },
  { group: "Learning", q: "Do I need headphones or a microphone?", a: "Your phone or laptop mic is enough. Headphones help in noisy places, and every clip has a transcript if you can't play sound." },
  { group: "Learning", q: "What happens if I miss a day?", a: "Your streak starts again from one, but your Aura, badges and lessons stay exactly where they were. Lessons pick up where you left off." },
  { group: "Account", q: "Can I use CurryAF on my phone and laptop?", a: "Yes. It's designed for phones first and works in any modern browser. Your progress follows your account." },
  { group: "Privacy", q: "What happens to my voice recordings?", a: "Your browser turns what you say into text so we can score it (some browsers use their maker's servers for this). We keep the text and your score, never the audio. Deleting your account deletes them too." },
  { group: "Privacy", q: "Do other people see my progress?", a: "Only your first name and weekly Aura appear in a league, and you can hide yourself from leagues in Settings." },
];

export function FaqList({ items = FAQS, firstOpen = true }: { items?: typeof FAQS; firstOpen?: boolean }) {
  const [open, setOpen] = useState<number | null>(firstOpen ? 0 : null);
  const id = useId();
  return (
    <ul className="flex flex-col gap-2">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <li key={f.q} className={`rounded-[24px] transition-colors ${on ? "bg-white shadow-lift" : "bg-white/60 hover:bg-white"}`}>
            <h3>
              <button
                type="button"
                id={`${id}-q${i}`}
                aria-expanded={on}
                aria-controls={`${id}-a${i}`}
                onClick={() => setOpen(on ? null : i)}
                className="flex min-h-16 w-full items-center justify-between gap-4 px-5 text-left text-[17px] font-semibold sm:px-6"
              >
                {f.q}
                <motion.span animate={{ rotate: on ? 45 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 24 }} className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-night text-white" : "bg-mist"}`}>
                  <Icon name="plus" size={18} />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={`${id}-a${i}`} role="region" aria-labelledby={`${id}-q${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="overflow-hidden">
                  <p className="max-w-[64ch] px-5 pb-5 text-[16px] leading-relaxed text-night/75 sm:px-6">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
