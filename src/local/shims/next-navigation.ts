/**
 * next/navigation for the local edition: a hash router. The app lives in one HTML file, so a
 * route like /practice/slang?item=x is kept as #/practice/slang?item=x. Same hooks, same names.
 */
import { useMemo, useSyncExternalStore } from "react";

type Loc = { path: string; search: string };

const LAST = "curryaf:route";

function read(): Loc {
  let h = window.location.hash.slice(1);
  if (!h.startsWith("/")) {
    try {
      h = sessionStorage.getItem(LAST) ?? "/";
    } catch {
      h = "/";
    }
  }
  const q = h.indexOf("?");
  return q < 0 ? { path: h || "/", search: "" } : { path: h.slice(0, q) || "/", search: h.slice(q + 1) };
}

let current = typeof window === "undefined" ? { path: "/", search: "" } : read();
const listeners = new Set<() => void>();

function emit() {
  const next = read();
  if (next.path === current.path && next.search === current.search) return;
  current = next;
  document.documentElement.dataset.route = current.path;
  try {
    sessionStorage.setItem(LAST, current.path + (current.search ? `?${current.search}` : ""));
  } catch {}
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  document.documentElement.dataset.route = current.path;
  window.addEventListener("hashchange", emit);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Goes to an app path such as "/settings#privacy" or "/play/uk-1-1". */
export function navigate(href: string, { replace = false } = {}) {
  const [target, anchor] = href.split("#");
  const route = target || current.path + (current.search ? `?${current.search}` : "");
  const hash = `#${route}`;
  if (replace) {
    history.replaceState(history.state, "", hash);
    emit();
  } else if (window.location.hash !== hash) {
    window.location.hash = hash;
  }
  // New screens start at the top, or at the section a link points to.
  requestAnimationFrame(() =>
    setTimeout(() => {
      const el = anchor ? document.getElementById(anchor) : null;
      if (el) el.scrollIntoView({ block: "start" });
      else if (!anchor) window.scrollTo(0, 0);
    }, 60),
  );
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => current.path, () => "/");
}

export function useSearchParams() {
  const search = useSyncExternalStore(subscribe, () => current.search, () => "");
  return useMemo(() => new URLSearchParams(search), [search]);
}

const router = {
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, { replace: true }),
  back: () => history.back(),
  forward: () => history.forward(),
  refresh: () => listeners.forEach((l) => l()),
  prefetch: () => undefined,
};

export function useRouter() {
  return router;
}

export function useParams() {
  return {};
}

export function notFound(): never {
  throw new Error("Not found");
}

export function redirect(href: string): never {
  navigate(href, { replace: true });
  throw new Error("Redirecting");
}
