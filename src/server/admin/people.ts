/** Learners, payments and contact messages, for the admin panel. */
import { and, desc, eq, gt, ilike, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { contactMessages, learners, lessonProgress, memberships, orders, practiceLog, user } from "../db/schema";
import { fail, type Viewer } from "../http";
import { PHONE_EMAIL_DOMAIN } from "../auth";
import { logAdmin } from "./log";

const PAGE = 30;
const email = (e: string) => (e.endsWith(PHONE_EMAIL_DOMAIN) ? null : e);

/* ── Learners ─────────────────────────────────────────────────────── */

export const learnerQuery = z.object({
  q: z.string().trim().max(80).optional(),
  filter: z.enum(["all", "plus", "admins", "not_onboarded"]).default("all"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export async function listLearners(f: z.infer<typeof learnerQuery>) {
  const now = new Date();
  const plusIds = db.select({ id: memberships.userId }).from(memberships).where(and(eq(memberships.tier, "pro"), lte(memberships.startsAt, now), gt(memberships.endsAt, now)));
  const where = and(
    f.q ? or(ilike(user.name, `%${f.q}%`), ilike(user.email, `%${f.q}%`), ilike(learners.handle, `%${f.q}%`), ilike(user.phoneNumber, `%${f.q}%`)) : undefined,
    f.filter === "plus" ? sql`${user.id} in ${plusIds}` : f.filter === "admins" ? eq(user.role, "admin") : f.filter === "not_onboarded" ? isNull(learners.userId) : undefined,
  );
  const rows = await db.select({
    id: user.id, name: user.name, email: user.email, phone: user.phoneNumber, role: user.role, joined: user.createdAt,
    handle: learners.handle, accent: learners.accent, level: learners.level,
    lessons: sql<number>`(select count(*) from ${lessonProgress} where ${lessonProgress.userId} = ${user.id})::int`,
    lastActive: sql<string | null>`(select max(${practiceLog.day})::text from ${practiceLog} where ${practiceLog.userId} = ${user.id})`,
    plus: sql<boolean>`${user.id} in ${plusIds}`,
  }).from(user).leftJoin(learners, eq(learners.userId, user.id)).where(where)
    .orderBy(desc(user.createdAt)).limit(PAGE).offset((f.page - 1) * PAGE);
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(user).leftJoin(learners, eq(learners.userId, user.id)).where(where);
  return {
    learners: rows.map((r) => ({ ...r, email: email(r.email), joined: r.joined.toISOString() })),
    total, page: f.page, pages: Math.max(1, Math.ceil(total / PAGE)),
  };
}

export const roleInput = z.object({ role: z.enum(["student", "admin"]) });

export async function setRole(v: Viewer, id: string, role: "student" | "admin") {
  if (id === v.user.id && role !== "admin") fail(409, "You can't remove your own admin access. Ask another admin.", "self");
  const [u] = await db.update(user).set({ role, updatedAt: new Date() }).where(eq(user.id, id)).returning({ name: user.name, email: user.email });
  if (!u) fail(404, "There's no account with that id.", "not_found");
  await logAdmin(v.user.id, `${role === "admin" ? "Made" : "Removed"} ${u!.name || email(u!.email) || "a learner"} ${role === "admin" ? "an admin" : "as admin"}`, role === "admin" ? "warn" : "mute");
  return { id, role };
}

/* ── Payments ─────────────────────────────────────────────────────── */

export const orderQuery = z.object({
  status: z.enum(["all", "paid", "created", "failed"]).default("all"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export async function listOrders(f: z.infer<typeof orderQuery>) {
  const where = f.status === "all" ? undefined : eq(orders.status, f.status as "paid");
  const rows = await db.select({
    id: orders.id, product: orders.product, amount: orders.amount, status: orders.status, method: orders.method, paymentId: orders.paymentId,
    createdAt: orders.createdAt, paidAt: orders.paidAt, userId: orders.userId, name: user.name, email: user.email,
  }).from(orders).leftJoin(user, eq(user.id, orders.userId)).where(where).orderBy(desc(orders.createdAt)).limit(PAGE).offset((f.page - 1) * PAGE);
  const [sums] = await db.select({
    total: sql<number>`count(*)::int`,
    paid: sql<number>`count(*) filter (where ${orders.status} = 'paid')::int`,
    revenue: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.status} = 'paid'), 0)::int`,
    month: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.status} = 'paid' and ${orders.paidAt} > now() - interval '30 days'), 0)::int`,
  }).from(orders);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(orders).where(where);
  const LABEL: Record<string, string> = { pro_month: "Plus, 1 month", pro_year: "Plus, 1 year", pack: "Exam pack (old)" };
  return {
    orders: rows.map((r) => ({
      ...r, product: LABEL[r.product] ?? r.product, rupees: r.amount / 100, email: r.email ? email(r.email) : null,
      createdAt: r.createdAt.toISOString(), paidAt: r.paidAt?.toISOString() ?? null,
    })),
    totals: { orders: sums?.total ?? 0, paid: sums?.paid ?? 0, revenue: Math.round((sums?.revenue ?? 0) / 100), month: Math.round((sums?.month ?? 0) / 100) },
    page: f.page, pages: Math.max(1, Math.ceil(n / PAGE)),
  };
}

/* ── Messages ─────────────────────────────────────────────────────── */

export const messageQuery = z.object({ open: z.enum(["open", "handled", "all"]).default("open") });

export async function listMessages(f: z.infer<typeof messageQuery>) {
  const where = f.open === "open" ? isNull(contactMessages.handledAt) : f.open === "handled" ? isNotNull(contactMessages.handledAt) : undefined;
  const rows = await db.select().from(contactMessages).where(where).orderBy(desc(contactMessages.createdAt)).limit(100);
  return { messages: rows.map((m) => ({ ...m, createdAt: m.createdAt.toISOString(), handledAt: m.handledAt?.toISOString() ?? null })) };
}

export const handledInput = z.object({ handled: z.boolean() });

export async function setHandled(v: Viewer, id: string, handled: boolean) {
  const [m] = await db.update(contactMessages).set({ handledAt: handled ? new Date() : null }).where(eq(contactMessages.id, id)).returning({ id: contactMessages.id, name: contactMessages.name });
  if (!m) fail(404, "There's no message with that id.", "not_found");
  if (handled) await logAdmin(v.user.id, `Marked ${m!.name}'s message as handled`, "good");
  return { id, handled };
}
