import type { Metadata } from "next";
import ReviewView from "./ReviewView";

export const metadata: Metadata = { title: "Review queue" };

export default function Page() {
  return <ReviewView />;
}
