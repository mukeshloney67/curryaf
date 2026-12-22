/**
 * The database for the local edition: real Postgres (PGlite, compiled to WebAssembly) running in
 * the browser, saved in IndexedDB. The app's server code runs against it unchanged, so the local
 * edition follows exactly the same rules as the hosted app.
 *
 * Stands in for src/server/db/index.ts (see scripts/build-local.mjs).
 */
import { PGlite, type PGliteOptions } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "@/server/db/schema";

type Drizzle = PgliteDatabase<typeof schema>;

let client: PGlite | null = null;
let current: Drizzle | null = null;

/** The same `db` the server code imports; usable once openDatabase() has finished. */
export const db = new Proxy({} as Drizzle, {
  get(_t, key) {
    if (!current) throw new Error("The local database isn't open yet.");
    return Reflect.get(current, key, current);
  },
});
export type DB = Drizzle;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };

/** The server code calls pool.end() only from command-line scripts. */
export const pool = { end: async () => undefined };

export type OpenOptions = {
  /** "idb://name" to keep data in IndexedDB, or undefined for memory only. */
  dataDir?: string;
  /** Migration SQL files, in order, with drizzle's statement breakpoints. */
  migrations: { name: string; sql: string }[];
  /** Loads the starting content into an empty database. */
  seed: () => Promise<unknown>;
  /** Optional pre-fetched engine files, so the browser doesn't need them served with exact MIME types. */
  engine?: Pick<PGliteOptions, "pgliteWasmModule" | "initdbWasmModule" | "fsBundle">;
  onStep?: (step: string) => void;
};

/** Opens (or creates) the database, applies new migrations and seeds it the first time. */
export async function openDatabase(o: OpenOptions) {
  const step = o.onStep ?? (() => undefined);
  step("Starting the database");
  let persisted = !!o.dataDir;
  try {
    client = await PGlite.create({ dataDir: o.dataDir, relaxedDurability: true, ...o.engine });
  } catch (e) {
    if (!o.dataDir) throw e;
    // Storage refused (private browsing, a locked-down frame): carry on in memory.
    console.warn("IndexedDB unavailable, using memory only", e);
    persisted = false;
    client = await PGlite.create({ ...o.engine });
  }
  current = drizzle(client, { schema, casing: "snake_case" });

  await client.exec(`create table if not exists _local_migrations (name text primary key, at timestamptz not null default now())`);
  const done = new Set((await client.query<{ name: string }>(`select name from _local_migrations`)).rows.map((r) => r.name));
  const fresh = done.size === 0;
  for (const m of o.migrations) {
    if (done.has(m.name)) continue;
    step(`Creating tables (${m.name})`);
    await client.transaction(async (tx) => {
      for (const part of m.sql.split("--> statement-breakpoint")) if (part.trim()) await tx.exec(part);
      await tx.query(`insert into _local_migrations (name) values ($1)`, [m.name]);
    });
  }
  if (fresh) {
    step("Loading lessons and the word library");
    await o.seed();
  }
  return { persisted, fresh };
}

/** Wipes everything saved in this browser (used by "Start over"); reload the page afterwards. */
export async function resetDatabase() {
  if (!client) return;
  await client.exec(`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`);
  await client.syncToFs().catch(() => undefined);
}
