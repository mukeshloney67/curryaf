import type { Metadata } from "next";
import { PrototypeHub } from "@/features/states/PrototypeHub";

export const metadata: Metadata = { title: "Screen map · CurryAF prototype", robots: { index: false } };

export default function PrototypePage() {
  return <PrototypeHub />;
}
