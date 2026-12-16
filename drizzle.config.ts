import { defineConfig } from "drizzle-kit";
import { poolConfig } from "./src/server/db/connection";

// DATABASE_URL first, as in the app, so local migrations always hit the local database. In
// production (DATABASE_URL unset) Supabase's direct connection: its transaction pooler can't run them.
const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;

/** The app's TLS rules (see connection.ts). drizzle-kit only takes TLS settings with separate fields. */
function credentials(url: string | undefined) {
  const { connectionString, ssl } = poolConfig(url);
  if (!connectionString || !ssl) return { url: connectionString! };
  const u = new URL(connectionString);
  return {
    host: u.hostname.replace(/^\[|\]$/g, ""),
    port: Number(u.port) || 5432,
    // drizzle-kit takes a missing user or password, but not an empty one.
    user: decodeURIComponent(u.username) || undefined,
    password: decodeURIComponent(u.password) || undefined,
    database: decodeURIComponent(u.pathname.slice(1)) || "postgres",
    ssl,
  };
}

export default defineConfig({
  schema: ["./src/server/db/schema.ts", "./src/server/db/legacy.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  casing: "snake_case",
  dbCredentials: credentials(url),
  strict: true,
  verbose: true,
});
