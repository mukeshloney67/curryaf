import type { Metadata } from "next";
import QuizView from "./QuizView";

export const metadata: Metadata = { title: "Daily drop" };

export default function Page() {
  return <QuizView />;
}
