/**
 * Where the database is and how to reach it, with no side effects, so the app's pool and the
 * migration tool (drizzle.config.ts) connect the same way.
 */
import type { PoolConfig } from "pg";

/** Locally DATABASE_URL (the private Postgres in .local/); on Vercel, Supabase's pooled POSTGRES_URL. */
export function databaseUrl() {
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

/**
 * Hosted databases need TLS. Supabase's certificate is signed by Supabase's own CA, which isn't
 * in Node's store: pass it in DATABASE_CA_CERT to verify the server fully. Without it the
 * connection is still encrypted, but the server isn't verified.
 */
export function poolConfig(url: string | undefined): PoolConfig {
  if (!url) return {};
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
  if (local) return { connectionString: url };
  // `sslmode` in the URL would override the settings below (`require` means full verification
  // against Node's store in this pg version, which Supabase's certificate fails).
  const clean = url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
  const ca = process.env.DATABASE_CA_CERT;
  return { connectionString: clean, ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false } };
}
