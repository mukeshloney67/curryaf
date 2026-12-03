"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type Render = (query: { get(name: string): string | null }) => ReactNode;

function Reader({ render }: { render: Render }) {
  return render(useSearchParams());
}

/** Lets a page open on whatever the link asked for, e.g. /jk-gk?topic=pol. */
export function WithQuery({ children }: { children: Render }) {
  return (
    <Suspense fallback={children(new URLSearchParams())}>
      <Reader render={children} />
    </Suspense>
  );
}

/** Updates (or with null, removes) one ?name=value in the address bar without adding a history entry. */
export function setQuery(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  url.hash = "";
  window.history.replaceState(null, "", url);
}

/** Link to a practice set of the quiz. */
export const practiceHref = (topic: string, set?: "static") =>
  `/quiz?mode=practice&topic=${encodeURIComponent(topic)}${set ? `&set=${set}` : ""}`;
