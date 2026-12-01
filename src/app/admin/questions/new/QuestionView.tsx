"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Accent, FIELD, Icon, LABEL, Lede, MAIN, PILL, Title } from "@/components/admin";
import { toast } from "@/components/toast";
import { Check } from "@/components/ui";
import { IMPORT_CARDS, IMPORT_FILE, QUEUE, SUBJECT_NAMES, UNREAD, type AdminQuestion, type Difficulty, type SubjectName } from "@/data/admin";
import { importOrigin, plain, upsert, useAdmin } from "@/lib/admin";
import { WithQuery } from "@/lib/query";
import { useHydrated } from "@/lib/store";

const L = ["A", "B", "C", "D"];
const AREA = "w-full resize-y rounded-[14px] border-[2.5px] border-ink bg-white px-3.5 py-3 text-base leading-normal font-semibold tracking-normal text-ink focus:outline-3 focus:outline-offset-2 focus:outline-electric";
const PANEL = "flex flex-col gap-4 rounded-3xl border-[2.5px] border-ink bg-white p-5";
const PANEL_TITLE = "font-display text-2xl font-extrabold tracking-[-0.03em]";
const GROUP = "text-[13px] font-extrabold tracking-[0.06em]";
const seg = (on: boolean) => `min-h-[46px] cursor-pointer rounded-full border-[2.5px] border-ink px-4 text-sm font-extrabold ${on ? "bg-ink text-white" : "bg-white"}`;

type Origin = "pyq" | "mine" | "other";
const ORIGINS: [Origin, string][] = [["pyq", "JKSSB past paper"], ["mine", "I wrote it"], ["other", "another mock or book"]];

type Draft = {
  q: string; opts: string[]; correct: number | null; why: string;
  subject: SubjectName; topic: string; difficulty: Difficulty;
  from: Origin; exam: string; year: string; live: boolean; aiSource: boolean;
};

const BLANK: Draft = {
  q: "", opts: ["", "", "", ""], correct: null, why: "", subject: "J&K GK", topic: "", difficulty: "medium",
  from: "pyq", exam: "", year: "", live: true, aiSource: true,
};

const fourOpts = (opts: string[]) => L.map((_, i) => (opts[i] === UNREAD ? "" : (opts[i] ?? "")));

const draftOf = (q: AdminQuestion): Draft => ({
  q: q.q, opts: fourOpts(q.opts), correct: q.correct, why: q.why, subject: q.subject, topic: q.topic, difficulty: q.difficulty,
  from: q.source === "pyq" || (q.source === "pdf" && q.year) ? "pyq" : q.copied ? "other" : "mine",
  exam: q.exam ?? "", year: q.year ?? "", live: q.status === "live", aiSource: q.aiSource,
});

/* ── Duplicate check ──────────────────────────────────────────────── */

const SMALL = new Set("a an the of in on to is was by for and which who what how did does with".split(" "));
const words = (s: string) => new Set(plain(s).split(" ").filter((w) => w && !SMALL.has(w)));

/** The bank question that shares the most words with this one, if enough to be worth a look. */
function closest(text: string, list: AdminQuestion[]) {
  // The same wording counts however short it is; the word-overlap guess needs a few words to go on.
  const twin = plain(text) && list.find((q) => plain(q.q) === plain(text));
  if (twin) return { q: twin, exact: true };
  const mine = words(text);
  if (mine.size < 3) return null;
  let best: { q: AdminQuestion; score: number } | null = null;
  for (const q of list) {
    const theirs = words(q.q);
    const shared = [...mine].filter((w) => theirs.has(w)).length;
    const score = shared / (mine.size + theirs.size - shared);
    if (score >= 0.3 && (!best || score > best.score)) best = { q, score };
  }
  return best && { q: best.q, exact: false };
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function QuestionView() {
  return <WithQuery>{(query) => <Loader id={query.get("id")} held={query.get("held")} card={query.get("import")} />}</WithQuery>;
}

/** Works out what the link asked to edit, once saved changes can be read. */
function Loader({ id, held, card }: { id: string | null; held: string | null; card: string | null }) {
  const ready = useHydrated();
  const { questions } = useAdmin();
  if (!ready) return <main className={MAIN} aria-busy="true" />;
  return <Editor key={`${id}|${held}|${card}`} id={id} held={held} card={card} questions={questions} />;
}

function Editor({ id, held, card, questions }: { id: string | null; held: string | null; card: string | null; questions: AdminQuestion[] }) {
  const router = useRouter();
  const { setQuestions, closeItem, decide, addLog } = useAdmin();
  const firstField = useRef<HTMLTextAreaElement>(null);

  // What is being edited is fixed when the form opens, so saving doesn't change it underneath us.
  const [target] = useState(() => {
    const heldItem = QUEUE.find((i) => i.id === held && i.draft);
    const importCard = IMPORT_CARDS.find((c) => String(c.n) === card);
    const saved = questions.find((q) =>
      id ? q.id === id : heldItem?.bankId ? q.id === heldItem.bankId : heldItem ? q.origin === heldItem.id : importCard ? q.origin === importOrigin(importCard.n) : false,
    );
    return { heldItem, importCard, saved, missing: !!id && !saved };
  });
  const { heldItem, importCard, saved } = target;

  const [form, setForm] = useState<Draft>(() => {
    if (saved) return { ...draftOf(saved), ...(heldItem ? { live: true } : {}) };
    if (heldItem?.draft) return { ...BLANK, q: heldItem.q, opts: fourOpts(heldItem.opts), ...heldItem.draft, from: "mine" };
    if (importCard) return { ...BLANK, q: importCard.q, opts: fourOpts(importCard.opts), correct: importCard.correct, subject: importCard.subject, topic: importCard.topic, exam: IMPORT_FILE.exam, year: IMPORT_FILE.year };
    return BLANK;
  });
  const edit = (change: Partial<Draft>) => setForm((f) => ({ ...f, ...change }));

  const similar = closest(form.q, questions.filter((q) => q.id !== saved?.id));
  const checks: [boolean, string][] = [
    [!!form.q.trim() && form.opts.every((o) => o.trim()), "Question and 4 options filled"],
    [form.correct !== null, "One right answer marked"],
    [!!form.why.trim(), "Explanation written"],
    [!!form.topic.trim(), "Subject and topic set"],
  ];
  const back = importCard ? "/admin/import" : heldItem ? "/admin/review?tab=held" : "/admin/questions";
  const backLabel = importCard ? "Back to the import" : heldItem ? "Back to review" : "Back to the bank";
  const editing = !!(saved || heldItem || importCard);

  function save(asDraft: boolean) {
    if (!form.q.trim()) return toast("write the question first.");
    if (!asDraft) {
      const missing = checks.find(([ok]) => !ok);
      if (missing) return toast(`not ready yet: ${missing[1].toLowerCase()}.`);
      const options = form.opts.map(plain);
      if (new Set(options).size < options.length) return toast("two options say the same thing.");
    }
    if (similar?.exact) {
      toast(`#${similar.q.id} already asks exactly this.`, { label: "Open it", href: `/admin/questions/new?id=${similar.q.id}` });
      return false;
    }
    const status = asDraft || !form.live ? "draft" : "live";
    const question: Omit<AdminQuestion, "id"> & { id?: string } = {
      id: saved?.id,
      q: form.q.trim(),
      opts: form.opts.map((o) => o.trim()),
      correct: form.correct ?? 0,
      why: form.why.trim(),
      subject: form.subject,
      topic: form.topic.trim() || "Unsorted",
      difficulty: form.difficulty,
      source: saved?.source ?? (importCard ? "pdf" : heldItem ? "ai" : form.from === "pyq" ? "pyq" : "typed"),
      exam: form.from === "pyq" ? form.exam.trim() || undefined : undefined,
      year: form.from === "pyq" ? form.year.trim() || undefined : undefined,
      copied: form.from === "other",
      aiSource: form.aiSource,
      status,
      used: saved?.used ?? 0,
      right: saved?.right ?? null,
      origin: saved?.origin ?? (importCard ? importOrigin(importCard.n) : heldItem?.id),
    };
    // The import list records its own verdict first; the edited wording then replaces the scanned one.
    if (importCard && status === "live") decide(importCard, "ok");
    setQuestions((list) => upsert(list, question));
    if (status === "live") {
      if (heldItem) closeItem(heldItem.id);
      const report = saved && QUEUE.find((i) => i.kind === "reports" && i.bankId === saved.id);
      if (report) closeItem(report.id);
    }
    addLog(`You ${status === "draft" ? "saved a draft" : editing ? "updated a question" : "added a question"} on ${form.subject}${form.topic.trim() ? `: ${form.topic.trim()}` : ""}.`, status === "draft" ? "#E4E4E7" : "#D4FF3F");
    return true;
  }

  function saveAndLeave(asDraft: boolean) {
    if (!save(asDraft)) return;
    toast(asDraft ? "saved as a draft. students can't see it." : form.live ? "in the bank." : "saved. it stays hidden from mocks.");
    router.push(back);
  }

  function saveAndMore() {
    if (!save(false)) return;
    toast("added. next one.");
    // Keep where it lives, clear what it says.
    edit({ q: "", opts: ["", "", "", ""], correct: null, why: "" });
    firstField.current?.focus();
  }

  if (target.missing) {
    return (
      <main className={`${MAIN} gap-4`}>
        <Title>gone<Accent>.</Accent></Title>
        <Lede>There&apos;s no question #{id} in the bank. It may have been deleted.</Lede>
        <Link href="/admin/questions" className={`${PILL} self-start bg-lime`}>Back to the bank</Link>
      </main>
    );
  }

  return (
    <main className={`${MAIN} gap-6`}>
      <header className="flex flex-col gap-2.5">
        <Link href={back} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-extrabold"><Icon name="left" size={16} stroke={2.6} />{backLabel}</Link>
        <Title>{editing ? "fix a " : "drop a "}<Accent>question</Accent></Title>
        <Lede>{saved ? `Editing #${saved.id}. ` : heldItem ? `Editing held question ${heldItem.id}. ` : importCard ? `Editing Q${importCard.n} from ${IMPORT_FILE.name}. ` : "One question at a time. "}The preview on the right is exactly what a student will see.</Lede>
      </header>

      <div className="flex flex-wrap items-start gap-7">
        <form aria-label={editing ? "Edit question" : "New question"} noValidate onSubmit={(e) => { e.preventDefault(); saveAndLeave(false); }} className="flex min-w-0 flex-[3_1_480px] flex-col gap-[18px]">
          <section className={PANEL}>
            <h2 className={PANEL_TITLE}>1 · the question</h2>
            <label className={LABEL}>
              QUESTION
              <textarea ref={firstField} rows={3} value={form.q} onChange={(e) => edit({ q: e.target.value })} placeholder="e.g. Which treaty of 1846 transferred Kashmir to Gulab Singh?" className={AREA} />
            </label>
            <fieldset className="flex flex-col gap-2.5">
              <legend className={`${GROUP} mb-2`}>OPTIONS · TAP THE RIGHT ONE</legend>
              {L.map((letter, i) => {
                const on = form.correct === i;
                return (
                  <div key={letter} className="flex items-center gap-2.5">
                    <button type="button" aria-pressed={on} aria-label={`Mark option ${letter} as the right answer`} onClick={() => edit({ correct: i })} className={`size-12 shrink-0 cursor-pointer rounded-full border-[2.5px] border-ink font-display text-lg font-extrabold ${on ? "bg-lime shadow-[3px_3px_0_#0B0B0F]" : "bg-white"}`}>
                      {letter}
                    </button>
                    <input type="text" value={form.opts[i]} onChange={(e) => edit({ opts: form.opts.map((o, j) => (j === i ? e.target.value : o)) })} aria-label={`Option ${letter}`} placeholder={`option ${letter}`} className={`${FIELD} ${on ? "!bg-[#f7ffd6]" : ""}`} />
                  </div>
                );
              })}
            </fieldset>
            <label className={LABEL}>
              WHY THIS IS THE ANSWER · STUDENTS SEE THIS AFTER ANSWERING
              <textarea rows={3} value={form.why} onChange={(e) => edit({ why: e.target.value })} placeholder="one or two lines that make it stick" className={AREA} />
            </label>
          </section>

          <section className={PANEL}>
            <h2 className={PANEL_TITLE}>2 · where it lives</h2>
            <div className="flex flex-wrap gap-3">
              <label className={`${LABEL} flex-[1_1_200px]`}>
                SUBJECT
                <select value={form.subject} onChange={(e) => edit({ subject: e.target.value as SubjectName })} className={FIELD}>
                  {SUBJECT_NAMES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className={`${LABEL} flex-[1_1_200px]`}>
                TOPIC
                <input type="text" value={form.topic} onChange={(e) => edit({ topic: e.target.value })} placeholder="e.g. Dogra rule" className={FIELD} />
              </label>
            </div>
            <div className="flex flex-col gap-2">
              <span id="ad-diff" className={GROUP}>DIFFICULTY</span>
              <div role="group" aria-labelledby="ad-diff" className="flex flex-wrap gap-2">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button key={d} type="button" aria-pressed={form.difficulty === d} onClick={() => edit({ difficulty: d })} className={seg(form.difficulty === d)}>{d}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span id="ad-src" className={GROUP}>WHERE IT CAME FROM</span>
              <div role="group" aria-labelledby="ad-src" className="flex flex-wrap gap-2">
                {ORIGINS.map(([from, label]) => (
                  // Someone else's question starts hidden from mocks; the switch below can turn it back on.
                  <button key={from} type="button" aria-pressed={form.from === from} onClick={() => edit({ from, ...(from === "other" ? { live: false } : form.from === "other" ? { live: true } : {}) })} className={seg(form.from === from)}>{label}</button>
                ))}
              </div>
              {form.from === "pyq" && (
                <div className="mt-1 flex flex-wrap gap-3">
                  <label className={`${LABEL} flex-[2_1_220px]`}>
                    EXAM
                    <input type="text" value={form.exam} onChange={(e) => edit({ exam: e.target.value })} placeholder="e.g. Naib Tehsildar" className={FIELD} />
                  </label>
                  <label className={`${LABEL} flex-[1_1_120px]`}>
                    YEAR
                    <input type="text" inputMode="numeric" maxLength={4} value={form.year} onChange={(e) => edit({ year: e.target.value.replace(/\D/g, "") })} placeholder="e.g. 2023" className={FIELD} />
                  </label>
                </div>
              )}
              {form.from === "other" && (
                <p className="mt-1 rounded-[14px] border-2 border-ink bg-[#fff1e9] px-3 py-2.5 text-sm leading-[1.45] font-semibold">Copied from a coaching mock or book? Keep it as AI source material only. Showing it word for word to paying students can break their copyright.</p>
              )}
            </div>
          </section>

          <section className={`${PANEL} gap-3.5`}>
            <h2 className={PANEL_TITLE}>3 · how it gets used</h2>
            {([
              ["live", "Use it in mocks", "Off keeps it as a draft that students never see."],
              ["aiSource", "Let the AI learn from it", "The AI can use this question and its explanation as source material for new questions."],
            ] as const).map(([key, label, hint]) => {
              const on = form[key];
              return (
                <div key={key} className="flex items-center justify-between gap-4">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-base font-extrabold">{label}</span>
                    <span className="text-sm leading-[1.4] font-semibold text-zinc-600">{hint}</span>
                  </span>
                  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => edit({ [key]: !on })} className={`relative h-9 w-16 shrink-0 cursor-pointer rounded-full border-[2.5px] border-ink ${on ? "bg-lime" : "bg-zinc-200"}`}>
                    <span className={`absolute top-[3px] size-[25px] rounded-full bg-ink transition-[left] ${on ? "left-[31px]" : "left-[3px]"}`} />
                  </button>
                </div>
              );
            })}
          </section>

          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={() => saveAndLeave(true)} className={`${PILL} min-h-[52px]`}>Save as draft</button>
            {!editing && <button type="button" onClick={saveAndMore} className={`${PILL} min-h-[52px] bg-white`}>Save &amp; add another</button>}
            <button type="submit" className={`${PILL} min-h-[52px] bg-lime shadow-[4px_4px_0_#0B0B0F]`}>
              {heldItem ? "Approve into the bank" : saved ? "Save changes" : "Add to the bank"}
            </button>
          </div>
        </form>

        <aside aria-label="Preview and checks" className="top-6 flex min-w-0 flex-[2_1_360px] flex-col gap-4 min-[1180px]:sticky">
          <div className="flex items-center justify-between gap-2.5">
            <h2 className={PANEL_TITLE}>student view</h2>
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-extrabold tracking-[0.08em] text-white">PREVIEW</span>
          </div>
          <div className="rounded-[28px] bg-ink p-3.5">
            <div className="flex flex-col gap-3 rounded-[20px] bg-cream p-[18px]">
              <span className="flex flex-wrap gap-1.5">
                <span className="rounded-full border-2 border-ink bg-lime px-2.5 py-0.5 text-xs font-extrabold">{form.subject}{form.topic.trim() && ` · ${form.topic.trim()}`}</span>
                <span className="rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-xs font-extrabold">{form.difficulty}</span>
              </span>
              <p className={`font-display text-[22px] leading-[1.2] font-extrabold tracking-[-0.02em] break-words ${form.q.trim() ? "" : "text-zinc-500"}`}>{form.q.trim() || "your question shows up here"}</p>
              <div className="flex flex-col gap-2">
                {L.map((letter, i) => (
                  <span key={letter} className={`flex min-h-11 items-center gap-2.5 rounded-[14px] border-2 border-ink px-3 py-2 text-[15px] font-bold break-all ${form.correct === i ? "bg-lime" : "bg-white"}`}>
                    <span className="font-display font-extrabold">{letter}</span>
                    {form.opts[i].trim() || <span className="text-zinc-500">option {letter}</span>}
                  </span>
                ))}
              </div>
              {form.why.trim() && <p className="text-sm leading-normal font-semibold break-words text-zinc-700">{form.why}</p>}
            </div>
          </div>

          {similar && (
            <div className="flex flex-col gap-2.5 rounded-[22px] border-[2.5px] border-ink bg-white p-4" aria-live="polite">
              <span className="flex items-center gap-2 text-xs font-extrabold tracking-[0.12em]">
                <span aria-hidden="true" className="size-3 rounded-full border-2 border-ink" style={{ background: similar.exact ? "#FF6A2B" : "#FFB443" }} />
                {similar.exact ? "THIS IS ALREADY IN THE BANK" : "SIMILAR QUESTION IN THE BANK"}
              </span>
              <p className="text-[15px] leading-[1.4] font-bold">#{similar.q.id} · “{similar.q.q}”</p>
              <p className="text-sm leading-[1.45] font-semibold text-zinc-700">{similar.exact ? "A true duplicate is blocked. Edit that one instead." : "The wording overlaps. If it asks a different fact, keeping both is fine."}</p>
              <Link href={`/admin/questions/new?id=${similar.q.id}`} className="inline-flex min-h-11 items-center self-start text-sm font-extrabold underline underline-offset-[3px]">Open #{similar.q.id}</Link>
            </div>
          )}

          <div className="flex flex-col gap-2 rounded-[22px] border-[2.5px] border-ink bg-white p-4">
            <span className="text-xs font-extrabold tracking-[0.12em]">READY CHECK</span>
            {checks.map(([ok, label]) => (
              <span key={label} className={`flex items-center gap-2.5 text-sm font-bold ${ok ? "" : "text-zinc-600"}`}>
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-ink ${ok ? "bg-lime" : "bg-white"}`}>{ok && <Check size={12} />}</span>
                {label}
                <span className="sr-only">{ok ? "(done)" : "(not yet)"}</span>
              </span>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
