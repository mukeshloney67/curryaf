# Where things stand (16 December 2026)

CurryAF has been rebuilt from a JKSSB exam-prep site into an English learning platform for
Australian, British and American English. Phase 1 (design) and Phase 2 (development) are both
done on the branch `claude/wizardly-pascal-af5jxl`. Setup and go-live steps are in `README.md`.

## State

- Every screen in the design runs on real data: sign-up (email and password, Google, phone),
  onboarding, the journey, lessons, practice (speaking, pronunciation, listening, flashcards, slang,
  grammar, conversations), revision, daily challenges, progress, leagues, badges, profile, settings,
  saved words, notifications, subscription, and the admin panel.
- Speech is real (browser voices and speech recognition, scored word by word). AI is wired through
  Vercel AI Gateway with fallbacks, so everything works without it.
- Last checks: typecheck, lint, 58 tests and a production build passed. A headless Chromium
  walkthrough on a local production server covered sign-up → onboarding → a full lesson → every app
  page → a conversation, flashcards, revision and a daily challenge → the whole admin panel, with no
  console errors, no failed requests, and no horizontal overflow from 360 to 1920px.
- **Never run against the real Supabase, Resend, Google, Razorpay or AI Gateway services.**
- **Nothing is hosted.** There is no Vercel project and no Supabase database.

## Choices already made

| Need | Choice |
| --- | --- |
| Sign-in | Better Auth: email and password, Google, phone codes (no SMS provider yet) |
| Database | Postgres (Supabase in production, local Postgres in development), Drizzle ORM |
| Email | Resend |
| Payments | Razorpay, one-off payments for 30 days or a year of Plus |
| AI | Claude through Vercel AI Gateway; per-feature switches and a monthly cap in the admin panel |
| Speech | The browser's own speech synthesis and recognition; no audio is uploaded |
| Scheduling | One Vercel Cron job for reminders |

The old exam tables are kept (`src/server/db/legacy.ts`) so no migration ever drops data.

## Still to do

- [ ] Create the Vercel project and Supabase database, then follow "Going live" in `README.md`
- [ ] Resend account and a verified sender domain (`RESEND_API_KEY`, `EMAIL_FROM`)
- [ ] Razorpay keys and the two Plus prices
- [ ] Google sign-in keys (recommended), and the first admin in `ADMIN_EMAILS`
- [ ] `CRON_SECRET`, so reminders go out
- [ ] Fill the placeholders in `src/features/site/legal.tsx` and have a lawyer review them
- [ ] Native-speaker review of the starting content for each accent
- [ ] Pick an SMS provider and connect it in `src/server/sms.ts` (phone sign-in is off in production until then)

## Rules to confirm

- Free plan limits: 3 conversations and 10 revision cards a day (`FREE_LIMITS` in `src/server/plans.ts`).
- Aura: lessons 20–60 the first time depending on the kind (+10 if perfect), 5 for a replay once a day; practice up to
  80 a day per skill; speaking 3 a try up to 45 a day; daily challenges 15–25 each plus 60 for all
  four; conversations 35; joining 50.
- New mistakes come back in revision the next day, not the same day.
