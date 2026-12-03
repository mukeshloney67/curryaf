"use client";

/** Talking to our own API from the browser: one fetch helper and an SWR hook around it. */
import { useEffect, useState } from "react";
import useSWR, { mutate, type SWRConfiguration } from "swr";

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

type Init = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal };

export async function api<T>(path: string, init: Init = {}): Promise<T> {
  const hasBody = init.body !== undefined;
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (hasBody ? "POST" : "GET"),
      headers: hasBody ? { "content-type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
      signal: init.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "You seem to be offline. Check your connection and try again.", "offline");
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {}
  if (!res.ok) {
    const j = (json ?? {}) as { message?: string; error?: string };
    throw new ApiError(res.status, j.message ?? "Something went wrong. Try again.", j.error);
  }
  return json as T;
}

/** Reads from the API and keeps the answer fresh. Pass null to wait (e.g. until signed in). */
export function useApi<T>(path: string | null, config?: SWRConfiguration<T, ApiError>) {
  return useSWR<T, ApiError>(path, (p: string) => api<T>(p), { revalidateOnFocus: false, shouldRetryOnError: (e) => e.status >= 500, ...config });
}

/** Re-reads a path everywhere it is shown. */
export const refresh = (path: string) => mutate(path);

/** Re-reads every path that starts with this prefix. */
export const refreshAll = (prefix: string) => mutate((key) => typeof key === "string" && key.startsWith(prefix));

/** Drops everything fetched so far, for sign-out and account deletion, so nothing of the old account lingers. */
export const forgetAll = () => mutate(() => true, undefined, { revalidate: false });

export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

/** The value, once it has stopped changing for `ms`. For search boxes. */
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
