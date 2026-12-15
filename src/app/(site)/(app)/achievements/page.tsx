import type { Metadata } from "next";
import { Achievements } from "@/features/progress/Achievements";

export const metadata: Metadata = { title: "Achievements · CurryAF" };

export default function Page() {
  return <Achievements />;
}
