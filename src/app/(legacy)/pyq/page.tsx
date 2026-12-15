import type { Metadata } from "next";
import PYQView from "./PYQView";

export const metadata: Metadata = {
  title: "PYQ library",
  description: "Previous JKSSB papers sorted by exam, year and topic. Solve them timed like the real thing, or browse with answers and explanations.",
};

export default function Page() {
  return <PYQView />;
}
