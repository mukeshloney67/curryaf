/**
 * Shared setup for the tests: a freshly built database, learners made the way sign-up and
 * onboarding make them, and a check for the errors the API turns into HTTP replies.
 */
import { TEST_DATABASE_URL } from "./env";
import assert from "node:assert/strict";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { seed } from "../scripts/seed";
import { db, pool } from "../src/server/db";
import * as t from "../src/server/db/schema";
import { HttpError, type Learner, type Viewer } from "../src/server/http";
import { onboard } from "../src/server/learn/account";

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

type LearnerOpts = { name?: string; accent?: "au" | "uk" | "us"; level?: "beginner" | "elementary" | "intermediate" | "upper" | "advanced" | "unsure" };

/** An onboarded learner, made the way sign-up and onboarding make one. */
export async function learner(opts: LearnerOpts = {}): Promise<Learner> {
  made += 1;
  const id = `test-${process.pid}-${made}`;
  const [u] = await db.insert(t.user).values({ id, name: opts.name ?? `Learner ${made}`, email: `${id}@example.com`, emailVerified: true }).returning();
  const viewer = { user: u, session: {}, learner: null, isAdmin: false } as unknown as Viewer;
  await onboard(viewer, { accent: opts.accent ?? "uk", exploreAll: false, goal: "confidence", level: opts.level ?? "beginner", minutes: 10 });
  return reload(viewer);
}

/** The same learner as the API would see them now (fresh user and learner rows). */
export async function reload(v: Viewer): Promise<Learner> {
  const [u] = await db.select().from(t.user).where(eq(t.user.id, v.user.id));
  const [l] = await db.select().from(t.learners).where(eq(t.learners.userId, v.user.id));
  return { user: u, session: {}, learner: l ?? null, isAdmin: false } as unknown as Learner;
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
