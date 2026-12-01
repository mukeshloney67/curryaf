import type { Metadata } from "next";
import BankView from "./BankView";

export const metadata: Metadata = { title: "Question bank" };

export default function Page() {
  return <BankView />;
}
