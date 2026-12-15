import type { Metadata } from "next";
import { Me } from "@/features/account/Me";

export const metadata: Metadata = { title: "Profile · CurryAF" };

export default function Page() {
  return <Me />;
}
