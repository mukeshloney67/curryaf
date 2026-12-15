import type { Metadata } from "next";
import { HomeView } from "@/features/app/home/HomeView";

export const metadata: Metadata = { title: "Home · CurryAF" };

export default function HomePage() {
  return <HomeView />;
}
