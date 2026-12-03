/**
 * One connection pool per server instance, shared by every request.
 * Locally DATABASE_URL points at the private Postgres in .local/; on Vercel the Supabase
 * integration provides POSTGRES_URL (the pooled connection).
 */
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseUrl, poolConfig } from "./connection";
import * as schema from "./schema";

function createPool() {
  const url = databaseUrl();
  if (!url) console.error("DATABASE_URL (or POSTGRES_URL) is not set; database calls will fail.");
  const pool = new Pool({ ...poolConfig(url), max: process.env.VERCEL ? 5 : 10, idleTimeoutMillis: 10_000 });
  pool.on("error", (e) => console.error("Postgres pool error", e));
  attachDatabasePool(pool);
  return pool;
}

// Reused across hot reloads in development, so edits don't leak connections.
const holder = globalThis as unknown as { curryafPool?: Pool };
export const pool = holder.curryafPool ?? createPool();
if (process.env.NODE_ENV !== "production") holder.curryafPool = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type DB = typeof db;
/** A transaction handle, for helpers that run inside one. */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
