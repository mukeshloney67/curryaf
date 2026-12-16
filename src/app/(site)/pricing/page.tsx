import type { Metadata } from "next";
import { FaqList } from "@/features/landing/Faq";
import { Block, PageIntro, PublicShell } from "@/features/site/PublicPage";
import { CompareTable, Plans } from "@/features/site/Plans";

export const metadata: Metadata = { title: "Pricing · CurryAF" };

const PRICING_FAQ = [
  { group: "Account" as const, q: "Is the free plan really free?", a: "Yes. No card needed and no time limit. You get the lessons in all three accents, speaking feedback, daily challenges and leagues, with 3 conversations and 10 revision cards a day." },
  { group: "Account" as const, q: "Does Plus renew automatically?", a: "No. You pay once for 30 days or a year, by UPI, card or netbanking through Razorpay. When it ends you're back on Free with all your progress. Buy again before it ends and the new time is added on." },
  { group: "Account" as const, q: "Is Plus one price for all three accents?", a: "Yes. One plan covers Australian, British and American English." },
  { group: "Account" as const, q: "Can I get a refund?", a: "If something went wrong with a payment, write to us from the contact page and we'll look into it." },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <PageIntro title="Start free. Go Plus when you're hooked." sub="Learn every accent on the free plan. Plus removes the daily limits on conversations and revision, and unlocks every scenario and the bonus lessons." />
      <section aria-label="Plans" className="shell-wide pb-16">
        <Plans />
        <p className="mt-5 text-sm text-mute">Prices in Indian rupees. Payments are handled by Razorpay; we never see your card details.</p>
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
