# Motion reference

CurryAF's motion borrows from Mukesh's portfolio,
[mukeshloney67.github.io/portfolio-site](https://mukeshloney67.github.io/portfolio-site/). Use this
page as the reference when adding or changing animation, in Phase 1 and later.

The portfolio repository holds only the built site (Nuxt output), so the numbers below come from its
compiled GSAP settings and from scrolling through it in a browser.

## What the portfolio is built with

| Piece | Portfolio | CurryAF |
| --- | --- | --- |
| Animation | GSAP 3 with ScrollTrigger | `motion` (already used everywhere) |
| Smooth scroll | Lenis | Lenis, public pages only |
| 3D | Three.js (an iPhone model) | Not used |

Everything is rebuilt on `motion`, so the app keeps one animation library. The tokens and components
live in `src/design/kinetic.tsx`.

## Tokens

The portfolio's timings, as configured in its code. CurryAF uses the same values except where noted.

| Token | Portfolio | CurryAF (`KINETIC`) |
| --- | --- | --- |
| Headline letters | 1.4s, 0.025s apart, rise from 50% down, stretched to 1.4× tall, fade in over the first third | 1.1s on public pages, 0.8s for app page titles |
| Lines | 0.8s, 0.04s apart, rise from 120% down, `power3.out` | Not used (see "Blocks") |
| Blocks | Rise from 110% down | `Reveal`: 0.8s, `power3.out` |
| Link roll | Letters 0.025s apart; leave upwards (0.45s, `power3.out`), arrive with overshoot (0.7s, `back.out(1.7)`), stretched 1.3× | CSS: 16ms apart, 0.45s out, 0.7s in with a slight overshoot |
| Menu letters | 0.7s, 0.015s apart, from 135% down and 1.3× tall, `back.out(1.7)` | Same curve, used by the rolling word |
| Press | Shrink by 6% (0.16s, `power2.in`), spring back (`elastic.out(1, 0.4)`, 0.6s) | `give`: scale 0.94, spring stiffness 520, damping 14 |
| Smooth scroll | Lenis | Lenis with its default smoothing (`lerp` 0.1); off on touch screens |

### Curves

| Portfolio (GSAP) | Use | CurryAF (`EASE`) |
| --- | --- | --- |
| `power3.out` | Most entrances and hovers | `EASE.out` |
| `power2.in` | Things leaving | `EASE.in` |
| `power3.inOut` | Moving between two resting places | `EASE.inOut` |
| `back.out(1.7)` | Letters landing with a small overshoot | `EASE.back` |
| Custom slow settle | Big headline letters | `EASE.settle` |
| `elastic.out` | Presses | Spring (`give`) |

## Patterns

| Portfolio | CurryAF component | Where it's used |
| --- | --- | --- |
| Headline letters rise and settle ("Mukesh Kumar", section titles) | `KineticText` | Landing hero and section titles; every public page title; app page titles; home greeting; accent page titles; onboarding steps; lesson complete |
| "I build in (code)" / "Let's (talk)": a word in brackets that keeps changing | `RollingWord` | Landing sideways headline (London, New York, Sydney); closing call to action ("Say (G'day)", "(Alright?)", "(What's up?)") |
| "From the interface to the (implementation)" slides sideways as you scroll | `SidewaysHeadline` | Landing, straight after the hero: "From the textbook to (London)" |
| Link and button letters roll on hover | `RollText`, and automatically in `Button` and `ButtonLink` | Public nav, footer, app nav, every button with a text label |
| Trailing arrow leans forward | `NUDGE` in `ui.tsx` | Every button with `iconRight` |
| Project index: an arrow points at the current item | `HowSteps` arrow | Landing "How it works" |
| Tick ruler on the right edge | `ScrollRuler` | Landing (large screens) |
| Giant name at the foot of the page | `RisoWordmark` | Footer: the letters rise one ink at a time |
| Elastic press | `give` | `Chip`, mobile tab bar icons |
| Lenis smooth scroll | `SmoothScroll` | Public pages, via `PublicNav` |

To see them all in one place, open `/states#motion` in the prototype.

## Not brought across (yet)

- **3D iPhone (Three.js).** Too heavy for this phase. A candidate for the landing page later, showing
  real app screens.
- **WebGL image effects** ("Explore perception": flare, prism, bend). No obvious use in a language
  app.
- **Tilted image wall.** CurryAF has no photography yet. Revisit if it gets some.
- **Auto-playing chat demo** (the portfolio's agents section, with a fake cursor). This could become
  a scroll-driven preview of the conversation practice on the landing page.
- **Whole-page scroll story with pinned sections.** Used once on the landing page (the sideways
  headline). Everywhere else, sections scroll normally.

## Rules

1. **Respect reduced motion.** Both the device setting and Settings › Reduce motion turn every one of
   these effects off: text appears in place, the sideways headline becomes a normal heading, smooth
   scrolling stops. Use the config-aware hook (`useReducedMotionConfig`). For anything that changes
   structure, decide only after hydration (`useStill` in `kinetic.tsx`).
2. **Marketing pages can be loud; the app stays quick.** Public pages get the long 1.1s letters,
   smooth scrolling and the sideways headline. In the app, titles use the 0.8s pace and scrolling
   stays native.
3. **One headline moment per screen.** Letter reveals go on titles, not on every paragraph or card.
   `Reveal` is for at most one block per section.
4. **Never hide meaning in motion.** Split text always has the full sentence in a screen-reader-only
   span, with the split letters hidden from assistive tech. A rolling word's label lists every word.
5. **Animate transform and opacity only.** Don't split long paragraphs into letters.
6. **Keep the tokens in one place.** Add new timings to `KINETIC` and `EASE` rather than writing
   numbers into components.

## Later phases

- If CurryAF needs more scroll-scrubbed storytelling, GSAP with ScrollTrigger is an option (it is
  free to use since version 3.13). Moving to it would mean porting these tokens, not inventing new
  ones.
- Native apps should reuse the same timings and curves, so the product feels the same everywhere.
