"use client";

import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/design/brand";
import { Icon } from "@/design/icons";
import { toast } from "@/design/overlay";
import { Button, Chip, DemoTag } from "@/design/ui";
import { NOTIFICATIONS, OLDER_NOTIFICATIONS } from "@/mock/learning";
import { setPrefs, setProto, useProto } from "@/prototype/store";
import { NotificationList } from "../app/AppShell";
import { KineticText } from "@/design/kinetic";

export function Notifications() {
  const s = useProto();
  const empty = s.fresh || s.sim.empty;
  const unread = !s.readNotifications;
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const recent = filter === "unread" ? (unread ? NOTIFICATIONS.slice(0, 2) : []) : NOTIFICATIONS;
  const older = filter === "unread" ? [] : OLDER_NOTIFICATIONS;
  const nothing = empty || (recent.length === 0 && older.length === 0);

  return (
    <div className="shell-wide pt-6 sm:pt-10 [&>*]:max-w-[880px]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <KineticText as="h1" trigger="mount" pace="title" text="Notifications" className="display text-[clamp(36px,8.5vw,80px)]" />
          <p className="mt-2 text-[17px] text-night/75">Streak nudges, league news and new things to practise.</p>
        </div>
        {!empty && unread && (
          <Button
            variant="soft"
            icon="check"
            onClick={() => {
              setProto({ readNotifications: true });
              toast("All caught up", { icon: "check", tone: "good" });
            }}
          >
            Mark all as read
          </Button>
        )}
      </div>

      {!s.prefs.reminders && (
        <div className="mt-6 flex flex-col gap-3 rounded-[24px] bg-flame-tint p-5 sm:flex-row sm:items-center">
          <Icon name="flame" size={26} className="text-flame" />
          <p className="flex-1 text-[15px] text-[#a83f00]">Daily reminders are off. One nudge a day helps keep your streak alive.</p>
          <Button variant="primary" size="sm" onClick={() => setPrefs({ reminders: true })}>
            Turn on reminders
          </Button>
        </div>
      )}

      {!empty && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <div role="group" aria-label="Filter notifications" className="flex gap-2">
            <Chip on={filter === "all"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              All
            </Chip>
            <Chip on={filter === "unread"} aria-pressed={filter === "unread"} onClick={() => setFilter("unread")}>
              Unread {unread ? <span className="tabular opacity-60">2</span> : null}
            </Chip>
          </div>
          <DemoTag />
        </div>
      )}

      {nothing ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-[32px] bg-white px-6 py-14 text-center ring-1 ring-night/[0.06]">
          <Mascot size={100} mood="calm" />
          <h2 className="display-tight text-[30px]">{empty ? "Nothing yet" : "You're all caught up"}</h2>
          <p className="max-w-[40ch] text-night/75">{empty ? "Reminders, badges and league news will show up here." : "No unread notifications."}</p>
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
              <NotificationList list={recent} unread={unread} />
            </section>
          )}
          {older.length > 0 && (
            <section aria-labelledby="older-h" className="rounded-[28px] bg-white p-3 ring-1 ring-night/[0.06]">
              <h2 id="older-h" className="px-3 pt-2 pb-1 text-sm font-semibold text-mute">
                Earlier
              </h2>
              <NotificationList list={older} unread={false} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
