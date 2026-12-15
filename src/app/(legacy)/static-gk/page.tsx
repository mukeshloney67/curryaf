import type { Metadata } from "next";
import StaticGKView from "./StaticGKView";

export const metadata: Metadata = {
  title: "Static GK topics",
  description: "Static general knowledge for JKSSB: history, polity, geography, economy, science and more. Ten topics with notes and practice sets.",
};

export default function Page() {
  return <StaticGKView />;
}
