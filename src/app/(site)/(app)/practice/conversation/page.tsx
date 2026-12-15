import type { Metadata } from "next";
import { Suspense } from "react";
import { Conversation } from "@/features/practice/Conversation";

export const metadata: Metadata = { title: "Conversations · CurryAF" };

export default function ConversationPage() {
  return (
    <Suspense>
      <Conversation />
    </Suspense>
  );
}
