import type { Metadata } from "next";
import { ACCENT_ORDER } from "@/design/accents";
import { Mascot } from "@/design/brand";
import { Block, PageIntro, PublicShell } from "@/features/site/PublicPage";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "About · CurryAF" };

const BELIEFS: { title: string; body: string }[] = [
  { title: "Every accent is correct", body: "British, American and Australian English are all real, respected English. We teach the differences without ranking them." },
  { title: "Speaking beats memorising", body: "Lists are fine, but confidence comes from saying things out loud. Every unit gets you talking." },
  { title: "Mistakes are the lesson", body: "Feedback tells you what to try next, never that you failed. Have another go as often as you like." },
  { title: "Little and often", body: "Ten good minutes a day does more than an hour once a week. The app is built around that habit." },
];

const FOR = ["Heading abroad to study", "Getting ready for interviews", "Watching shows without subtitles", "Moving for work", "Making friends online", "Just loving the language"];

export default function AboutPage() {
  return (
    <PublicShell>
      <PageIntro
        title="English has more than one right answer"
        sub="Most courses teach one textbook English and treat everything else as a variation. Real life doesn't work like that. People in London, New York and Sydney sound different, use different words and joke differently. CurryAF teaches all three, so you can sound like you belong wherever you're going."
        side={
          <>
            <div className="hidden items-end justify-center gap-3 sm:flex" aria-hidden="true">
              {ACCENT_ORDER.map((id, i) => (
                <Mascot key={id} accent={id} mood={i === 1 ? "grin" : "smile"} size={i === 1 ? 180 : 140} bob />
              ))}
            </div>
            <div className="flex items-end justify-center gap-1 sm:hidden" aria-hidden="true">
              {ACCENT_ORDER.map((id, i) => (
                <Mascot key={id} accent={id} mood={i === 1 ? "grin" : "smile"} size={i === 1 ? 120 : 96} bob />
              ))}
            </div>
          </>
        }
      />

      <Block id="beliefs" tone="white" title="What we believe">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {BELIEFS.map((b) => (
            <li key={b.title} className="rounded-[28px] bg-paper p-6 sm:p-8">
              <h3 className="display-tight text-[clamp(24px,2.6vw,32px)]">{b.title}</h3>
              <p className="mt-3 max-w-[48ch] text-[16px] leading-relaxed text-night/75">{b.body}</p>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="for" title="Who it's for" sub="Anyone who wants to feel at home speaking English, wherever that is.">
        <ul className="flex flex-wrap gap-3">
          {FOR.map((f) => (
            <li key={f} className="rounded-full bg-white px-5 py-3 text-[16px] font-semibold ring-1 ring-night/10">
              {f}
            </li>
          ))}
        </ul>
      </Block>

      <section id="contact" aria-labelledby="contact-h" className="scroll-mt-24 bg-accent-tint py-16 sm:py-24">
        <div className="shell-wide grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 id="contact-h" className="display text-[clamp(32px,4.6vw,64px)]">
              Say hello
            </h2>
            <p className="mt-4 max-w-[40ch] text-[17px] leading-relaxed text-night/75">Questions, ideas, a word we got wrong? Tell us. Feedback on this design is especially welcome.</p>
          </div>
          <ContactForm />
        </div>
      </section>
    </PublicShell>
  );
}
