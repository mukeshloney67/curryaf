import type { Metadata } from "next";
import AIView from "./AIView";

export const metadata: Metadata = { title: "AI & limits" };

export default function Page() {
  return <AIView />;
}
