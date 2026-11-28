import type { Metadata } from "next";
import NotesView from "./NotesView";

export const metadata: Metadata = {
  title: "Passes of J&K · J&K GK notes",
  description: "Zoji La, Banihal, Pir Ki Gali, Sinthan Top and Khardung La: which places each pass connects, exam traps and a quick check.",
};

export default function Page() {
  return <NotesView />;
}
