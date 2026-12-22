"use client";

/**
 * The signed-in learner, as every screen sees them, and the content library. Inside the app
 * (behind AppGate) both are always loaded, so `useLearner()` and `useContent()` never return
 * nothing.
 */
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { AccentId } from "@/design/accents";
import { toast } from "@/design/overlay";
import { api, errorText, forgetAll, refresh, refreshAll, useApi } from "./api";
import { authClient } from "./auth-client";
import { hardGo } from "./nav";
import type { Content, LearnerInfo, Me, SignedInMe } from "./types";

/* ── Who is signed in ─────────────────────────────────────────────── */

export function useMe() {
  const { data, isLoading, mutate, error } = useApi<Me>("/api/me", { revalidateOnFocus: true, dedupingInterval: 5000 });
  const signedIn = data?.signedIn === true ? (data as SignedInMe) : null;
  return { me: data, signedIn, learner: signedIn?.learner ?? null, loading: isLoading && !data, error, mutate };
}

type Ctx = { me: SignedInMe; learner: LearnerInfo; content: Content };
const AppCtx = createContext<Ctx | null>(null);

export function AppData({ value, children }: { value: Ctx; children: ReactNode }) {
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useLearner/useContent need AppGate around them.");
  return c;
}

/** The signed-in, onboarded learner. Only inside the app. */
export const useLearner = () => {
  const { me, learner } = useApp();
  return { me, learner, user: me.user, plan: me.plan, glance: me.glance!, isPlus: me.plan.tier === "plus" };
};

/** The published content library. Only inside the app. */
export const useContent = () => useApp().content;

/** The library outside the app (e.g. public pages), or undefined while it loads. */
export const useContentData = () => useApi<Content>("/api/content", { revalidateIfStale: false, dedupingInterval: 60_000 }).data;

/* ── Changes ──────────────────────────────────────────────────────── */

type Patch = Partial<Omit<LearnerInfo, "prefs" | "joined">> & { name?: string; prefs?: Partial<LearnerInfo["prefs"]> };

/** Saves profile or settings changes, then refreshes everything that shows them. Throws a readable message. */
export function useSaveLearner() {
  const { mutate } = useMe();
  return useCallback(
    async (patch: Patch) => {
      const next = await api<Me>("/api/me", { method: "PATCH", body: patch });
      await mutate(next, { revalidate: false });
      refreshAll("/api/home");
      refreshAll("/api/journey");
      return next;
    },
    [mutate],
  );
}

/** Switches the learner's current accent (used by the accent bar and accent pickers). */
export function useSetAccent() {
  const save = useSaveLearner();
  const { learner } = useMe();
  return useCallback(
    async (accent: AccentId) => {
      if (!learner || learner.accent === accent) return;
      await save({ accent }).catch((e) => toast(errorText(e)));
    },
    [learner, save],
  );
}

/** Saved words: whether an item is saved, and a toggle that updates at once. */
export function useSaved() {
  const { learner } = useMe();
  const { data, mutate } = useApi<{ saved: { id: string }[] }>(learner ? "/api/saved" : null);
  const ids = useMemo(() => new Set((data?.saved ?? []).map((s) => s.id)), [data]);
  const toggle = useCallback(
    async (id: string, on?: boolean) => {
      const want = on ?? !ids.has(id);
      try {
        await api(`/api/saved/${encodeURIComponent(id)}`, { method: want ? "PUT" : "DELETE" });
        await mutate();
        toast(want ? "Saved to your words" : "Removed from saved words", { icon: "bookmark" });
      } catch (e) {
        toast(errorText(e));
      }
    },
    [ids, mutate],
  );
  return { isSaved: (id: string) => ids.has(id), toggle, count: ids.size, loaded: !!data };
}

/** Signs out, forgets everything cached for the old account, and goes to the landing page. */
export async function signOut() {
  await authClient.signOut().catch(() => undefined);
  await forgetAll();
  hardGo("/");
}

/** After something that changes progress: refresh the screens that show it. */
export function refreshProgress() {
  refresh("/api/me");
  refreshAll("/api/home");
  refreshAll("/api/journey");
  refreshAll("/api/progress");
  refreshAll("/api/practice");
  refreshAll("/api/review");
  refreshAll("/api/league");
  refreshAll("/api/badges");
  refreshAll("/api/notifications");
}
