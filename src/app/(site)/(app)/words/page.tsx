import type { Metadata } from "next";
import { Words } from "@/features/account/Words";

export const metadata: Metadata = { title: "Saved words · CurryAF" };

export default function Page() {
  return <Words />;
}
