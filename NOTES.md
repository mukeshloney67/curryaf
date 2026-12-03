# Where I left off (3 December 2026)

Paused after finishing the backend. Setup and go-live commands are in `README.md`.

## State

- The backend is built, wired to every screen and merged into `main` (pull request #1).
- Last checks: typecheck, lint, 46 tests and a production build passed. API smoke tests and a
  headless Chrome walk-through passed on a local server.
- Never run against the real Supabase, Google, Razorpay or AI Gateway services.
- **Nothing is hosted.** The Vercel project `curryaf` was deleted on 3 December 2026, with its
  deployments and settings. `curryaf.vercel.app` no longer works, and the name isn't reserved.
- No Supabase database was ever created.

## Choices already made

| Need | Choice |
| --- | --- |
| Sign-in | Better Auth: Google first. Phone codes are built, but no SMS provider yet |
| Database | Postgres on Supabase (local Postgres for development), Drizzle ORM |
| Uploads | Supabase Storage |
| Payments | Razorpay, one-time payments that give access until an end date |
| AI | Vercel AI Gateway with Claude models |

Supabase Auth is deliberately not used, so there is only one login system.

## Getting back to work

```sh
git clone https://github.com/mukeshloney67/curryaf.git web
cd web
npm install
```

Then follow "Run it on your machine" in `README.md`. `.env.local` and the local database are not
in git, so create them again. While the repository is private, cloning needs a signed-in GitHub
account (`gh auth login`).

## Going live again

1. Create the Vercel project again: `vercel link`.
2. Accept Supabase's marketplace terms, then
   `vercel integration add supabase --meta region=bom1 --no-env-pull`.
   (`--no-env-pull` stops it overwriting `.env.local`.)
3. Set the function region to Mumbai (`bom1`) in the project's settings.
4. Follow "Going live" in `README.md` for the database certificate, tables, settings and webhook.
   `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` need setting again.
5. Add the Google keys before making the site public. Phone sign-in is off in production, so
   without Google nobody can sign in.
6. Vercel isn't connected to GitHub, so pushing doesn't deploy. Deploy with `vercel deploy --prod`,
   or connect the repository in the project's settings.

## Still to do

- [ ] Google sign-in keys, and choose the admin account (`ADMIN_EMAILS` or `ADMIN_PHONES`)
- [ ] Razorpay keys and the three prices
- [ ] Fill the placeholders in `src/data/legal.ts`
- [ ] Add contact channels on the About page (`CHANNELS` in `src/app/about/AboutView.tsx`)
- [ ] Pick an SMS provider and connect it in `src/server/sms.ts`
- [ ] Daily drop reminders and sound effects (settings save, nothing is sent or played)
- [ ] Notes and fact-checking of the study content and questions

## Rules to confirm

- Weak spot mocks can be repeated to collect aura. Option: a daily cap, or aura only for questions
  not seen before.
- Retaking a full mock currently earns no aura and doesn't change question statistics.
