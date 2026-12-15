import { AccentCards } from "@/features/landing/AccentCards";
import { Compare } from "@/features/landing/Compare";
import { FaqList } from "@/features/landing/Faq";
import { FinalCta } from "@/features/landing/FinalCta";
import { Habit } from "@/features/landing/Habit";
import { Hero, LandingAccent } from "@/features/landing/Hero";
import { HowSteps } from "@/features/landing/HowSteps";
import { LandingLesson } from "@/features/landing/LandingLesson";
import { PracticeBento } from "@/features/landing/PracticeBento";
import { Footer } from "@/features/site/Footer";
import { PublicNav } from "@/features/site/PublicNav";
import { ButtonLink } from "@/design/ui";

function Head({ id, title, sub }: { id: string; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-10 max-w-[760px] sm:mb-14">
      <h2 id={id} className="display text-[clamp(38px,5.6vw,80px)]">
        {title}
      </h2>
      {sub && <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-night/75 sm:text-[19px]">{sub}</p>}
    </div>
  );
}

export default function LandingPage() {
  return (
    <LandingAccent>
      <PublicNav tone="clear" />
      <main id="main">
        <Hero />

        <section aria-labelledby="accents" className="shell-wide py-20 sm:py-28">
          <Head id="accents" title="Three Englishes. One app." sub="Same language, different vibe. Each accent has its own lessons, voices, slang and culture, so you learn the English people actually speak there." />
          <AccentCards />
        </section>

        <section aria-labelledby="compare" className="bg-white py-20 sm:py-28">
          <div className="shell-wide">
            <Head id="compare" title="Flat, apartment or unit?" sub="The same idea often gets a different word depending on where you are. Pick an idea and hear how each accent says it." />
            <Compare />
            <p className="mt-6 text-sm text-mute">Usage varies by region, age and situation. These are common choices, not rules.</p>
          </div>
        </section>

        <section aria-labelledby="how" className="shell-wide py-20 sm:py-28">
          <Head id="how" title="How it works" />
          <HowSteps />
        </section>

        <section aria-labelledby="practice" className="bg-accent-tint py-20 transition-colors duration-700 sm:py-28">
          <div className="shell-wide">
            <Head id="practice" title="Everything you need to actually talk." sub="Speaking, listening, pronunciation, vocabulary, slang and real conversations. Every tile below works: go on, poke them." />
            <PracticeBento />
          </div>
        </section>

        <section aria-labelledby="lesson" className="shell-wide py-20 sm:py-28">
          <LandingLesson />
        </section>

        <section aria-labelledby="habit" className="bg-white py-20 sm:py-28">
          <div className="shell-wide">
            <Head id="habit" title="Small daily wins add up." sub="A short daily set, a streak that forgives the odd missed day, Aura for every lesson and a friendly weekly league. Motivating, never naggy." />
            <Habit />
          </div>
        </section>

        <section aria-labelledby="faq" className="grid grid-cols-1 shell-wide gap-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 id="faq" className="display text-[clamp(38px,5.6vw,80px)]">
              Questions?
            </h2>
            <p className="mt-5 max-w-[36ch] text-[17px] leading-relaxed text-night/75">The short answers. There&apos;s more on the FAQ page.</p>
            <ButtonLink href="/faq" variant="light" className="mt-6" iconRight="arrowRight">
              All questions
            </ButtonLink>
          </div>
          <FaqList />
        </section>

        <FinalCta />
      </main>
      <Footer />
    </LandingAccent>
  );
}
