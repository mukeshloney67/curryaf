import type { Metadata } from "next";
import MonthView from "./MonthView";

export const metadata: Metadata = {
  title: "Current affairs of the month",
  description: "The whole month's current affairs and one-liners on one printable page. Save it as a PDF.",
  robots: { index: false },
};

export default function Page() {
  return <MonthView />;
}
