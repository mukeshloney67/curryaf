/**
 * Payments for the local edition, standing in for src/server/services/billing.ts. Razorpay needs
 * a server holding secret keys, so checkout stays closed here; the payments list still works.
 */
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { orders } from "@/server/db/schema";
import { fail, type Viewer } from "@/server/http";
import type { Product } from "@/server/plans";

export const razorpayReady = () => false;

export const orderInput = z.object({ product: z.enum(["plus_month", "plus_year"]) });
export const verifyInput = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });

const LABEL: Record<Product, string> = { plus_month: "CurryAF Plus · 1 month", plus_year: "CurryAF Plus · 1 year" };
const FROM_DB: Record<string, Product> = { pro_month: "plus_month", pro_year: "plus_year" };

const off = (): never => fail(503, "Payments need the hosted app. This preview runs entirely in your browser.", "payments_off");

export async function createOrder(_s: Viewer, _i: z.infer<typeof orderInput>): Promise<{ orderId: string; amount: number; currency: string; keyId: string; name: string; description: string; prefill: Record<string, string | undefined> }> {
  return off();
}
export async function verifyPayment(_s: Viewer, _i: z.infer<typeof verifyInput>): Promise<{ plan: unknown }> {
  return off();
}
export async function webhook(_raw: string, _sig: string | null): Promise<{ ok: boolean }> {
  return off();
}

export async function payments(s: Viewer) {
  const rows = await db.select().from(orders).where(and(eq(orders.userId, s.user.id), eq(orders.status, "paid"))).orderBy(desc(orders.paidAt));
  return rows.map((o) => ({ id: o.id, product: FROM_DB[o.product] ?? o.product, label: LABEL[FROM_DB[o.product]] ?? "Earlier plan", amount: o.amount / 100, method: o.method, paidAt: o.paidAt?.toISOString() ?? null }));
}
