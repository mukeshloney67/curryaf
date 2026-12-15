"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/design/icons";
import { ButtonLink, Chip } from "@/design/ui";
import { FAQS, FaqList, MORE_FAQS, type FaqGroup } from "@/features/landing/Faq";

const ALL = [...FAQS, ...MORE_FAQS];
const GROUPS: ("All" | FaqGroup)[] = ["All", "Learning", "Accents", "Account", "Privacy"];

export function FaqView() {
  const [group, setGroup] = useState<"All" | FaqGroup>("All");
  const [q, setQ] = useState("");
  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ALL.filter((f) => (group === "All" || f.group === group) && (!t || f.q.toLowerCase().includes(t) || f.a.toLowerCase().includes(t)));
  }, [group, q]);

  return (
    <div className="shell-wide grid grid-cols-1 gap-10 pb-24 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
        <label className="relative block">
          <span className="sr-only">Search questions</span>
          <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search questions"
            className="min-h-13 w-full rounded-full bg-white pr-4 pl-12 text-base ring-2 ring-inset ring-night/10 outline-none focus:ring-night"
          />
        </label>
        <div role="group" aria-label="Filter by topic" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 lg:flex-col lg:items-start">
          {GROUPS.map((g) => (
            <Chip key={g} on={group === g} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className="sr-only" aria-live="polite">
          {items.length} questions shown
        </p>
        {items.length ? (
          <FaqList key={group + q} items={items} firstOpen={false} />
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-[28px] bg-white p-8">
            <p className="text-lg font-semibold">No questions match “{q}”.</p>
            <p className="text-mute">Try a shorter word, or ask us directly.</p>
          </div>
        )}
        <div className="mt-10 flex flex-col items-start gap-4 rounded-[28px] bg-night p-7 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-semibold">Still wondering about something?</p>
            <p className="text-white/70">Send us a message from the About page.</p>
          </div>
          <ButtonLink href="/about#contact" variant="light" className="ring-0">
            Contact us
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
