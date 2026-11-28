import type { Metadata } from "next";
import AboutView from "./AboutView";

export const metadata: Metadata = {
  title: "About & contact",
  description: "CurryAF is a JKSSB practice platform made in Jammu & Kashmir. How we make questions, and how to reach us.",
};

export default function Page() {
  return <AboutView />;
}
