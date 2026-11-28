import type { Metadata } from "next";
import CurrentAffairsView from "./CurrentAffairsView";

export const metadata: Metadata = {
  title: "Daily current affairs",
  description: "Today's current affairs for JKSSB, with the exam angle for every story and a 10-minute quiz.",
};

export default function Page() {
  return <CurrentAffairsView />;
}
