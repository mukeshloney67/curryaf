import type { Metadata } from "next";
import ContentView from "./ContentView";

export const metadata: Metadata = { title: "Current affairs & dates" };

export default function Page() {
  return <ContentView />;
}
