/**
 * Runs the app's own API route handlers (every route.ts under src/app/api) inside the page. The screens
 * still call fetch("/api/..."), and install() points those calls here instead of at a server.
 */
import { routes } from "./api-routes.generated";

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: Request, ctx: Ctx) => Promise<Response> | Response;
type RouteModule = Partial<Record<"GET" | "POST" | "PUT" | "PATCH" | "DELETE", Handler>>;

const BASE = "https://curryaf.local";

const compiled = routes.map((r) => {
  const names: string[] = [];
  const re = new RegExp(
    "^" + r.pattern.replace(/\[([^\]]+)\]/g, (_m, n: string) => (names.push(n), "([^/]+)")) + "/?$",
  );
  return { ...r, re, names, mod: r.mod as RouteModule };
});

/** Handles one API request, like the server would. */
export async function dispatch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = new URL(path, BASE);
  const method = (init.method ?? "GET").toUpperCase() as keyof RouteModule;
  for (const r of compiled) {
    const m = r.re.exec(url.pathname);
    if (!m) continue;
    const handler = r.mod[method];
    if (!handler) return Response.json({ error: "method_not_allowed", message: "Not allowed." }, { status: 405 });
    const params = Object.fromEntries(r.names.map((n, i) => [n, m[i + 1]]));
    const req = new Request(url, { method, headers: init.headers, body: method === "GET" ? undefined : init.body });
    return handler(req, { params: Promise.resolve(params) });
  }
  return Response.json({ error: "not_found", message: "That isn't available in this preview." }, { status: 404 });
}

/** Sends this page's /api requests (fetch and sendBeacon) to dispatch() once `ready` resolves. */
export function install(ready: Promise<unknown>) {
  const original = window.fetch.bind(window);
  const isApi = (u: string) => u.startsWith("/api/") || u.startsWith(`${location.origin}/api/`);
  const pathOf = (u: string) => (u.startsWith("/") ? u : u.slice(location.origin.length));
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!isApi(u)) return original(input, init);
    await ready;
    return dispatch(pathOf(u), init);
  };
  navigator.sendBeacon = (u: string | URL, data?: BodyInit | null) => {
    const s = String(u);
    if (!isApi(s)) return false;
    void ready.then(() => dispatch(pathOf(s), { method: "POST", body: data ?? undefined })).catch(() => undefined);
    return true;
  };
}
