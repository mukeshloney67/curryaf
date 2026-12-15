import type { Metadata } from "next";
import ExamView from "./ExamView";

export const metadata: Metadata = {
  title: "Mock exam",
  description: "A full-length JKSSB-pattern mock with a real timer, question palette, mark-for-review and section switching.",
};

export default function Page() {
  return <ExamView />;
}
