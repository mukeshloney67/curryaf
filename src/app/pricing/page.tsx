import type { Metadata } from "next";
import PricingView from "./PricingView";

export const metadata: Metadata = {
  title: "Pricing",
  description: "CurryAF plans for JKSSB aspirants: a free plan, Pro for serious prep, and one-time exam packs. Pay with UPI, cards or net banking.",
};

export default function Page() {
  return <PricingView />;
}
