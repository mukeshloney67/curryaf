import type { Metadata } from "next";
import { Revision } from "@/features/practice/Revision";

export const metadata: Metadata = { title: "Revision · CurryAF" };

export default function RevisionPage() {
  return <Revision />;
}
