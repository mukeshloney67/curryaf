"use client";

import { useSyncExternalStore } from "react";

/** False during server rendering and hydration, true after: for decisions that must match the server's first render. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
