"use client";

/**
 * Buying Plus with Razorpay: the server makes the order at its own price, Razorpay's checkout
 * takes the payment, and the server checks the signature before opening Plus. A webhook does the
 * same on the server, so closing the tab mid-payment can't lose a paid plan.
 */
import { useCallback, useState } from "react";
import { api, ApiError, errorText, refresh, refreshAll } from "./api";
import type { Order } from "./types";

export type PlusProduct = "plus_month" | "plus_year";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (r: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
};
type RazorpayCtor = new (o: RazorpayOptions) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void };

let loading: Promise<RazorpayCtor> | null = null;

function loadRazorpay(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("no Razorpay")));
    s.onerror = () => {
      loading = null;
      reject(new ApiError(0, "Couldn't open the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return loading;
}

export type CheckoutState = "idle" | "opening" | "paying" | "checking" | "done" | "error";

/** Opens Razorpay for a Plus product. Resolves once Plus is active, or when the window is closed. */
export function usePlusCheckout(onDone?: () => void) {
  const [state, setState] = useState<CheckoutState>("idle");
  const [error, setError] = useState<string | null>(null);

  const buy = useCallback(
    async (product: PlusProduct) => {
      setError(null);
      setState("opening");
      try {
        const [Razorpay, order] = await Promise.all([loadRazorpay(), api<Order>("/api/checkout/order", { body: { product } })]);
        setState("paying");
        await new Promise<void>((resolve, reject) => {
          const rz = new Razorpay({
            key: order.keyId,
            order_id: order.orderId,
            amount: order.amount,
            currency: order.currency,
            name: order.name,
            description: order.description,
            prefill: order.prefill,
            theme: { color: "#17132B" },
            handler: async (r) => {
              setState("checking");
              try {
                await api("/api/checkout/verify", { body: r });
                resolve();
              } catch (e) {
                reject(e);
              }
            },
            modal: { ondismiss: () => reject(new DOMException("closed", "AbortError")) },
          });
          rz.on("payment.failed", (r) => reject(new ApiError(402, r.error?.description || "The payment didn't go through. You haven't been charged.")));
          rz.open();
        });
        refresh("/api/me");
        refresh("/api/me/payments");
        refreshAll("/api/");
        setState("done");
        onDone?.();
      } catch (e) {
        if ((e as Error).name === "AbortError") {
          setState("idle");
          return;
        }
        setError(errorText(e));
        setState("error");
      }
    },
    [onDone],
  );

  return { buy, state, error, busy: state === "opening" || state === "paying" || state === "checking" };
}
