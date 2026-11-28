import type { Metadata } from "next";
import BuilderView from "./BuilderView";

export const metadata: Metadata = {
  title: "Weak spot mock",
  description: "Name the JKSSB topic you're weakest at, pick 5 to 60 questions, and get a fresh timed mock on exactly that.",
};

export default function Page() {
  return <BuilderView />;
}
