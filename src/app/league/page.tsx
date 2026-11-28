import type { Metadata } from "next";
import LeagueView from "./LeagueView";

export const metadata: Metadata = {
  title: "District League",
  description: "All 20 districts of J&K compete every season. Every quiz you take adds aura to your district's score.",
};

export default function Page() {
  return <LeagueView />;
}
