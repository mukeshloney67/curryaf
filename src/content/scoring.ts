/**
 * Pronunciation scoring from speech recognition: lines up what the learner meant to say with what
 * the recogniser heard, word by word. A word heard exactly scores 1; a near miss ("bath" heard as
 * "bat") scores by how many letters match; a word not heard at all scores 0.
 *
 * Shared by the browser (instant feedback) and the server (which re-scores before saving, so a
 * score can't be made up).
 */

export type WordScore = { word: string; score: number };

const norm = (w: string) =>
  w
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]/g, "");

/** Words as shown (keeping punctuation), and their normalised forms. */
export function splitWords(text: string) {
  const shown = text.split(/\s+/).filter(Boolean);
  return { shown, plain: shown.map(norm) };
}

/** 0–1: how alike two words are, by edit distance over the longer length. */
export function similarity(a: string, b: string) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.max(0, 1 - prev[n] / Math.max(m, n));
}

/** Common words recognisers spell differently: "gonna"/"going to", numbers, contractions. */
const SAME: Record<string, string[]> = {
  wanna: ["want", "wantto"], gonna: ["going", "goingto"], ya: ["you"], arvo: ["avo", "arvo"], gday: ["good", "day", "gday"],
  ok: ["okay"], okay: ["ok"], two: ["2"], four: ["4"], twenty: ["20"], check: ["cheque"], cheque: ["check"], colour: ["color"], color: ["colour"],
  mum: ["mom"], mom: ["mum"], cheers: ["cheer"], ta: ["tar", "tah"],
};

/** Letters two words share at the start. */
function prefix(a: string, b: string) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

function wordScore(target: string, heard: string) {
  if (!heard) return 0;
  if (target === heard || SAME[target]?.includes(heard)) return 1;
  let s = similarity(target, heard);
  // Same stem, different ending ("worries" heard as "worry"): mostly right.
  const p = prefix(target, heard);
  if (p >= 4 && p >= 0.6 * Math.min(target.length, heard.length)) s = Math.max(s, 0.8);
  // Short words are easy to confuse by letters; ask for more before giving credit.
  return target.length <= 3 ? (s >= 0.66 ? s : 0) : s >= 0.5 ? s : s * 0.5;
}

/**
 * Scores each word of `target` against `heard`. Alignment allows skipped and extra words, so one
 * missed word doesn't shift every word after it.
 */
export function scoreSpeech(target: string, heard: string, confidence = 1): { words: WordScore[]; score: number } {
  const t = splitWords(target);
  const h = splitWords(heard).plain.filter(Boolean);
  const T = t.plain.length;
  const H = h.length;
  // dp[i][j]: best total score aligning the first i target words with the first j heard words.
  const dp: number[][] = Array.from({ length: T + 1 }, () => new Array(H + 1).fill(0));
  const back: ("m" | "t" | "h")[][] = Array.from({ length: T + 1 }, () => new Array(H + 1).fill("m"));
  for (let i = 1; i <= T; i++) back[i][0] = "t";
  for (let j = 1; j <= H; j++) back[0][j] = "h";
  for (let i = 1; i <= T; i++) {
    for (let j = 1; j <= H; j++) {
      const match = dp[i - 1][j - 1] + wordScore(t.plain[i - 1], h[j - 1]);
      const skipT = dp[i - 1][j];
      const skipH = dp[i][j - 1];
      if (match >= skipT && match >= skipH) [dp[i][j], back[i][j]] = [match, "m"];
      else if (skipT >= skipH) [dp[i][j], back[i][j]] = [skipT, "t"];
      else [dp[i][j], back[i][j]] = [skipH, "h"];
    }
  }
  const scores = new Array(T).fill(0);
  for (let i = T, j = H; i > 0 || j > 0; ) {
    const step = back[i][j];
    if (step === "m" && i > 0 && j > 0) {
      scores[i - 1] = wordScore(t.plain[i - 1], h[j - 1]);
      i--;
      j--;
    } else if (step === "t" || j === 0) i--;
    else j--;
  }
  // Recognisers report how sure they are; a hesitant hearing knocks a little off.
  const c = Math.max(0.6, Math.min(1, confidence || 1));
  const words = t.shown.map((word, i) => ({ word, score: Math.round(Math.min(1, scores[i] * (0.85 + 0.15 * c)) * 100) / 100 }));
  const score = words.length ? words.reduce((a, w) => a + w.score, 0) / words.length : 0;
  return { words, score: Math.round(score * 100) / 100 };
}

export const scoreTone = (s: number) => (s >= 0.82 ? "good" : s >= 0.65 ? "warn" : "bad") as "good" | "warn" | "bad";
