# CurryAF

Exam prep for JKSSB aspirants: daily drops, full mocks, weak spot mocks built around each
student's mistakes, J&K and static GK notes, current affairs and the district league.

## What's where

| Path | What it holds |
| --- | --- |
| `src/app` | Pages, and the API under `src/app/api` |
| `src/server` | Server-only code: database (Drizzle + Postgres), sign-in (Better Auth), payments (Razorpay), AI (Vercel AI Gateway), file storage (Supabase Storage) |
| `src/server/services` | The rules: marking, plans, league, weak spot mocks, admin tools |
| `src/lib` | Browser helpers: API calls, the signed-in student |
| `src/data` | Fixed content shipped with the site: notes, exam list, plan wording, legal pages |
| `drizzle/` | Database migrations |
| `scripts/seed.ts` | Starting content: questions, mocks, exams, AI settings |
| `tests/` | Tests that run against a real Postgres |

## Run it on your machine

Needs Node 22 or newer and PostgreSQL's command-line tools (`brew install postgresql`).

```sh
npm install
cp .env.example .env.local     # then set BETTER_AUTH_SECRET: openssl rand -base64 32

# First time only: a private Postgres for this project, kept in .local/
initdb -D .local/pg -U curryaf --auth=trust -E UTF8 --locale=C
npm run db:local               # starts it on port 54329 (run again after a restart)
createdb -h localhost -p 54329 -U curryaf curryaf
npm run db:migrate             # creates the tables
npm run db:seed                # loads the starting content

npm run dev                    # http://localhost:3000
```

- **Signing in:** phone codes print in the `npm run dev` terminal as `[sign-in code] +91…: 123456`.
  No SMS is sent. Google sign-in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, with
  `http://localhost:3000/api/auth/callback/google` registered as a redirect URI.
- **Admin panel** (`/admin`): put your email, or your phone as `+91…`, in `ADMIN_EMAILS` or
  `ADMIN_PHONES`, then sign in with it.
- **Payments:** Razorpay test keys (`rzp_test_…`) and the three prices. Razorpay's webhook can't
  reach your machine, but the browser's confirmation still opens the plan.
- **AI:** needs `AI_GATEWAY_API_KEY`. Without it, weak spot mocks come from the question bank
  alone and uploaded papers can't be read.
- **Uploads:** without Supabase keys, uploaded PDFs are kept in `.local/uploads`.
- **Start over:** `dropdb --force -h localhost -p 54329 -U curryaf curryaf`, then `createdb`,
  `npm run db:migrate` and `npm run db:seed` again.

## Checks

```sh
npm test             # needs the local Postgres running (npm run db:local)
npm run typecheck
npm run lint
npm run build
```

The tests use their own database, `curryaf_test`, which they create and wipe on every run.
They refuse to run against any database whose name doesn't end in `_test`. To point them
elsewhere, set `TEST_DATABASE_URL`.

## Going live (Vercel + Supabase)

1. **Database and storage.** Add Supabase to the Vercel project from the Marketplace. Check with
   `vercel env ls` that it set `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `SUPABASE_URL` and a
   service key (`SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`). Don't set `DATABASE_URL`
   on Vercel, because it takes priority over `POSTGRES_URL`.
2. **Database certificate.** Download Supabase's CA certificate (Project Settings → Database →
   SSL configuration) and paste its contents into `DATABASE_CA_CERT` on Vercel. Without it the
   connection is still encrypted, but the database server isn't verified.
3. **Tables and starting content.** Do this once, from your machine. Create `.env.prod` with a
   single line, `DATABASE_URL=` followed by Supabase's **Session pooler** connection string
   (Connect button). Git ignores this file, and Next never loads a file with this name. Then:

   ```sh
   export DATABASE_CA_CERT="$(cat path/to/supabase-ca.crt)"
   npx dotenv -e .env.prod -- drizzle-kit migrate
   npx dotenv -e .env.prod -- tsx scripts/seed.ts
   ```

   The seed never overwrites anything, so running it twice is safe. After a schema change,
   `npm run db:generate` writes the migration file. Run `drizzle-kit migrate` the same way
   to apply it.
4. **Environment variables** (see `.env.example`). Set these for Production:
   - `BETTER_AUTH_SECRET`: a new random value, not the local one.
   - `BETTER_AUTH_URL`: the live address. Set it for Production only and leave it unset for
     Preview.
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: register
     `https://<your domain>/api/auth/callback/google` as a redirect URI.
   - `ADMIN_EMAILS` and `ADMIN_PHONES`.
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PRICE_PRO_MONTH`,
     `PRICE_PRO_YEAR` and `PRICE_PACK`. Checkout stays closed until the keys and prices are set.
   - `DATABASE_CA_CERT`, from step 2.
   - Nothing for AI: on Vercel, AI Gateway uses the deployment's own token. The Vercel team
     needs AI Gateway credits. The admin panel's AI page sets the model and a monthly spend cap.
5. **Razorpay webhook.** In the Razorpay dashboard, add the URL
   `https://<your domain>/api/webhooks/razorpay` with the events `payment.captured`,
   `payment.authorized`, `payment.failed` and `order.paid`. Use the same secret as
   `RAZORPAY_WEBHOOK_SECRET`. The webhook opens the plan even if the student closes the tab
   mid-payment.
6. **Deploy.** Then sign in with an admin account and open `/admin`.

Good to know:

- **Phone sign-in is off in production** until an SMS provider is connected in
  `src/server/sms.ts`. Until then, students sign in with Google.
- **Row-level security** is on for every table, with no policies. Supabase's public API, and
  anything holding its anon key, can't read or write anything. The app reaches the database
  only from its own server, as the tables' owner.
- **No scheduled jobs are needed.** A paper left running past its time is marked from its saved
  answers the next time its student uses the app.
- **Preview deployments** take their sign-in address from the request. Google sign-in works on
  a preview only if that address is registered with Google.

## Not built yet

- SMS delivery for phone codes (see above).
- Daily drop reminders and sound effects. The settings are saved, and the profile page says
  they aren't switched on yet.
- The legal pages in `src/data/legal.ts` still have bracketed placeholders, such as refund
  windows and how long data is kept.
- The contact channels on the About page (`CHANNELS` in `src/app/about/AboutView.tsx`) are
  empty, so that block stays hidden.
