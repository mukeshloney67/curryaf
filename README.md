# CurryAF

Learn to sound like a local in Australian, British and American English. Short lessons, speaking
practice scored word by word, conversations with an AI partner, slang with context, spaced-repetition
revision, daily challenges, streaks, Aura and weekly leagues. Built mobile-first for Gen Z learners.

## What's where

| Path | What it holds |
| --- | --- |
| `src/app` | Pages (`(site)` = public site, `(app)` = the signed-in app, `(focus)` = onboarding and the lesson player, `admin`) and the API under `src/app/api` |
| `src/features` | The screens, one folder per area: `landing`, `app`, `lesson`, `practice`, `progress`, `account`, `onboarding`, `admin` |
| `src/design` | The design system: colours, type, buttons, icons, mascots, audio widgets, motion (`kinetic.tsx`; see `docs/motion.md`) |
| `src/lib` | Browser helpers: API calls (`api.ts`), the signed-in learner (`session.tsx`), speech (`speech.ts`), Razorpay checkout (`checkout.ts`) |
| `src/content` | The starting library (`library.ts`), curriculum (`curriculum.ts`), badges, speech scoring, and the schemas every content edit is checked against (`schemas.ts`) |
| `src/server` | Server-only code: database (Drizzle + Postgres), sign-in (Better Auth), payments (Razorpay), AI (Vercel AI Gateway), email (Resend) |
| `src/server/learn` | The learning rules: journey, lessons, practice, revision, daily challenges, league, badges, conversations, reminders, analytics |
| `src/server/admin` | Admin panel services: content management, learners, payments, messages, AI settings |
| `drizzle/` | Database migrations (`0000` is the original exam product, kept so nothing is dropped; `0001` adds the English learning tables) |
| `scripts/seed.ts` | Loads the starting content: 104 library items, 15 units, 150 lessons |
| `tests/` | Tests that run against a real Postgres |
| `docs/design/` | Phase 1 design reference and screenshots |

## How it works

- **Journey.** Each accent has five units, from "First words" (A1) to "Sound like a local" (C1),
  10 lessons each. The level picked at onboarding sets the starting unit. The current lesson and the
  three after it are open. A few Plus bonus lessons sit along the path; they never block it.
- **Lessons** are stored as steps (intro, listen, flashcard, match, gap, choice, speak) that point at
  library items. First-try mistakes go into revision; finishing earns Aura, stars and streak days.
- **Speech** uses the browser: device voices read text in en-GB, en-US or en-AU, and the microphone
  plus speech recognition turns what the learner says into text, which `src/content/scoring.ts`
  scores word by word (in the browser for instant feedback, and again on the server before saving).
  Browsers without recognition (e.g. Firefox) fall back to typing. Audio is never uploaded.
- **AI** (Claude through Vercel AI Gateway) plays conversation partners, writes free-talk feedback
  and drafts lessons for admins. Each is switchable in the admin panel, with a model per feature and
  a monthly spend cap. Without AI, conversations follow their scripts and feedback uses a simpler
  pace-and-fillers check, so everything still works.
- **Revision** is a Leitner system: a miss returns an item to box 0 (due tomorrow); each right
  answer pushes it out to 1, 2, 4, 8, 16 then 32 days.
- **Leagues** are weekly (Monday to Sunday, India time), in groups of up to 20. The top three move up;
  the bottom two move down when a group has eight or more. Learners can hide themselves.
- **Free and Plus.** Free: every lesson except the bonus ones, 3 conversations and 10 revision
  cards a day. Plus removes those limits and unlocks every scenario and bonus lesson. Plus is a
  one-off Razorpay payment for 30 days or a year; it never renews by itself.
- **Days** are counted in India time (IST) everywhere: streaks, daily challenges, leagues, reminders.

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

- **Signing up:** email and password work out of the box. Verification and password-reset emails
  print in the `npm run dev` terminal until `RESEND_API_KEY` and `EMAIL_FROM` are set. Phone codes
  print there too. Google sign-in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, with
  `http://localhost:3000/api/auth/callback/google` registered as a redirect URI.
- **Admin panel** (`/admin`): put your email in `ADMIN_EMAILS` and verify it (the link prints in the
  terminal), or set `role = 'admin'` on your row in the `user` table. Admins can then make others
  admins from Learners.
- **Speaking:** use Chrome or Edge for speech recognition. Allow the microphone when asked.
- **Payments:** Razorpay test keys (`rzp_test_…`) and `PRICE_PLUS_MONTH` / `PRICE_PLUS_YEAR`.
  Razorpay's webhook can't reach your machine, but the browser's confirmation still opens Plus.
- **AI:** set `AI_GATEWAY_API_KEY` to try conversations with Claude and AI feedback.
- **Content:** `npm run db:seed` never overwrites rows that exist. `npm run db:seed -- --refresh`
  rewrites the starting items and lessons from `src/content`, losing admin edits to those rows.
- **Start over:** `dropdb --force -h localhost -p 54329 -U curryaf curryaf`, then `createdb`,
  `npm run db:migrate` and `npm run db:seed` again.

## Checks

```sh
npm test             # needs the local Postgres running (npm run db:local)
npm run typecheck
npm run lint
npm run build        # also runs scripts/check-build.mjs (see below)
```

The tests use their own database, `curryaf_test`, which they create and wipe on every run. They
refuse to run against any database whose name doesn't end in `_test`. To point them elsewhere, set
`TEST_DATABASE_URL`.

`npm run build` ends with a check for a Next.js bundler quirk: if webpack gives a page's client
component the module id 0, Next leaves it out of its client manifest and the page crashes in
production. The check fails the build when that happens; renaming the component's file fixes it.

## Going live (Vercel + Supabase)

1. **Database.** Add Supabase to the Vercel project from the Marketplace (region Mumbai, `bom1`).
   Check with `vercel env ls` that it set `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING`. Don't set
   `DATABASE_URL` on Vercel, because it takes priority over `POSTGRES_URL`.
2. **Database certificate.** Download Supabase's CA certificate (Project Settings → Database → SSL
   configuration) and paste its contents into `DATABASE_CA_CERT` on Vercel. Without it the
   connection is still encrypted, but the database server isn't verified.
3. **Tables and starting content.** Do this once, from your machine. Create `.env.prod` with a single
   line, `DATABASE_URL=` followed by Supabase's **Session pooler** connection string (Connect
   button). Git ignores this file, and Next never loads a file with this name. Then:

   ```sh
   export DATABASE_CA_CERT="$(cat path/to/supabase-ca.crt)"
   npx dotenv -e .env.prod -- drizzle-kit migrate
   npx dotenv -e .env.prod -- tsx scripts/seed.ts
   ```

   After a schema change, `npm run db:generate` writes the migration file; apply it the same way.
4. **Environment variables** (all listed in `.env.example`). For Production:
   - `BETTER_AUTH_SECRET` (a new random value) and `BETTER_AUTH_URL` (the live address; leave it
     unset for Preview).
   - `RESEND_API_KEY` and `EMAIL_FROM` (a verified sender domain). Without them, password reset and
     email verification are off and reminders arrive in the app only.
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, with `https://<your domain>/api/auth/callback/google`
     registered. Optional, but recommended.
   - `ADMIN_EMAILS`.
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PRICE_PLUS_MONTH` and
     `PRICE_PLUS_YEAR`. Checkout stays closed, and the pricing page says "Price soon", until the
     keys and at least one price are set.
   - `CRON_SECRET`: any long random string. It switches on daily reminders and the Sunday summary.
   - `DATABASE_CA_CERT`, from step 2.
   - Nothing for AI: on Vercel, AI Gateway uses the deployment's own token. The team needs AI
     Gateway credits. Set the models and the monthly cap on the admin panel's AI page.
5. **Razorpay webhook.** In the Razorpay dashboard, add `https://<your domain>/api/webhooks/razorpay`
   with the events `payment.captured`, `payment.authorized`, `payment.failed` and `order.paid`, using
   the same secret as `RAZORPAY_WEBHOOK_SECRET`. It opens Plus even if the learner closes the tab
   mid-payment.
6. **Deploy,** sign in with an admin account and open `/admin`. Its overview lists anything still
   not set up.

Good to know:

- **Reminders.** `vercel.json` runs `/api/cron/reminders?all=1` once a day at 20:00 IST, which suits
  the Hobby plan (one cron a day). On Pro, change the schedule to hourly (`0 * * * *`) and drop
  `?all=1`, so each learner is reminded at the time they chose in Settings.
- **Phone sign-in is off in production** until an SMS provider is connected in `src/server/sms.ts`.
- **Row-level security** is on for every table, with no policies, so Supabase's public API can't
  read or write anything. The app reaches the database only from its own server.
- **Speech recognition** in Chrome and Edge sends audio to the browser maker's speech service. The
  privacy policy says so; CurryAF itself never receives audio.
- **Preview deployments** take their sign-in address from the request. Google sign-in works on a
  preview only if that address is registered with Google.

## Not built yet

- SMS delivery for phone codes (see above).
- The legal pages (`src/features/site/legal.tsx`) still have bracketed placeholders, such as the
  company name, refund window and minimum age. They need a lawyer's review before launch.
- Starting content is original but hasn't been reviewed by native speakers of each accent yet.
