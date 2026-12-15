import type { Metadata } from "next";
import { LoginView } from "./LoginView";

export const metadata: Metadata = { title: "Log in · CurryAF" };

export default function LoginPage() {
  return (
    <main id="main">
      <LoginView />
    </main>
  );
}
