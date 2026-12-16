import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "./LoginView";

export const metadata: Metadata = { title: "Log in · CurryAF" };

export default function LoginPage() {
  return (
    <main id="main">
      <Suspense>
        <LoginView />
      </Suspense>
    </main>
  );
}
