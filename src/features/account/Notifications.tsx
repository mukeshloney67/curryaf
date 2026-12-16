"use client";

import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, Chip } from "@/design/ui";
import { KineticText } from "@/design/kinetic";
import { api, errorText, refresh, useApi } from "@/lib/api";
import { useLearner, useSaveLearner } from "@/lib/session";
import type { NotificationItem } from "@/lib/types";
import { NotificationList } from "../app/AppShell";
import { Loadable } from "../app/Loadable";

const WEEK = 7 * 86_400_000;

export function Notifications() {
  const { learner } = useLearner();
  const save = useSaveLearner();
  const { data, error, mutate } = useApi<{ notifications: NotificationItem[] }>("/api/notifications");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);
  const all = data?.notifications ?? [];
  const unread = all.filter((n) => !n.read).length;

  const markRead = async () => {
    setBusy(true);
    try {
      await api("/api/notifications", { method: "POST" });
      await mutate();
      refresh("/api/me");
      toast("All caught up", { icon: "check", tone: "good" });
    } catch (e) {
      toast(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell-wide pt-6 sm:pt-10 [&>*]:max-w-[880px]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText as="h1" trigger="mount" pace="title" text="Notifications" className="display text-[clamp(36px,8.5vw,80px)]" />
          <p className="mt-2 text-[17px] text-night/75">Streak nudges, league news and new things to practise.</p>
        </div>
        {unread > 0 && (
          <Button variant="soft" icon="check" onClick={markRead} disabled={busy}>
            Mark all as read
          </Button>
        )}
      </div>

      {!learner.prefs.reminders && (
        <div className="mt-6 flex flex-col gap-3 rounded-[24px] bg-flame-tint p-5 sm:flex-row sm:items-center">
          <Icon name="flame" size={26} className="text-flame" />
          <p className="flex-1 text-[15px] text-[#a83f00]">Daily reminders are off. One nudge a day helps keep your streak alive.</p>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              save({ prefs: { reminders: true } })
                .then(() => toast("Reminders on", { icon: "bell", tone: "good" }))
                .catch((e) => toast(errorText(e)))
            }
          >
            Turn on reminders
          </Button>
        </div>
      )}

      <Loadable data={data} error={error} retry={() => mutate()} skeleton={<div className="mt-6 h-64 animate-pulse rounded-[28px] bg-night/[0.05]" />}>
        {() => {
          const shown = filter === "unread" ? all.filter((n) => !n.read) : all;
          const cut = Date.now() - WEEK;
          const recent = shown.filter((n) => Date.parse(n.at) >= cut);
          const older = shown.filter((n) => Date.parse(n.at) < cut);
          const nothing = shown.length === 0;
          return (
            <>
              {all.length > 0 && (
                <div role="group" aria-label="Filter notifications" className="mt-6 flex gap-2">
                  <Chip on={filter === "all"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                    All
                  </Chip>
                  <Chip on={filter === "unread"} aria-pressed={filter === "unread"} onClick={() => setFilter("unread")}>
                    Unread {unread ? <span className="tabular opacity-60">{unread}</span> : null}
                  </Chip>
                </div>
              )}
              {nothing ? (
                <div className="mt-6 flex flex-col items-center gap-3 rounded-[32px] bg-white px-6 py-14 text-center ring-1 ring-night/[0.06]">
                  <Mascot size={100} mood="calm" />
                  <h2 className="display-tight text-[30px]">{all.length ? "You're all caught up" : "Nothing yet"}</h2>
                  <p className="max-w-[40ch] text-night/75">{all.length ? "No unread notifications." : "Badges, league news and reminders will show up here."}</p>
                  <Link href="/settings#reminders" className="mt-1 inline-flex min-h-10 items-center text-[15px] font-semibold underline decoration-2 underline-offset-4">
                    Reminder settings
                  </Link>
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-5">
                  {recent.length > 0 && (
                    <section aria-labelledby="recent-h" className="rounded-[28px] bg-white p-3 ring-1 ring-night/[0.06]">
                      <h2 id="recent-h" className="px-3 pt-2 pb-1 text-sm font-semibold text-mute">
                        This week
                      </h2>
                      <NotificationList list={recent} />
                    </section>
                  )}
                  {older.length > 0 && (
                    <section aria-labelledby="older-h" className="rounded-[28px] bg-white p-3 ring-1 ring-night/[0.06]">
                      <h2 id="older-h" className="px-3 pt-2 pb-1 text-sm font-semibold text-mute">
                        Earlier
                      </h2>
                      <NotificationList list={older} />
                    </section>
                  )}
                </div>
              )}
            </>
          );
        }}
      </Loadable>
    </div>
  );
}
