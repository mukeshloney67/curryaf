"use client";

/** Sending analytics events to our own API. Never blocks the page and never throws. */

const ANON_KEY = "curryaf:anon";

function anon() {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export type EventName =
  | "page_view" | "sign_up" | "lesson_start" | "practice_done" | "speech_try" | "challenge_done" | "review_done" | "checkout_start";

export function track(name: EventName, props?: Record<string, string | number | boolean>) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ name, path: document.documentElement.dataset.route ?? window.location.pathname, anon: anon(), props });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {}
  fetch("/api/events", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => undefined);
}
