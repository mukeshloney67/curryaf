/**
 * The local edition's entry: loads the database engine, opens the in-browser database, points the
 * app's /api calls at the real route handlers, then renders the same screens as the hosted app.
 */
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { SiteProviders } from "@/lib/providers";
import { install } from "./api";
import { bootDatabase } from "./backend";
import { resetDatabase } from "./db";
import { setToken } from "./session-store";
import { usePathname, useSearchParams } from "./shims/next-navigation";
import { screenFor } from "./routes";

const $ = (id: string) => document.getElementById(id);
const say = (text: string) => {
  const el = $("boot-step");
  if (el) el.textContent = text;
};

/** Fetches a file of the engine, reporting progress across all of them. */
async function download(files: string[]) {
  const got = new Map<string, number>();
  const show = () => say(`Downloading the database engine: ${(([...got.values()].reduce((a, b) => a + b, 0)) / 1_048_576).toFixed(1)} of about 15 MB`);
  return Promise.all(
    files.map(async (f) => {
      const res = await fetch(new URL(`./${f}`, import.meta.url));
      if (!res.ok || !res.body) throw new Error(`Couldn't load ${f} (${res.status}).`);
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got.set(f, (got.get(f) ?? 0) + value.length);
        show();
      }
      return new Blob(chunks as BlobPart[]).arrayBuffer();
    }),
  );
}

function PreviewBar({ persisted }: { persisted: boolean }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const wipe = async () => {
    setBusy(true);
    await resetDatabase();
    setToken(null);
    try {
      sessionStorage.clear();
    } catch {}
    window.location.hash = "#/";
    window.location.reload();
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-night px-4 py-1.5 text-center text-[13px] text-white/80">
      <span>
        Preview running entirely in your browser.{" "}
        {persisted ? "Your account and progress are saved here, on this device only." : "This browser won't let it save, so progress resets when you close the page."}
      </span>
      {ask ? (
        <span className="inline-flex items-center gap-2">
          <span className="font-semibold text-white">Erase everything saved here?</span>
          <button type="button" onClick={wipe} disabled={busy} className="min-h-8 rounded-full bg-bad px-3 font-semibold text-white">
            {busy ? "Erasing…" : "Erase"}
          </button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-8 rounded-full px-3 font-semibold text-white underline-offset-2 hover:underline">
            Keep it
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setAsk(true)} className="min-h-8 rounded-full px-2 font-semibold text-white underline underline-offset-2">
          Start over
        </button>
      )}
    </div>
  );
}

function App({ persisted }: { persisted: boolean }) {
  const path = usePathname();
  const q = useSearchParams();
  return (
    <div className="site-root">
      <a href="#main" onClick={(e) => (e.preventDefault(), $("main")?.focus())} className="sr-only z-[100] rounded-full bg-night px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <PreviewBar persisted={persisted} />
      <SiteProviders>{screenFor(path, q)}</SiteProviders>
    </div>
  );
}

async function start() {
  let resolveReady: (v?: unknown) => void = () => undefined;
  const ready = new Promise((r) => (resolveReady = r));
  install(ready);
  try {
    const [pg, initdb, data] = await download(["pglite.wasm", "initdb.wasm", "pglite.data"]);
    say("Starting the database");
    const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(pg), WebAssembly.compile(initdb)]);
    const { persisted } = await bootDatabase({
      dataDir: "idb://curryaf-local",
      engine: { pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([data]) },
      onStep: say,
    });
    resolveReady();
    $("boot")?.remove();
    createRoot($("root")!).render(<App persisted={persisted} />);
  } catch (e) {
    console.error(e);
    const box = $("boot");
    if (box) {
      box.dataset.state = "error";
      say(
        e instanceof WebAssembly.CompileError || /wasm|WebAssembly|unsafe-eval/i.test(String(e))
          ? "This browser blocked the database engine (WebAssembly), so the preview can't start here. Try Chrome, Edge, Safari or Firefox on a computer."
          : `The preview couldn't start: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
}

void start();
