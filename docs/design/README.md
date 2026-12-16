# CurryAF design (Phase 1)

The Phase 1 design is a working, clickable prototype, not a file in a design tool. This folder holds
pictures of it so it can be reviewed without running anything. The prototype itself is the source of
truth.

## Screens

![Desktop screens](curryaf-desktop.webp)

![Phone screens](curryaf-mobile.webp)

![Animation frames](curryaf-motion.webp)

Full-size screens are in [`screens/`](screens/): `d*` files are desktop (1440 wide), `m*` files are
phone (390 wide), both at 2× resolution.

## See it running

```sh
npm install
npm run dev
```

Then open <http://localhost:3000/prototype>. That page lists every screen and lets you switch between
signed out, a returning learner and a first-time learner, and simulate offline, empty data, the Plus
plan and reduced motion. All data is made up and kept in the browser.

## Visual identity

One shared base, with each accent printed in its own ink, like a risograph print.

| Accent | Colour | Voice typeface | City | Roadmap style |
| --- | --- | --- | --- | --- |
| Australian | Yellow `#FFBE0B` (gum green `#1E8466`) | Shrikhand | Sydney | Beach buoys |
| British | Red `#DA3224` | Libre Caslon italic | London | Tube line |
| American | Blue `#2D4EF5` | Big Shoulders | New York | Highway exits |

| Role | Value |
| --- | --- |
| Night (text, dark panels) | `#17132B` |
| Paper (background) | `#F6F4FB` |
| Aura (levels, the learner's own data) | `#7C5CFF` |
| Flame (streaks) | `#FF6A1A` |
| Good / bad / warning | `#0B8F5C` / `#CC2457` / `#B86E00` |
| Display type | Anybody |
| Body type | Lexend |

The mascot is Chatni, a speech bubble that wears each accent's look. Buttons stand on a coloured
ledge and press down into it.

Motion follows Mukesh's portfolio site: see [`../motion.md`](../motion.md).

## Where it lives in the code

| What | Where |
| --- | --- |
| Colours, type and utilities | `src/styles/curry.css` |
| Shared components (buttons, icons, mascot, scenes, audio, sheets) | `src/design/` |
| Animation tokens and components | `src/design/kinetic.tsx` |
| Screens | `src/features/` |
| Routes | `src/app/(site)/` (public), `src/app/(site)/(app)/` (signed in), `src/app/(site)/(focus)/` (onboarding, lesson player) |
| Example data | `src/mock/` |
| Prototype session and review tools | `src/prototype/` |

The previous exam-prep site and admin are untouched in `src/app/(legacy)/`.

## Status

Phase 1 design, awaiting review. Development (Phase 2) starts only after explicit approval.
