import type { Metadata } from "next";
import { Notifications } from "@/features/account/Notifications";

export const metadata: Metadata = { title: "Notifications · CurryAF" };

export default function Page() {
  return <Notifications />;
}
