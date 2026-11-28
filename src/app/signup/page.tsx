import type { Metadata } from "next";
import SignupView from "./SignupView";

export const metadata: Metadata = { title: "Sign up or log in" };

export default function Page() {
  return <SignupView />;
}
