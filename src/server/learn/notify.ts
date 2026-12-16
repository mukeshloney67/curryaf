/** In-app notifications: badges, league moves, new content, reminders. */
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { notifications } from "../db/schema";

type Notice = { kind: string; title: string; body?: string; href?: string; icon?: string; tone?: string };

/** Sends a notice once per key (a second call with the same key does nothing). */
export async function notify(userId: string, key: string, n: Notice) {
  await db.insert(notifications).values({ userId, key, kind: n.kind, title: n.title, body: n.body ?? "", href: n.href ?? null, icon: n.icon ?? "bell", tone: n.tone ?? "aura" })
    .onConflictDoNothing();
}

export async function listNotifications(userId: string, limit = 50) {
  const rows = await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
  return rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, href: r.href, icon: r.icon, tone: r.tone, at: r.createdAt.toISOString(), read: !!r.readAt }));
}

export async function unreadCount(userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return r?.n ?? 0;
}

export async function markAllRead(userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return { unread: 0 };
}
