import type { Metadata } from "next";
import { HowSteps } from "@/features/landing/HowSteps";
import { LessonKinds, PathStages, FeedbackExample } from "@/features/site/HowExtras";
import { Block, PageIntro, PublicShell } from "@/features/site/PublicPage";
import { ButtonLink } from "@/design/ui";

export const metadata: Metadata = { title: "How it works · CurryAF" };

export default function HowItWorksPage() {
  return (
    <PublicShell>
      <PageIntro
        title={<>How CurryAF works</>}
        sub="Pick the English you want to sound like, practise for about ten minutes a day, and hear yourself get better. Here's what that looks like, step by step."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/join" size="lg">
            Start learning free
          </ButtonLink>
          <ButtonLink href="/demo" size="lg" variant="light" icon="play">
            Try a 2-minute lesson
          </ButtonLink>
        </div>
      </PageIntro>

      <section aria-label="Three steps" className="shell-wide pb-16">
        <HowSteps />
      </section>

      <Block id="kinds" tone="white" title="Eight ways to practise" sub="Every unit mixes these lesson types, so you learn a word, hear it in a real clip, say it yourself and then use it in a conversation.">
        <LessonKinds />
      </Block>

      <Block id="path" title="One path per accent, beginner to fluent" sub="Each accent has five stages that line up with common CEFR levels. Tell us your level when you start and your path begins at the right stage.">
        <PathStages />
      </Block>

      <Block id="feedback" tone="night" title="Feedback you can actually use" sub="After you speak, you see which words landed and get one clear thing to try next. No scary percentages without an explanation.">
        <FeedbackExample />
      </Block>

      <section className="shell-wide flex flex-col items-start gap-6 py-20 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="display max-w-[16ch] text-[clamp(32px,4.6vw,60px)]">Ready for your first ten minutes?</h2>
        <ButtonLink href="/join" size="xl" iconRight="arrowRight">
          Start learning free
        </ButtonLink>
      </section>
    </PublicShell>
  );
}
