"use client";

/**
 * Tiny browser-side store so buttons like "save" actually remember things.
 * Stands in for the database until accounts exist.
 */
import { useCallback, useState, useSyncExternalStore } from "react";

const PREFIX = "curryaf:";
const listeners = new Set<() => void>();
// Also kept in memory, so everything still works when storage is blocked (private windows).
const memory = new Map<string, string>();
const parsed = new Map<string, { raw: string; value: unknown }>();

function readRaw(key: string): string | null {
  const held = memory.get(key);
  if (held !== undefined) return held;
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function read<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (raw === null) return fallback;
  const hit = parsed.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  try {
    const value = JSON.parse(raw) as T;
    parsed.set(key, { raw, value });
    return value;
  } catch {
    return fallback;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    window.localStorage.setItem(PREFIX + key, raw);
  } catch {}
  emit();
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith(PREFIX)) memory.delete(e.key.slice(PREFIX.length));
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const never = () => () => {};

/** False on the server and while the page is hydrating; true once saved values can be read. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/** Reads a saved value once, for code that needs it as it was when the screen opened. */
export function readStored<T>(key: string, fallback: T): T {
  return typeof window === "undefined" ? fallback : read(key, fallback);
}

/** Like useState, but remembered in this browser and shared between components. */
export function useStored<T>(key: string, fallback: T) {
  const [initial] = useState(fallback);
  const value = useSyncExternalStore(subscribe, () => read(key, initial), () => initial);
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      write(key, typeof next === "function" ? (next as (prev: T) => T)(read(key, initial)) : next);
    },
    [key, initial],
  );
  return [value, set] as const;
}

function storedKeys() {
  const keys = new Set(memory.keys());
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(PREFIX)) keys.add(k.slice(PREFIX.length));
    }
  } catch {}
  return [...keys];
}

export function exportStored() {
  return Object.fromEntries(storedKeys().map((k) => [k, read<unknown>(k, null)]));
}

export function clearStored() {
  for (const k of storedKeys()) {
    try {
      window.localStorage.removeItem(PREFIX + k);
    } catch {}
  }
  memory.clear();
  parsed.clear();
  emit();
}
