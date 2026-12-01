import type { Metadata } from "next";
import ImportView from "./ImportView";

export const metadata: Metadata = { title: "PDF import" };

export default function Page() {
  return <ImportView />;
}
