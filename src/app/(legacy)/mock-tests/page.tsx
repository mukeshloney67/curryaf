import type { Metadata } from "next";
import MocksView from "./MocksView";

export const metadata: Metadata = {
  title: "Mock tests",
  description: "Full-length JKSSB mock tests with a real timer, negative marking and an all-J&K rank.",
};

export default function Page() {
  return <MocksView />;
}
