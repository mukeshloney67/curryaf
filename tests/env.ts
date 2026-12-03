/**
 * Test settings. Every test file imports this first, before anything that reads the environment.
 *
 * Tests run against their own database (by default `curryaf_test` on the local Postgres from
 * `npm run db:local`), which they wipe and rebuild. Point TEST_DATABASE_URL elsewhere to use
 * another one; its name must end in `_test`, so a real database can never be wiped by mistake.
 */
const url = process.env.TEST_DATABASE_URL ?? "postgres://curryaf@localhost:54329/curryaf_test";
const name = new URL(url).pathname.slice(1);
if (!name.endsWith("_test")) {
  throw new Error(`Refusing to run tests against "${name}": the test database's name must end in _test.`);
}

const env = process.env as Record<string, string | undefined>;
env.DATABASE_URL = url;
for (const key of ["POSTGRES_URL", "POSTGRES_URL_NON_POOLING", "AI_GATEWAY_API_KEY", "VERCEL", "VERCEL_ENV", "VERCEL_OIDC_TOKEN", "SMS_PROVIDER", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]) {
  delete env[key];
}
env.NODE_ENV = "test";
env.BETTER_AUTH_SECRET = "test-only-secret-not-used-anywhere-real-000";
env.BETTER_AUTH_URL = "http://localhost:3000";
// Fake Razorpay keys: tests replace `fetch`, so nothing ever reaches Razorpay.
env.RAZORPAY_KEY_ID = "rzp_test_curryaf";
env.RAZORPAY_KEY_SECRET = "test_key_secret";
env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";
env.PRICE_PRO_MONTH = "99";
env.PRICE_PRO_YEAR = "799";
env.PRICE_PACK = "299";
env.ADMIN_EMAILS = "";
env.ADMIN_PHONES = "";
// The rate limiter is part of what's tested.
delete env.AUTH_RATE_LIMIT;

export const TEST_DATABASE_URL = url;
