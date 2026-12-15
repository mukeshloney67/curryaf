import type { Metadata } from "next";
import JKGKView from "./JKGKView";

export const metadata: Metadata = {
  title: "J&K GK topics",
  description: "Jammu & Kashmir general knowledge for JKSSB: nine topics with short notes, practice sets and PYQs.",
};

export default function Page() {
  return <JKGKView />;
}
