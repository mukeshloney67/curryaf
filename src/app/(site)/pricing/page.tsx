import type { Metadata } from "next";
import { FaqList } from "@/features/landing/Faq";
import { Block, PageIntro, PublicShell } from "@/features/site/PublicPage";
import { CompareTable, Plans } from "@/features/site/Plans";

export const metadata: Metadata = { title: "Pricing · CurryAF" };

const PRICING_FAQ = [
  { group: "Account" as const, q: "Is the free plan really free?", a: "Yes. No card needed, no time limit. You get a daily set of lessons in any accent, plus speaking feedback, flashcards and leagues." },
  { group: "Account" as const, q: "What happens after the 7-day trial?", a: "You'll get a reminder two days before it ends. If you do nothing, you move to Plus; cancel before then and you stay on Free with all your progress." },
  { group: "Account" as const, q: "Is Plus one price for all three accents?", a: "Yes. One plan covers Australian, British and American English." },
  { group: "Account" as const, q: "Are these the final prices?", a: "Not yet. The prices on this page are examples for the design. Final pricing and payment options will be confirmed before launch." },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <PageIntro title="Start free. Go Plus when you're hooked." sub="Learn every accent on the free plan. Plus removes the daily limits and unlocks every scenario, revision and offline lessons." />
      <section aria-label="Plans" className="shell-wide pb-16">
        <Plans />
        <p className="mt-5 text-sm text-mute">Pricing concept for review. Prices shown are examples, not final, and no payment is taken in this preview.</p>
      </section>
      <Block id="compare-plans" tone="white" title="Free and Plus, side by side">
        <CompareTable />
      </Block>
      <Block id="pricing-faq" title="Plan questions">
        <div className="max-w-[860px]">
          <FaqList items={PRICING_FAQ} />
        </div>
      </Block>
    </PublicShell>
  );
}
