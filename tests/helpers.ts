/**
 * Shared setup for the tests: a freshly built database, students made the way sign-up makes
 * them, and a check for the errors the API turns into HTTP replies.
 */
import { TEST_DATABASE_URL } from "./env";
import assert from "node:assert/strict";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { seed } from "../scripts/seed";
import { db, pool } from "../src/server/db";
import * as t from "../src/server/db/schema";
import { HttpError, type Student, type Viewer } from "../src/server/http";
import { completeSignup } from "../src/server/services/profile";

export { db, pool, t };

async function ensureDatabase() {
  const admin = new URL(TEST_DATABASE_URL);
  const name = admin.pathname.slice(1);
  admin.pathname = "/postgres";
  const c = new Client({ connectionString: admin.toString() });
  await c.connect();
  try {
    const found = await c.query("select 1 from pg_database where datname = $1", [name]);
    if (!found.rowCount) await c.query(`create database "${name.replace(/"/g, '""')}"`);
  } finally {
    await c.end();
  }
}

/** Wipes the test database and rebuilds it from the migrations and the starting content. */
export async function freshDb() {
  await ensureDatabase();
  await db.execute(sql.raw("drop schema if exists drizzle cascade; drop schema if exists public cascade; create schema public;"));
  await migrate(db, { migrationsFolder: "drizzle" });
  await seed();
}

let made = 0;

/** A signed-up student, made the way the sign-up page makes one. */
export async function student(opts: { name?: string; district?: string; exam?: string } = {}): Promise<Student> {
  made += 1;
  const id = `test-${process.pid}-${made}`;
  const phone = `+9190${String(process.pid % 10000).padStart(4, "0")}${String(made).padStart(4, "0")}`;
  const [u] = await db.insert(t.user).values({
    id, name: "New student", email: `${phone.slice(1)}@phone.curryaf.invalid`, phoneNumber: phone, phoneNumberVerified: true,
  }).returning();
  const viewer = { user: u, session: {}, profile: null, isAdmin: false } as unknown as Viewer;
  await completeSignup(viewer, {
    name: opts.name ?? `Student ${made}`, avatar: "#FF6A2B", district: opts.district ?? "Doda", exam: opts.exam ?? "Patwari", goal: "serious",
  });
  return reload(viewer);
}

/** The same student as the API would see them now (fresh user and profile rows). */
export async function reload(v: Viewer): Promise<Student> {
  const [u] = await db.select().from(t.user).where(eq(t.user.id, v.user.id));
  const [p] = await db.select().from(t.profiles).where(eq(t.profiles.userId, v.user.id));
  return { user: u, session: {}, profile: p ?? null, isAdmin: false } as unknown as Student;
}

/** Runs `fn` and checks it fails the way the API would reply: this status, and this code if given. */
export async function rejects(fn: () => Promise<unknown>, status: number, code?: string) {
  await assert.rejects(fn, (e: unknown) => {
    assert.ok(e instanceof HttpError, `expected an HttpError, got ${e instanceof Error ? e.stack : String(e)}`);
    assert.equal(e.status, status, `status (message: ${e.message})`);
    if (code) assert.equal(e.code, code, `code (message: ${e.message})`);
    return true;
  });
}

/** Moves a sitting's clock into the past, as if the student started `minutes` ago. */
export async function backdate(attemptId: string, minutes: number) {
  await db.execute(sql`update attempts set started_at = started_at - make_interval(mins => ${minutes}),
    deadline_at = deadline_at - make_interval(mins => ${minutes}) where id = ${attemptId}`);
  await db.execute(sql`update attempt_answers set answered_at = answered_at - make_interval(mins => ${minutes}) where attempt_id = ${attemptId}`);
}

/** The right option letter for each question on a paper, from the bank. */
export async function answerKey(questionIds: string[]) {
  const rows = await db.select({ id: t.questions.id, correct: t.questions.correct }).from(t.questions);
  const byId = new Map(rows.map((r) => [r.id, r.correct]));
  return questionIds.map((id) => (["a", "b", "c", "d"] as const)[byId.get(id)!]);
}

export const wrong = (k: "a" | "b" | "c" | "d") => (({ a: "b", b: "c", c: "d", d: "a" }) as const)[k];
