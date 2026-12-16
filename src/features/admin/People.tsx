"use client";

import { useState } from "react";
import { ACCENTS } from "@/design/accents";
import { AccentBadge } from "@/design/brand";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, Chip, Tag } from "@/design/ui";
import { api, errorText, useApi, useDebounced } from "@/lib/api";
import { useMe } from "@/lib/session";
import { ago } from "../app/AppShell";
import { LoadError, Loadable } from "../app/Loadable";
import { AdminTitle, Pager, Panel } from "./AdminShell";
import type { LearnerList, MessageList, OrderList } from "./types";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/* ── Learners ─────────────────────────────────────────────────────── */

export function Learners() {
  const { signedIn } = useMe();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "plus" | "admins" | "not_onboarded">("all");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const key = `/api/admin/learners?${new URLSearchParams({ filter, page: String(page), ...(dq ? { q: dq } : {}) })}`;
  const { data, error, mutate } = useApi<LearnerList>(key, { keepPreviousData: true });
  const [busy, setBusy] = useState<string | null>(null);
  const setRole = async (id: string, role: "student" | "admin") => {
    setBusy(id);
    try {
      await api(`/api/admin/learners/${encodeURIComponent(id)}`, { method: "PUT", body: { role } });
      toast(role === "admin" ? "Now an admin" : "Admin access removed", { icon: "check" });
      mutate();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(null);
    }
  };
  const FILTERS: [typeof filter, string][] = [["all", "Everyone"], ["plus", "Plus"], ["admins", "Admins"], ["not_onboarded", "Didn't finish setup"]];
  return (
    <div>
      <AdminTitle title="Learners" sub="Everyone with an account. Admin access lets someone edit content and see this panel, so give it sparingly." />
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">Search learners</span>
          <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Name, email, username or phone"
            className="min-h-11 w-full rounded-full bg-white pr-4 pl-11 text-[15px] ring-1 ring-night/10 outline-none focus:ring-2 focus:ring-night"
          />
        </label>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {FILTERS.map(([f, label]) => (
            <Chip
              key={f}
              on={filter === f}
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
            >
              {label}
            </Chip>
          ))}
        </div>
      </div>
      {error && !data ? (
        <div className="mt-6">
          <LoadError error={error} retry={() => mutate()} compact />
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-[24px] bg-white ring-1 ring-night/[0.06]">
          <table className="w-full min-w-[820px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-night/10 text-mute">
                <th className="px-4 py-3 font-semibold">Learner</th>
                <th className="px-4 py-3 font-semibold">Accent</th>
                <th className="px-4 py-3 text-right font-semibold">Lessons</th>
                <th className="px-4 py-3 font-semibold">Last active</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 text-right font-semibold">Access</th>
              </tr>
            </thead>
            <tbody>
              {data?.learners.map((u) => (
                <tr key={u.id} className="border-b border-night/[0.05] last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2 font-semibold">
                      {u.name || "(no name)"}
                      {u.plus && (
                        <Tag tone="aura" icon="crown">
                          Plus
                        </Tag>
                      )}
                    </span>
                    <span className="block text-[13px] text-mute">{[u.handle && `@${u.handle}`, u.email, u.phone].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    {u.accent ? (
                      <span className="inline-flex items-center gap-1.5">
                        <AccentBadge id={u.accent} size={18} /> {ACCENTS[u.accent].name}
                      </span>
                    ) : (
                      <span className="text-mute">Not set up</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular">{u.lessons}</td>
                  <td className="px-4 py-2.5 text-mute">{u.lastActive ? date(`${u.lastActive}T00:00:00+05:30`) : "Never"}</td>
                  <td className="px-4 py-2.5 text-mute">{date(u.joined)}</td>
                  <td className="px-4 py-2.5 text-right">
                    {u.role === "admin" ? (
                      <span className="inline-flex items-center gap-2">
                        <Tag tone="night">Admin</Tag>
                        {u.id !== signedIn?.user.id && (
                          <Button size="sm" variant="ghost" disabled={busy === u.id} onClick={() => setRole(u.id, "student")}>
                            Remove
                          </Button>
                        )}
                      </span>
                    ) : (
                      <Button size="sm" variant="soft" disabled={busy === u.id} onClick={() => setRole(u.id, "admin")}>
                        Make admin
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {data && data.learners.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-mute">
                    No one matches.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {data && (
        <div className="flex items-center justify-between">
          <p className="mt-4 text-sm text-mute">{data.total.toLocaleString("en-IN")} accounts</p>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
      <p className="mt-6 text-[13px] text-mute">People listed in ADMIN_EMAILS (with a verified email) are admins even if this says otherwise.</p>
    </div>
  );
}

/* ── Payments ─────────────────────────────────────────────────────── */

const STATUS_TONE: Record<string, "good" | "mist" | "bad" | "warn"> = { paid: "good", created: "mist", failed: "bad", refunded: "warn" };

export function Payments() {
  const [status, setStatus] = useState<"all" | "paid" | "created" | "failed">("paid");
  const [page, setPage] = useState(1);
  const { data, error, mutate } = useApi<OrderList>(`/api/admin/payments?status=${status}&page=${page}`, { keepPreviousData: true });
  return (
    <div>
      <AdminTitle title="Payments" sub="Plus purchases through Razorpay. Records stay even when an account is deleted, as tax rules require." />
      <Loadable data={data} error={error} retry={() => mutate()}>
        {(d) => (
          <>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(
                [
                  ["Last 30 days", rupees(d.totals.month)],
                  ["All time", rupees(d.totals.revenue)],
                  ["Paid orders", d.totals.paid.toLocaleString("en-IN")],
                  ["Checkouts started", d.totals.orders.toLocaleString("en-IN")],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-[20px] bg-white p-4 ring-1 ring-night/[0.06]">
                  <dt className="text-[13px] font-semibold text-mute">{k}</dt>
                  <dd className="display-tight mt-1 text-[28px] tabular">{v}</dd>
                </div>
              ))}
            </dl>
            <div role="group" aria-label="Status" className="mt-5 flex flex-wrap gap-2">
              {(["paid", "created", "failed", "all"] as const).map((s) => (
                <Chip
                  key={s}
                  on={status === s}
                  aria-pressed={status === s}
                  onClick={() => {
                    setStatus(s);
                    setPage(1);
                  }}
                >
                  {s === "created" ? "Not completed" : s === "all" ? "All" : s[0].toUpperCase() + s.slice(1)}
                </Chip>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto rounded-[24px] bg-white ring-1 ring-night/[0.06]">
              <table className="w-full min-w-[760px] text-left text-[14px]">
                <thead>
                  <tr className="border-b border-night/10 text-mute">
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Who</th>
                    <th className="px-4 py-3 font-semibold">What</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Razorpay ids</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {d.orders.map((o) => (
                    <tr key={o.id} className="border-b border-night/[0.05] last:border-0">
                      <td className="px-4 py-2.5 whitespace-nowrap">{date(o.paidAt ?? o.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        <span className="block font-semibold">{o.name || (o.userId ? "(no name)" : "Deleted account")}</span>
                        {o.email && <span className="block text-[13px] text-mute">{o.email}</span>}
                      </td>
                      <td className="px-4 py-2.5">{o.product}</td>
                      <td className="px-4 py-2.5">
                        <Tag tone={STATUS_TONE[o.status] ?? "mist"}>{o.status === "created" ? "Not completed" : o.status}</Tag>
                        {o.method && <span className="ml-2 text-[13px] text-mute capitalize">{o.method}</span>}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-mute">
                        {o.id}
                        {o.paymentId && <span className="block">{o.paymentId}</span>}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular">{rupees(o.rupees)}</td>
                    </tr>
                  ))}
                  {d.orders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-mute">
                        No payments here yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pager page={d.page} pages={d.pages} onPage={setPage} />
            <p className="mt-6 text-[13px] text-mute">Refunds are made in the Razorpay dashboard. A refunded payment doesn&apos;t switch off Plus by itself.</p>
          </>
        )}
      </Loadable>
    </div>
  );
}

/* ── Messages ─────────────────────────────────────────────────────── */

export function Messages() {
  const [open, setOpen] = useState<"open" | "handled" | "all">("open");
  const { data, error, mutate } = useApi<MessageList>(`/api/admin/messages?open=${open}`, { keepPreviousData: true });
  const mark = async (id: string, handled: boolean) => {
    try {
      await api(`/api/admin/messages/${id}`, { method: "PUT", body: { handled } });
      mutate();
    } catch (e) {
      toast(errorText(e));
    }
  };
  return (
    <div>
      <AdminTitle title="Messages" sub="What people sent through the contact form. Reply by email, then mark it handled." />
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {(["open", "handled", "all"] as const).map((s) => (
          <Chip key={s} on={open === s} aria-pressed={open === s} onClick={() => setOpen(s)}>
            {s === "open" ? "To do" : s === "handled" ? "Handled" : "All"}
          </Chip>
        ))}
      </div>
      <div className="mt-5">
        <Loadable data={data} error={error} retry={() => mutate()}>
          {(d) =>
            d.messages.length === 0 ? (
              <Panel>
                <p className="py-6 text-center text-mute">{open === "open" ? "Inbox zero. Nothing waiting." : "No messages here."}</p>
              </Panel>
            ) : (
              <ul className="flex flex-col gap-3">
                {d.messages.map((m) => {
                  const mail = /@/.test(m.contact) ? `mailto:${m.contact}?subject=${encodeURIComponent(`Re: ${m.topic}`)}` : null;
                  return (
                    <li key={m.id} className={`rounded-[24px] p-5 ring-1 ${m.handledAt ? "bg-white/60 ring-night/[0.05]" : "bg-white ring-night/[0.08]"}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">
                            {m.name} <span className="font-normal text-mute">· {m.contact}</span>
                          </p>
                          <p className="text-[13px] text-mute">
                            {m.topic} · {ago(m.createdAt)}{m.userId ? " · has an account" : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {mail && (
                            <a href={mail} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-night/[0.06] px-3 text-[13px] font-semibold hover:bg-night/[0.1]">
                              <Icon name="mail" size={15} /> Reply
                            </a>
                          )}
                          <Button size="sm" variant={m.handledAt ? "ghost" : "soft"} icon={m.handledAt ? "replay" : "check"} onClick={() => mark(m.id, !m.handledAt)}>
                            {m.handledAt ? "Reopen" : "Mark handled"}
                          </Button>
                        </div>
                      </div>
                      <p className="mt-3 text-[15px] whitespace-pre-wrap">{m.message}</p>
                    </li>
                  );
                })}
              </ul>
            )
          }
        </Loadable>
      </div>
    </div>
  );
}
