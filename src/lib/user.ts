"use client";

/**
 * The signed-in student, as every screen sees them: profile, preferences, plan, saved questions
 * and notes marked learned. All of it lives on the server; these hooks read and change it.
 */
import { useCallback, useMemo } from "react";
import { api, errorText, useApi } from "./api";
import { toast } from "@/components/toast";
import type { Me, PublicInfo, SignedInMe } from "./types";

/* ── Who is signed in ─────────────────────────────────────────────── */

export function useMe() {
  const { data, isLoading, mutate, error } = useApi<Me>("/api/me");
  const signedIn = data?.signedIn === true ? (data as SignedInMe) : null;
  return { me: data, signedIn, profile: signedIn?.profile ?? null, loading: isLoading && !data, error, mutate };
}

/* ── Profile ───────────────────────────────────────────────────────── */

export type Profile = {
  name: string; username: string; avatar: string; district: string; exam: string; goal: string;
  /** Ten digits, or "" when the account has no phone. */
  phone: string;
  google: boolean;
  email: string | null;
};

/** Shown for the split second before the real profile arrives. */
export const EMPTY_PROFILE: Profile = { name: "", username: "", avatar: "#FF8AD1", district: "", exam: "", goal: "serious", phone: "", google: false, email: null };

const toProfile = (m: SignedInMe | null): Profile =>
  m
    ? {
        name: m.user.name, username: m.profile?.username ?? "", avatar: m.profile?.avatar ?? "#FF8AD1", district: m.profile?.district ?? "",
        exam: m.profile?.exam ?? "", goal: m.profile?.goal ?? "serious", phone: m.user.phone ?? "", google: m.user.google, email: m.user.email,
      }
    : EMPTY_PROFILE;

type Patch = Partial<Pick<Profile, "name" | "username" | "avatar" | "district" | "exam" | "goal">> & { prefs?: Prefs };

/** Saves profile changes on the server, then updates every screen. Throws with a readable message. */
export function useSaveProfile() {
  const { mutate } = useMe();
  return useCallback(async (patch: Patch) => {
    const next = await api<Me>("/api/me", { method: "PATCH", body: patch });
    await mutate(next, { revalidate: false });
    return next;
  }, [mutate]);
}

/** [profile, save]. `save` takes the whole profile (or an updater) and sends only what changed. */
export function useProfile() {
  const { signedIn } = useMe();
  const save = useSaveProfile();
  const profile = toProfile(signedIn);
  const set = useCallback(async (next: Profile | ((p: Profile) => Profile)) => {
    const value = typeof next === "function" ? next(profile) : next;
    const patch: Patch = {};
    for (const k of ["name", "username", "avatar", "district", "exam", "goal"] as const) if (value[k] !== profile[k]) patch[k] = value[k];
    if (!Object.keys(patch).length) return;
    try {
      await save(patch);
    } catch (e) {
      toast(errorText(e));
      throw e;
    }
  }, [profile, save]);
  return [profile, set] as const;
}

export const maskPhone = (digits: string) => (digits ? `+91 ••••• •${digits.slice(-4)}` : "no phone yet");

export const initialOf = (name: string) => (name.trim()[0] ?? "·").toUpperCase();

/* ── Preferences ───────────────────────────────────────────────────── */

export type Pref = "drop" | "streak" | "league" | "calm" | "lite" | "sound";
export type Prefs = Record<Pref, boolean> & { time: string };

export const DEFAULT_PREFS: Prefs = { drop: true, streak: true, league: false, calm: false, lite: false, sound: true, time: "7:00 AM" };

/** [prefs, save]. Saves at once and shows the change before the server answers. Signed out, the defaults apply and saving does nothing. */
export function usePrefs() {
  const { signedIn, mutate } = useMe();
  const saved = signedIn?.profile?.prefs;
  const prefs: Prefs = useMemo(() => (saved ? { ...DEFAULT_PREFS, ...saved } : DEFAULT_PREFS), [saved]);
  const set = useCallback(async (next: Prefs | ((p: Prefs) => Prefs)) => {
    if (!signedIn?.profile) return;
    const value = typeof next === "function" ? next(prefs) : next;
    const optimistic: Me = { ...signedIn, profile: { ...signedIn.profile, prefs: value } };
    try {
      await mutate(() => api<Me>("/api/me", { method: "PATCH", body: { prefs: value } }), { optimisticData: optimistic, rollbackOnError: true, revalidate: false });
    } catch (e) {
      toast(errorText(e));
    }
  }, [signedIn, prefs, mutate]);
  return [prefs, set] as const;
}

/* ── Plan ──────────────────────────────────────────────────────────── */

export type Plan = { tier: "free" | "pro" | "pack"; billing?: string; exam?: string; packs?: { exam: string; until: string }[]; since?: string; until?: string };

export const FREE_PLAN: Plan = { tier: "free" };

/** The plan on the account. Changing it goes through checkout. */
export function usePlan() {
  const { signedIn } = useMe();
  return [(signedIn?.plan as Plan | undefined) ?? FREE_PLAN] as const;
}

export const planName = (p: Plan) =>
  p.tier === "pro" ? "Pro" : p.tier === "pack" ? ((p.packs?.length ?? 0) > 1 ? `${p.packs!.length} exam packs` : `${p.exam} pack`) : "Free";

/** The running pack for one exam, if the student has it. */
export const packFor = (p: Plan, exam: string) => p.packs?.find((x) => x.exam === exam);

/** Whether a Pro-only mock is open to this plan. `exam` is the mock's exam, or "Any". */
export const unlocks = (p: Plan, exam: string) => p.tier === "pro" || (p.tier === "pack" && (exam === "Any" || !!packFor(p, exam)));

/* ── Notes marked as learned ───────────────────────────────────────── */

/** Which topic notes the student has marked as learned, by page address. */
export function useLearned() {
  const { signedIn } = useMe();
  const { data, mutate } = useApi<{ hrefs: string[] }>(signedIn ? "/api/notes/learned" : null);
  const set = new Set(data?.hrefs ?? []);
  const isLearned = (href: string) => set.has(href);
  const setLearned = async (href: string, on: boolean) => {
    if (!signedIn) {
      toast("sign in to keep track of what you've learned.", { label: "Sign in", href: "/signup" });
      return;
    }
    const hrefs = on ? [...set, href] : [...set].filter((h) => h !== href);
    await mutate(
      async () => {
        await api("/api/notes/learned", { method: "PUT", body: { href, on } });
        return { hrefs };
      },
      { optimisticData: { hrefs }, rollbackOnError: true, revalidate: false },
    ).catch((e) => toast(errorText(e)));
  };
  return { isLearned, setLearned, signedIn: !!signedIn };
}

/* ── Saved questions ───────────────────────────────────────────────── */

/** Which questions are bookmarked. */
export function useBookmarks() {
  const { profile } = useMe();
  const { data, mutate } = useApi<{ ids: string[] }>(profile ? "/api/bookmarks?ids=1" : null);
  const ids = new Set(data?.ids ?? []);
  const isSaved = (id: number | string) => ids.has(String(id));
  const setSaved = async (id: number | string, saved: boolean) => {
    if (!profile) {
      toast("sign in to save questions.", { label: "Sign in", href: "/signup" });
      return;
    }
    const key = String(id);
    const next = saved ? [...ids, key] : [...ids].filter((x) => x !== key);
    await mutate(
      async () => {
        await api(`/api/bookmarks/${encodeURIComponent(key)}`, { method: saved ? "PUT" : "DELETE" });
        return { ids: next };
      },
      { optimisticData: { ids: next }, rollbackOnError: true, revalidate: false },
    ).catch((e) => toast(errorText(e)));
  };
  return { isSaved, setSaved, savedCount: ids.size };
}

/* ── Reported questions ────────────────────────────────────────────── */

/** Which questions this student has reported (still open), with report and take-back. */
export function useReports() {
  const { profile } = useMe();
  const { data, mutate } = useApi<{ ids: string[] }>(profile ? "/api/reports" : null);
  const ids = new Set(data?.ids ?? []);
  const isReported = (id: string) => ids.has(id);
  const setReported = async (id: string, on: boolean) => {
    if (!profile) {
      toast("sign in to report questions.", { label: "Sign in", href: "/signup" });
      return;
    }
    const next = on ? [...ids, id] : [...ids].filter((x) => x !== id);
    await mutate(
      async () => {
        if (on) await api("/api/reports", { body: { questionId: id } });
        else await api(`/api/reports?questionId=${encodeURIComponent(id)}`, { method: "DELETE" });
        return { ids: next };
      },
      { optimisticData: { ids: next }, rollbackOnError: true, revalidate: false },
    ).catch((e) => toast(errorText(e)));
  };
  return { isReported, setReported };
}

/* ── Site-wide facts ───────────────────────────────────────────────── */

/** Counts, exam list, prices, free-plan limits and sign-in options. Cached for the session. */
export function usePublic() {
  return useApi<PublicInfo>("/api/public", { revalidateIfStale: false }).data;
}

/** "₹149", or a dash when the price isn't set on the server yet. */
export const priceText = (n: number | null | undefined) => (n ? `₹${n.toLocaleString("en-IN")}` : "₹—");
