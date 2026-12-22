/**
 * A Node check of the local edition's backend: the same bundle-time swaps as the browser build,
 * an in-memory PGlite, and the real API route handlers. Run with `npm run local:smoke`.
 */
import { authClient } from "@/lib/auth-client";
import { dispatch } from "./api";
import { bootDatabase } from "./backend";

process.env.AUTH_RATE_LIMIT = "off";

async function call(method: string, path: string, body?: unknown) {
  const r = await dispatch(path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: body === undefined ? undefined : { "content-type": "application/json" } });
  const text = await r.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: r.status, json: json as Record<string, unknown> };
}

const fails: string[] = [];
function check(label: string, ok: boolean, extra = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${extra ? `  (${extra})` : ""}`);
  if (!ok) fails.push(label);
}

const started = Date.now();
const opened = await bootDatabase({ onStep: (s) => console.log("·", s) });
console.log(`database ready in ${Date.now() - started}ms`, opened);

const pub = await call("GET", "/api/public");
check("public info", pub.status === 200, JSON.stringify(pub.json.auth));
check("signed-out me", (await call("GET", "/api/me")).json.signedIn === false);

const up = await authClient.signUp.email({ email: "asha@example.com", password: "correct-horse-42", name: "Asha" });
check("sign up", !up.error, up.error?.message);
const again = await authClient.signUp.email({ email: "asha@example.com", password: "correct-horse-42", name: "Asha" });
check("duplicate sign-up refused", again.error?.code === "USER_ALREADY_EXISTS");

const onboard = await call("POST", "/api/onboarding", { accent: "uk", exploreAll: false, goal: "confidence", level: "beginner", minutes: 10 });
check("onboarding", onboard.status === 200, String(onboard.status));
const home = await call("GET", "/api/home");
const next = (home.json.continue as { lesson: { id: string } } | null)?.lesson.id;
check("home", home.status === 200 && !!next, next);

const lesson = await call("GET", `/api/lessons/${next}`);
const steps = (lesson.json.steps as { t: string }[]) ?? [];
check("lesson detail", lesson.status === 200 && steps.length > 2, `${steps.length} steps`);
const results = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.t !== "intro" && s.t !== "card").map(({ i }) => ({ step: i, correct: true }));
const done = await call("POST", `/api/lessons/${next}/complete`, { results, seconds: 200 });
check("complete lesson", done.status === 200 && (done.json.aura as number) > 0, `aura ${done.json.aura}, stars ${done.json.stars}`);

for (const p of ["/api/progress", "/api/practice", "/api/league", "/api/badges", "/api/daily", "/api/review", "/api/notifications", "/api/journey/au", "/api/saved", "/api/content", "/api/me/payments"]) {
  const r = await call("GET", p);
  check(`GET ${p}`, r.status === 200, r.status === 200 ? "" : JSON.stringify(r.json));
}
const scenario = ((await call("GET", "/api/content")).json.scenarios as { id: string; locked?: boolean }[]).find((s) => !s.locked)!;
const chat = await call("POST", "/api/conversations", { scenarioId: scenario.id });
check("start conversation (scripted)", chat.status === 200 && chat.json.mode === "scripted");
const suggestion = (chat.json.suggestions as string[])[0];
const turn = await call("POST", `/api/conversations/${chat.json.id}/turn`, { text: suggestion });
check("conversation turn", turn.status === 200, (turn.json.note as { text: string })?.text);
const fb = await call("POST", "/api/speech/feedback", { accent: "uk", prompt: "Describe your weekend", transcript: "I was very tired but it was great", seconds: 12 });
check("free-talk feedback (basic)", fb.status === 200 && fb.json.by === "basic", JSON.stringify(fb.json.swaps));
const checkout = await call("POST", "/api/checkout/order", { product: "plus_month" });
check("checkout closed", checkout.status === 503);

for (const p of ["/api/admin/overview", "/api/admin/items?type=word", "/api/admin/units?accent=uk", "/api/admin/learners", "/api/admin/payments", "/api/admin/messages", "/api/admin/ai", "/api/admin/lessons/uk-1-2"]) {
  const r = await call("GET", p);
  check(`admin ${p}`, r.status === 200, r.status === 200 ? "" : JSON.stringify(r.json));
}
const bad = await call("PUT", "/api/admin/items/word%3Aknackered", { type: "word", accent: "uk", data: { word: "knackered" }, plus: false, published: true });
check("admin validation refuses bad item", bad.status === 422, String(bad.json.message).slice(0, 80));

await authClient.signOut();
check("signed out", (await call("GET", "/api/me")).json.signedIn === false);
const back = await authClient.signIn.email({ email: "asha@example.com", password: "correct-horse-42" });
check("log back in", !back.error);
const wrong = await authClient.signIn.email({ email: "asha@example.com", password: "nope-nope-nope" });
check("wrong password refused", !!wrong.error);

console.log(fails.length ? `\n${fails.length} FAILED: ${fails.join(", ")}` : "\nall good");
process.exit(fails.length ? 1 : 0);
