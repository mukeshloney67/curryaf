"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/design/icons";
import { ProgressBar } from "@/design/ui";
import { useApi } from "@/lib/api";
import { ago } from "../app/AppShell";
import { Loadable } from "../app/Loadable";
import { AdminTitle, Panel } from "./AdminShell";
import { Columns, shortDay } from "./Columns";
import type { Overview as Data } from "./types";

const TONE: Record<string, string> = { good: "bg-good", warn: "bg-warn", bad: "bg-bad", aura: "bg-aura", mute: "bg-night/30" };
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Kpi({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: string }) {
  const body = (
    <>
      <dt className="text-[13px] font-semibold text-mute">{label}</dt>
      <dd className="display-tight mt-1 text-[30px] tabular">{value}</dd>
      {sub && <dd className="text-[13px] text-mute">{sub}</dd>}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-[20px] bg-white p-4 ring-1 ring-night/[0.06] transition hover:ring-night/20">
      {body}
    </Link>
  ) : (
    <div className="rounded-[20px] bg-white p-4 ring-1 ring-night/[0.06]">{body}</div>
  );
}

function Setup({ d }: { d: Data }) {
  const rows: [string, boolean, string, IconName][] = [
    ["Payments", d.setup.payments, d.setup.payments ? `Razorpay on. Plus ₹${d.setup.prices.plus_month ?? "–"} a month, ₹${d.setup.prices.plus_year ?? "–"} a year.` : "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and PRICE_PLUS_MONTH / PRICE_PLUS_YEAR. Checkout stays closed until then.", "card"],
    ["AI", d.setup.ai, d.setup.ai ? "AI Gateway connected." : "Add AI_GATEWAY_API_KEY (or deploy on Vercel). Conversations use scripts until then.", "sparkle"],
    ["Email", d.setup.email !== "off", d.setup.email === "resend" ? "Sending with Resend." : d.setup.email === "console" ? "Printing emails to the server log (development)." : "Set RESEND_API_KEY and EMAIL_FROM so password resets work.", "mail"],
    ["Google sign-in", d.setup.google, d.setup.google ? "On." : "Optional: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.", "google"],
  ];
  const missing = rows.filter((r) => !r[1]);
  if (!missing.length) return null;
  return (
    <Panel title="Still to set up" className="mb-5">
      <ul className="flex flex-col divide-y divide-night/[0.06]">
        {rows.map(([name, ok, text, icon]) => (
          <li key={name} className="flex items-start gap-3 py-3">
            <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl ${ok ? "bg-good-tint text-good" : "bg-warn-tint text-warn"}`}>
              <Icon name={ok ? "check" : icon} size={18} />
            </span>
            <span>
              <span className="block font-semibold">{name}</span>
              <span className="block text-[14px] text-mute">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Funnel({ f }: { f: Data["funnel"] }) {
  const steps: [string, number][] = [
    ["Signed up", f.signed],
    ["Finished setup", f.onboarded],
    ["Did a lesson", f.lesson],
    ["Came back another day", f.second_day],
  ];
  const top = Math.max(1, f.signed);
  return (
    <ol className="flex flex-col gap-3" aria-label="Sign-up funnel, last 30 days">
      {steps.map(([label, n]) => (
        <li key={label} className="grid grid-cols-[150px_minmax(0,1fr)_88px] items-center gap-3 text-[14px]">
          <span className="font-semibold">{label}</span>
          <ProgressBar value={n / top} height={10} color="bg-aura" label={label} />
          <span className="text-right tabular">
            <span className="font-semibold">{n.toLocaleString("en-IN")}</span> <span className="text-mute">{Math.round((n / top) * 100)}%</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Page({ d }: { d: Data }) {
  const k = d.kpis;
  const ai = d.ai;
  const aiPct = ai.cap ? ai.spent / ai.cap : 0;
  const days = (key: "active" | "signups" | "lessons" | "visitors") => d.series.map((r) => ({ key: r.day, label: shortDay(r.day), value: Number(r[key]) }));
  return (
    <div>
      <AdminTitle title="Overview" sub="How CurryAF is doing. Days are India time; charts cover the last 30 days." />
      <Setup d={d} />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Learners" value={k.learners.toLocaleString("en-IN")} sub={`${k.signups7} new this week`} href="/admin/learners" />
        <Kpi label="Active today" value={k.activeToday.toLocaleString("en-IN")} sub={`${k.active7} in the last 7 days`} />
        <Kpi label="Plus members" value={k.plusNow.toLocaleString("en-IN")} sub={`${rupees(k.revenue30)} in the last 30 days`} href="/admin/payments" />
        <Kpi label="Open messages" value={String(k.openMessages)} sub={`${k.lessonsToday} lessons finished today`} href="/admin/messages" />
      </dl>

      {ai.connected && aiPct >= ai.warnAt / 100 && (
        <p role="status" className="mt-4 flex items-center gap-2 rounded-2xl bg-warn-tint p-4 text-[15px] text-[#7a4900]">
          <Icon name="info" size={18} /> AI spend is at {Math.round(aiPct * 100)}% of this month&apos;s cap ({rupees(ai.spent)} of {rupees(ai.cap)}).{" "}
          <Link href="/admin/ai" className="font-semibold underline underline-offset-2">
            AI settings
          </Link>
        </p>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="Active learners each day">
          <Columns data={days("active")} label="Active learners" />
        </Panel>
        <Panel title="Sign-ups each day">
          <Columns data={days("signups")} label="Sign-ups" />
        </Panel>
        <Panel title="Lessons finished each day">
          <Columns data={days("lessons")} label="Lessons finished" />
        </Panel>
        <Panel title="Visitors each day">
          <Columns data={days("visitors")} label="Visitors" />
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel title="From sign-up to habit">
          <p className="-mt-2 mb-4 text-[14px] text-mute">People who signed up in the last 30 days, and how far they got.</p>
          <Funnel f={d.funnel} />
        </Panel>
        <Panel title="Most visited pages this week">
          {d.pages.length === 0 ? (
            <p className="text-[14px] text-mute">No page views recorded yet.</p>
          ) : (
            <ol className="flex flex-col gap-1.5 text-[14px]">
              {d.pages.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-3 border-b border-night/[0.05] py-1.5 last:border-0">
                  <code className="truncate font-mono text-[13px]">{p.path}</code>
                  <span className="tabular">{p.views.toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel title="Recent admin changes" className="mt-5">
        {d.log.length === 0 ? (
          <p className="text-[14px] text-mute">Nothing yet. Edits to content, roles and settings show up here.</p>
        ) : (
          <ul className="flex flex-col">
            {d.log.map((l) => (
              <li key={l.id} className="flex items-center gap-3 border-b border-night/[0.05] py-2 text-[14px] last:border-0">
                <span className={`size-2 shrink-0 rounded-full ${TONE[l.color] ?? TONE.aura}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">{l.text}</span>
                <span className="shrink-0 text-mute">
                  {l.who} · {ago(l.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export function Overview() {
  const { data, error, mutate } = useApi<Data>("/api/admin/overview", { refreshInterval: 60_000 });
  return (
    <Loadable data={data} error={error} retry={() => mutate()}>
      {(d) => <Page d={d} />}
    </Loadable>
  );
}
