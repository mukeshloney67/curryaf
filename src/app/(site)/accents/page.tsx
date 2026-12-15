import type { Metadata } from "next";
import { AccentCards } from "@/features/landing/AccentCards";
import { Compare } from "@/features/landing/Compare";
import { AccentQuiz, SoundTable } from "@/features/site/AccentExtras";
import { Block, PageIntro, PublicShell } from "@/features/site/PublicPage";

export const metadata: Metadata = { title: "The three accents · CurryAF" };

export default function AccentsPage() {
  return (
    <PublicShell>
      <PageIntro
        title={
          <>
            <span className="voice-au text-au-deep">Aussie</span>, <span className="voice-uk text-uk">British</span>{" "}
            <span className="whitespace-nowrap">
              or <span className="voice-us text-us">American</span>?
            </span>
          </>
        }
        sub="All three are English, and all three are correct. They differ in sound, rhythm, words and attitude. Here's how, so you can choose the one you want to sound like, or learn all three."
      />

      <section aria-label="The accents" className="shell-wide pb-16 sm:pb-24">
        <AccentCards />
      </section>

      <Block id="sounds" tone="white" title="Hear the difference" sub="The same word in each accent. The capitals show which part gets the stress. Accents also vary a lot within each country; these are widely understood versions.">
        <SoundTable />
      </Block>

      <Block id="words" title="Same idea, different word" sub="Pick an idea to see what people usually call it.">
        <Compare />
      </Block>

      <Block id="choose" tone="white" title="Not sure which to pick?" sub="Three quick questions and we'll suggest a starting point. There's no wrong answer.">
        <AccentQuiz />
      </Block>
    </PublicShell>
  );
}
