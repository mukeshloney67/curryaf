import type { Metadata } from "next";
import { ProgressView } from "@/features/progress/ProgressView";

export const metadata: Metadata = { title: "Progress · CurryAF" };

export default function Page() {
  return <ProgressView />;
}
