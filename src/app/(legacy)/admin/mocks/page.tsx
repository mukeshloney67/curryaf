import type { Metadata } from "next";
import MocksAdminView from "./MocksAdminView";

export const metadata: Metadata = { title: "Mock tests" };

export default function Page() {
  return <MocksAdminView />;
}
