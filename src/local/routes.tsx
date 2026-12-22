/**
 * Every screen of CurryAF for the local edition: the same page components the hosted app uses
 * (src/app), matched to hash routes, inside the same layouts.
 */
import type { ReactNode } from "react";
import { accentFromSlug, type AccentId } from "@/design/accents";
import { ITEM_TYPES, type ItemType } from "@/content/schemas";
import { AppShell } from "@/features/app/AppShell";
import { FocusGate } from "@/features/app/FocusGate";
import { AdminShell } from "@/features/admin/AdminShell";
import { PublicShell } from "@/features/site/PublicPage";
import { Onboarding } from "@/features/onboarding/Onboarding";
import { LessonDetail, PlayView } from "@/features/lesson/LessonPages";
import { ItemEditor, NewItem } from "@/features/admin/ItemEditor";
import { LessonEditor } from "@/features/admin/LessonEditor";
import { JoinView } from "@/app/(site)/join/JoinView";
import { DemoView } from "@/app/(site)/demo/DemoView";
import NotFound from "@/app/not-found";

import Landing from "@/app/(site)/page";
import About from "@/app/(site)/about/page";
import Accents from "@/app/(site)/accents/page";
import Faq from "@/app/(site)/faq/page";
import How from "@/app/(site)/how-it-works/page";
import Pricing from "@/app/(site)/pricing/page";
import Privacy from "@/app/(site)/privacy/page";
import Refunds from "@/app/(site)/refunds/page";
import Terms from "@/app/(site)/terms/page";
import Login from "@/app/(site)/login/page";
import Reset from "@/app/(site)/reset-password/page";

import Home from "@/app/(site)/(app)/home/page";
import British from "@/app/(site)/(app)/british/page";
import American from "@/app/(site)/(app)/american/page";
import Australian from "@/app/(site)/(app)/australian/page";
import BritishMap from "@/app/(site)/(app)/british/roadmap/page";
import AmericanMap from "@/app/(site)/(app)/american/roadmap/page";
import AustralianMap from "@/app/(site)/(app)/australian/roadmap/page";
import Achievements from "@/app/(site)/(app)/achievements/page";
import Challenges from "@/app/(site)/(app)/challenges/page";
import Leaderboard from "@/app/(site)/(app)/leaderboard/page";
import Me from "@/app/(site)/(app)/me/page";
import Notifications from "@/app/(site)/(app)/notifications/page";
import Practice from "@/app/(site)/(app)/practice/page";
import Conversation from "@/app/(site)/(app)/practice/conversation/page";
import Grammar from "@/app/(site)/(app)/practice/grammar/page";
import Listening from "@/app/(site)/(app)/practice/listening/page";
import Pronunciation from "@/app/(site)/(app)/practice/pronunciation/page";
import Slang from "@/app/(site)/(app)/practice/slang/page";
import Speaking from "@/app/(site)/(app)/practice/speaking/page";
import Vocabulary from "@/app/(site)/(app)/practice/vocabulary/page";
import Progress from "@/app/(site)/(app)/progress/page";
import Revision from "@/app/(site)/(app)/revision/page";
import Settings from "@/app/(site)/(app)/settings/page";
import Subscription from "@/app/(site)/(app)/subscription/page";
import Words from "@/app/(site)/(app)/words/page";

import AdminHome from "@/app/(site)/admin/page";
import AdminContent from "@/app/(site)/admin/content/page";
import AdminLessons from "@/app/(site)/admin/lessons/page";
import AdminLearners from "@/app/(site)/admin/learners/page";
import AdminPayments from "@/app/(site)/admin/payments/page";
import AdminMessages from "@/app/(site)/admin/messages/page";
import AdminAI from "@/app/(site)/admin/ai/page";

type Layout = "site" | "app" | "focus" | "admin";
type Render = (p: Record<string, string>, q: URLSearchParams) => ReactNode;
type Route = { pattern: string; layout: Layout; render: Render };

const accentOf = (q: URLSearchParams): AccentId | null => {
  const a = q.get("accent");
  return a === "au" || a === "uk" || a === "us" ? a : a ? accentFromSlug(a) : null;
};

const page = (C: () => ReactNode): Render => {
  const render = () => <C />;
  render.displayName = `Page(${C.name})`;
  return render;
};

const ROUTES: Route[] = [
  { pattern: "/", layout: "site", render: page(Landing) },
  { pattern: "/about", layout: "site", render: page(About) },
  { pattern: "/accents", layout: "site", render: page(Accents) },
  { pattern: "/faq", layout: "site", render: page(Faq) },
  { pattern: "/how-it-works", layout: "site", render: page(How) },
  { pattern: "/pricing", layout: "site", render: page(Pricing) },
  { pattern: "/privacy", layout: "site", render: page(Privacy) },
  { pattern: "/refunds", layout: "site", render: page(Refunds) },
  { pattern: "/terms", layout: "site", render: page(Terms) },
  { pattern: "/login", layout: "site", render: page(Login) },
  { pattern: "/reset-password", layout: "site", render: page(Reset) },
  {
    pattern: "/join", layout: "site", render: (_p, q) => (
      <main id="main">
        <JoinView initial={accentOf(q)} />
      </main>
    ),
  },
  {
    pattern: "/demo", layout: "site", render: (_p, q) => (
      <PublicShell>
        <DemoView initial={accentOf(q) ?? "uk"} />
      </PublicShell>
    ),
  },

  { pattern: "/home", layout: "app", render: page(Home) },
  { pattern: "/british", layout: "app", render: page(British) },
  { pattern: "/american", layout: "app", render: page(American) },
  { pattern: "/australian", layout: "app", render: page(Australian) },
  { pattern: "/british/roadmap", layout: "app", render: page(BritishMap) },
  { pattern: "/american/roadmap", layout: "app", render: page(AmericanMap) },
  { pattern: "/australian/roadmap", layout: "app", render: page(AustralianMap) },
  { pattern: "/achievements", layout: "app", render: page(Achievements) },
  { pattern: "/challenges", layout: "app", render: page(Challenges) },
  { pattern: "/leaderboard", layout: "app", render: page(Leaderboard) },
  { pattern: "/lesson/:id", layout: "app", render: (p) => <LessonDetail key={p.id} id={p.id} /> },
  { pattern: "/me", layout: "app", render: page(Me) },
  { pattern: "/notifications", layout: "app", render: page(Notifications) },
  { pattern: "/practice", layout: "app", render: page(Practice) },
  { pattern: "/practice/conversation", layout: "app", render: page(Conversation) },
  { pattern: "/practice/grammar", layout: "app", render: page(Grammar) },
  { pattern: "/practice/listening", layout: "app", render: page(Listening) },
  { pattern: "/practice/pronunciation", layout: "app", render: page(Pronunciation) },
  { pattern: "/practice/slang", layout: "app", render: page(Slang) },
  { pattern: "/practice/speaking", layout: "app", render: page(Speaking) },
  { pattern: "/practice/vocabulary", layout: "app", render: page(Vocabulary) },
  { pattern: "/progress", layout: "app", render: page(Progress) },
  { pattern: "/revision", layout: "app", render: page(Revision) },
  { pattern: "/settings", layout: "app", render: page(Settings) },
  { pattern: "/subscription", layout: "app", render: page(Subscription) },
  { pattern: "/words", layout: "app", render: page(Words) },

  { pattern: "/onboarding", layout: "focus", render: (_p, q) => <Onboarding initial={accentOf(q)} /> },
  { pattern: "/play/:id", layout: "focus", render: (p) => <PlayView key={p.id} id={p.id} /> },

  { pattern: "/admin", layout: "admin", render: page(AdminHome) },
  { pattern: "/admin/content", layout: "admin", render: page(AdminContent) },
  {
    pattern: "/admin/content/new", layout: "admin", render: (_p, q) => {
      const t = q.get("type") as ItemType;
      return ITEM_TYPES.includes(t) ? <NewItem key={t} type={t} /> : <AdminContent />;
    },
  },
  { pattern: "/admin/content/:id", layout: "admin", render: (p) => <ItemEditor key={p.id} id={p.id} /> },
  { pattern: "/admin/lessons", layout: "admin", render: page(AdminLessons) },
  { pattern: "/admin/lessons/:id", layout: "admin", render: (p) => <LessonEditor key={p.id} id={p.id} /> },
  { pattern: "/admin/learners", layout: "admin", render: page(AdminLearners) },
  { pattern: "/admin/payments", layout: "admin", render: page(AdminPayments) },
  { pattern: "/admin/messages", layout: "admin", render: page(AdminMessages) },
  { pattern: "/admin/ai", layout: "admin", render: page(AdminAI) },
];

const compiled = ROUTES.map((r) => {
  const names: string[] = [];
  const re = new RegExp("^" + r.pattern.replace(/:([a-z]+)/g, (_m, n: string) => (names.push(n), "([^/]+)")) + "/?$");
  return { ...r, re, names };
});

/** The screen for a path, wrapped in its layout (public site, app shell, focus or admin). */
export function screenFor(path: string, q: URLSearchParams): ReactNode {
  for (const r of compiled) {
    const m = r.re.exec(path);
    if (!m) continue;
    const params = Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
    const body = r.render(params, q);
    if (r.layout === "app") return <AppShell>{body}</AppShell>;
    if (r.layout === "focus") return <FocusGate>{body}</FocusGate>;
    if (r.layout === "admin") return <AdminShell>{body}</AdminShell>;
    return body;
  }
  return <NotFound />;
}
