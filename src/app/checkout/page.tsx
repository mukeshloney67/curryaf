import type { Metadata } from "next";
import CheckoutView from "./CheckoutView";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Pick Pro or an exam pack and pay with UPI, card or net banking.",
  robots: { index: false },
};

export default function Page() {
  return <CheckoutView />;
}
