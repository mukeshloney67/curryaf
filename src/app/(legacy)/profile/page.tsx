import type { Metadata } from "next";
import ProfileView from "./ProfileView";

export const metadata: Metadata = {
  title: "Profile & settings",
  description: "Edit your CurryAF profile, district and exam goal, switch on calm mode or lite mode, and manage your plan and account.",
};

export default function Page() {
  return <ProfileView />;
}
