/** The admin activity log: who changed what, shown on the overview. */
import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { adminLog, user } from "../db/schema";

export type LogColor = "good" | "warn" | "bad" | "aura" | "mute";

export async function logAdmin(actorId: string | null, text: string, color: LogColor = "aura") {
  await db.insert(adminLog).values({ actorId, text, color }).catch(() => undefined);
}

export async function recentLog(limit = 12) {
  const rows = await db.select({ id: adminLog.id, text: adminLog.text, color: adminLog.color, at: adminLog.createdAt, who: user.name })
    .from(adminLog).leftJoin(user, eq(user.id, adminLog.actorId)).orderBy(desc(adminLog.createdAt)).limit(limit);
  return rows.map((r) => ({ ...r, at: r.at.toISOString(), who: r.who ?? "System" }));
}
