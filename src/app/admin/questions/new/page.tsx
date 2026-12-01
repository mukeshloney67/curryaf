import type { Metadata } from "next";
import QuestionView from "./QuestionView";

export const metadata: Metadata = { title: "Add a question" };

export default function Page() {
  return <QuestionView />;
}
