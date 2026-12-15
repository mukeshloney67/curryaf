import type { Metadata } from "next";
import SavedView from "./SavedView";

export const metadata: Metadata = {
  title: "Saved questions",
  description: "Your saved JKSSB questions as flashcards: flip to see the answer and the why, filter by subject, then quiz yourself.",
};

export default function Page() {
  return <SavedView />;
}
