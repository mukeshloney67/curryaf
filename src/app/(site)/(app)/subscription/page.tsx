import type { Metadata } from "next";
import { Subscription } from "@/features/account/Subscription";

export const metadata: Metadata = { title: "Subscription · CurryAF" };

export default function Page() {
  return <Subscription />;
}
