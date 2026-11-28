import type { Metadata } from "next";
import PlayView from "./PlayView";

export const metadata: Metadata = {
  title: "Weak spot mock",
  description: "Your custom JKSSB mock: fresh questions on the topic you picked, on a timer that fits the length.",
  robots: { index: false },
};

export default function Page() {
  return <PlayView />;
}
