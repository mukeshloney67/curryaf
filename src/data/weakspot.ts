/**
 * Weak spot mock: the student names a topic, picks how many questions, and gets a timed mock on it.
 *
 * Today the questions come from the small sample bank below. Later, `cookMock` will call our own
 * API route, which asks Claude to write fresh questions on the topic. The rest of the app only
 * talks to `cookMock`, so swapping the source changes nothing else.
 */

export type Subject = "jk" | "static" | "ca" | "auto";
export type Heat = "warm" | "exam" | "brutal";
export type Reveal = "end" | "each";
export type Key = "a" | "b" | "c" | "d";

export type MockConfig = { topic: string; subject: Subject; n: number; heat: Heat; neg: boolean; reveal: Reveal };

export type MockQuestion = {
  id: string;
  /** Small piece of the topic, used for the "where it's still soft" breakdown. */
  part: string;
  tag: string;
  text: string;
  opts: [string, string, string, string];
  correct: Key;
  why: string;
  /** Filler from a nearby topic, used when the sample bank runs short. Left out of the topic breakdown. */
  extra?: boolean;
};

export const MIN_QS = 5;
export const MAX_QS = 60;
export const NEGATIVE = 0.25;

/** Under 10 questions: 5 minutes. Every 10 more adds 5 minutes, up to 30 minutes for 50 to 60. */
export function minutesFor(n: number) {
  return n >= 50 ? 30 : (Math.floor(n / 10) + 1) * 5;
}

export const TIME_TIERS: { mins: number; range: string }[] = [
  { mins: 5, range: "5–9" },
  { mins: 10, range: "10–19" },
  { mins: 15, range: "20–29" },
  { mins: 20, range: "30–39" },
  { mins: 25, range: "40–49" },
  { mins: 30, range: "50–60" },
];

export const QUICK_PICKS = [5, 10, 15, 20, 30, 40, 50, 60];

export const SUBJECTS: [Subject, string][] = [
  ["jk", "J&K GK"],
  ["static", "Static GK"],
  ["ca", "Current Affairs"],
  ["auto", "not sure, you guess"],
];

export const HEATS: { id: Heat; label: string; text: string; bg: string }[] = [
  { id: "warm", label: "warm-up", text: "Straight facts. Build the base before you speed up.", bg: "#B9A6FF" },
  { id: "exam", label: "exam-level", text: "Pitched like recent JKSSB papers. Some traps.", bg: "#D4FF3F" },
  { id: "brutal", label: "brutal", text: "Close options, tricky dates, statement pairs. No mercy.", bg: "#FF6A2B" },
];

export const heatLabel = (h: Heat) => HEATS.find((x) => x.id === h)!.label;
export const subjectLabel = (s: Subject) => (s === "auto" ? "we'll figure it out" : SUBJECTS.find((x) => x[0] === s)![1]);

/** Sample "from your stats" list. Comes from the student's real accuracy once accounts exist. */
export const WEAK_SPOTS: { label: string; acc: number; subject: Subject }[] = [
  { label: "Rivers & lakes of J&K", acc: 41, subject: "jk" },
  { label: "Dogra rulers and their treaties", acc: 48, subject: "jk" },
  { label: "Constitutional amendments", acc: 52, subject: "static" },
  { label: "Mountain passes of J&K", acc: 55, subject: "jk" },
];

export const TOPIC_IDEAS: { label: string; subject: Subject }[] = [
  { label: "Mughal gardens of Kashmir", subject: "jk" },
  { label: "Shrines & saints of J&K", subject: "jk" },
  { label: "Fundamental Rights & Duties", subject: "static" },
  { label: "Indian rivers & dams", subject: "static" },
  { label: "Government schemes 2026", subject: "ca" },
  { label: "Awards & honours 2026", subject: "ca" },
];

export type RecentMock = { topic: string; n: number; heat: Heat; score: number; when: string };

export const SAMPLE_RECENT: RecentMock[] = [
  { topic: "Dogra rulers and their treaties", n: 20, heat: "exam", score: 14, when: "2 days ago" },
  { topic: "Wular & Dal: lake facts", n: 10, heat: "warm", score: 6, when: "last week" },
  { topic: "Constitutional amendments", n: 30, heat: "brutal", score: 13, when: "last week" },
];

/* ── Sample question bank ─────────────────────────────────────────── */

type Group = { id: string; subject: Exclude<Subject, "auto">; label: string; words: string[]; notes?: string; qs: Omit<MockQuestion, "id" | "tag">[] };

export const GROUPS: Group[] = [
  {
    id: "dogra",
    subject: "jk",
    label: "DOGRA RULE",
    words: ["dogra", "gulab", "hari singh", "ranbir", "pratap", "treaty", "treaties", "amritsar", "accession", "maharaja", "zorawar", "1846", "1947"],
    qs: [
      { part: "treaties & dates", text: "Which treaty of 1846 transferred Kashmir to Gulab Singh?", opts: ["Treaty of Lahore", "Treaty of Amritsar", "Treaty of Bhyrowal", "Treaty of Sugauli"], correct: "b", why: "Signed on 16 March 1846 between the British and Gulab Singh, a week after the Treaty of Lahore." },
      { part: "treaties & dates", text: "Under the Treaty of Amritsar, how much did Gulab Singh pay the British?", opts: ["Rs 50 lakh", "Rs 75 lakh", "Rs 1 crore", "Rs 25 lakh"], correct: "b", why: "He paid Rs 75 lakh (Nanakshahi) for Kashmir and the hill country between the Indus and the Ravi." },
      { part: "treaties & dates", text: "Which treaty made the Sikh empire cede Kashmir to the British in March 1846?", opts: ["Treaty of Bhyrowal", "Treaty of Allahabad", "Treaty of Lahore", "Treaty of Salbai"], correct: "c", why: "The Treaty of Lahore (9 March 1846) ended the First Anglo-Sikh War. A week later the British sold Kashmir to Gulab Singh at Amritsar." },
      { part: "treaties & dates", text: "On which date was the Treaty of Amritsar signed?", opts: ["9 March 1846", "16 March 1846", "26 October 1846", "1 January 1847"], correct: "b", why: "16 March 1846. The Treaty of Lahore came first, on 9 March 1846. Exams love swapping these two." },
      { part: "rulers & succession", text: "Who was the last Dogra ruler of Jammu & Kashmir?", opts: ["Pratap Singh", "Ranbir Singh", "Hari Singh", "Gulab Singh"], correct: "c", why: "Maharaja Hari Singh ruled from 1925 until 1949, when he handed over to his son Karan Singh as regent." },
      { part: "rulers & succession", text: "Who made Gulab Singh the Raja of Jammu in 1822?", opts: ["Lord Hardinge", "Zorawar Singh", "Maharaja Ranjit Singh", "Kharak Singh"], correct: "c", why: "Maharaja Ranjit Singh made him Raja of Jammu in 1822, 24 years before the Treaty of Amritsar." },
      { part: "rulers & succession", text: "Maharaja Hari Singh became the ruler of Jammu & Kashmir in which year?", opts: ["1915", "1925", "1932", "1947"], correct: "b", why: "He succeeded his uncle, Maharaja Pratap Singh, in 1925." },
      { part: "rulers & succession", text: "Who succeeded Gulab Singh as Maharaja?", opts: ["Pratap Singh", "Hari Singh", "Ranbir Singh", "Amar Singh"], correct: "c", why: "His son Ranbir Singh took over in 1856, a year before Gulab Singh died." },
      { part: "rulers & succession", text: "Which Dogra general led the campaigns into Ladakh in the 1830s?", opts: ["Zorawar Singh", "Mehta Basti Ram", "Dewan Kirpa Ram", "Hari Singh Nalwa"], correct: "a", why: "General Zorawar Singh conquered Ladakh for the Dogras from 1834 and later led an expedition into Tibet." },
      { part: "accession, 1947", text: "On which date did Maharaja Hari Singh sign the Instrument of Accession?", opts: ["15 August 1947", "26 October 1947", "27 October 1947", "26 January 1950"], correct: "b", why: "He signed on 26 October 1947. Lord Mountbatten accepted it the next day, 27 October. Classic trap." },
      { part: "accession, 1947", text: "Who accepted the Instrument of Accession signed by Maharaja Hari Singh?", opts: ["Jawaharlal Nehru", "Lord Mountbatten", "Sardar Patel", "C. Rajagopalachari"], correct: "b", why: "Lord Mountbatten, then Governor-General of India, accepted it on 27 October 1947." },
      { part: "reforms & laws", text: "The Ranbir Penal Code was named after which ruler?", opts: ["Maharaja Ranjit Singh", "Maharaja Pratap Singh", "Maharaja Ranbir Singh", "Maharaja Hari Singh"], correct: "c", why: "Named after Maharaja Ranbir Singh. It stayed J&K's criminal code until the IPC replaced it in 2019." },
      { part: "reforms & laws", text: "The State Subject law defining who counted as a permanent resident of J&K was brought in by which ruler?", opts: ["Gulab Singh", "Ranbir Singh", "Pratap Singh", "Hari Singh"], correct: "d", why: "Maharaja Hari Singh issued the State Subject notification in 1927." },
      { part: "reforms & laws", text: "In which year did Maharaja Hari Singh set up the Praja Sabha, J&K's first legislative assembly?", opts: ["1927", "1931", "1934", "1939"], correct: "c", why: "The Praja Sabha was set up in 1934 after the Glancy Commission's recommendations." },
    ],
  },
  {
    id: "water",
    subject: "jk",
    label: "J&K RIVERS & LAKES",
    words: ["lake", "lakes", "wular", "dal", "jhelum", "chenab", "tawi", "manasbal", "kishanganga", "verinag", "water"],
    qs: [
      { part: "lakes", text: "Wular Lake lies mainly in which district?", opts: ["Baramulla", "Bandipora", "Ganderbal", "Srinagar"], correct: "b", why: "Wular is in Bandipora district. It is often called India's largest freshwater lake." },
      { part: "lakes", text: "Which river flows through Wular Lake?", opts: ["Chenab", "Tawi", "Jhelum", "Sindh"], correct: "c", why: "The Jhelum enters Wular and leaves it near Sopore, so the lake acts as a natural flood basin." },
      { part: "lakes", text: "Char Chinar is an island in which lake?", opts: ["Wular", "Manasbal", "Dal", "Anchar"], correct: "c", why: "Char Chinar (Ropa Lank) sits in Dal Lake, Srinagar, with a chinar tree at each corner." },
      { part: "lakes", text: "Manasbal Lake is in which district?", opts: ["Ganderbal", "Kupwara", "Budgam", "Anantnag"], correct: "a", why: "Manasbal is in Ganderbal district and is known for its lotus blooms." },
      { part: "rivers", text: "The Jhelum rises from which spring?", opts: ["Kokernag", "Achabal", "Verinag", "Martand"], correct: "c", why: "The Jhelum rises at Verinag in Anantnag district." },
      { part: "rivers", text: "Jammu city stands on the banks of which river?", opts: ["Chenab", "Ravi", "Tawi", "Ujh"], correct: "c", why: "The Tawi flows through Jammu city, which is often called the city of temples." },
      { part: "rivers", text: "The Chenab is formed by the meeting of which two rivers?", opts: ["Chandra and Bhaga", "Neelum and Jhelum", "Suru and Zanskar", "Ravi and Ujh"], correct: "a", why: "Chandra and Bhaga meet at Tandi in Himachal Pradesh to form the Chandrabhaga, or Chenab." },
      { part: "rivers", text: "The Kishanganga is known by which name across the LoC?", opts: ["Poonch", "Neelum", "Shyok", "Kunhar"], correct: "b", why: "It is called the Neelum in Pakistan-occupied Kashmir before it joins the Jhelum." },
    ],
  },
  {
    id: "passes",
    subject: "jk",
    label: "J&K PASSES",
    words: ["pass", "passes", "zoji", "banihal", "tunnel", "pir", "mountain", "mountains", "khardung", "sinthan", "mughal road"],
    qs: [
      { part: "passes", text: "Zoji La connects the Kashmir Valley with which region?", opts: ["Jammu", "Ladakh", "Kishtwar", "Poonch"], correct: "b", why: "Zoji La on the Srinagar–Leh highway links the Kashmir Valley with Kargil and Ladakh." },
      { part: "passes", text: "Pir Ki Gali lies on which road?", opts: ["Mughal Road", "Srinagar–Leh highway", "Jammu–Srinagar highway", "Kishtwar–Anantnag road"], correct: "a", why: "Pir Ki Gali is the highest point of the Mughal Road between Shopian and Poonch." },
      { part: "passes", text: "Sinthan Top connects Anantnag with which district?", opts: ["Doda", "Ramban", "Kishtwar", "Reasi"], correct: "c", why: "Sinthan Top links Kokernag in Anantnag with Kishtwar." },
      { part: "passes", text: "Khardung La is in which part of the region?", opts: ["Kashmir Valley", "Jammu", "Ladakh", "Chenab Valley"], correct: "c", why: "Khardung La is north of Leh, on the road to the Nubra Valley." },
      { part: "tunnels", text: "The Jawahar Tunnel runs under which pass?", opts: ["Zoji La", "Banihal Pass", "Pir Ki Gali", "Sinthan Top"], correct: "b", why: "The Jawahar Tunnel, opened in 1956, cuts under the Banihal Pass on the Jammu–Srinagar road." },
      { part: "tunnels", text: "The Banihal Pass connects which two regions?", opts: ["Kashmir and Ladakh", "Jammu and the Kashmir Valley", "Poonch and Shopian", "Kishtwar and Chamba"], correct: "b", why: "Banihal, in the Pir Panjal range, is the old gateway between Jammu and the Kashmir Valley." },
    ],
  },
  {
    id: "mughal",
    subject: "jk",
    label: "MUGHAL GARDENS",
    words: ["mughal", "garden", "gardens", "shalimar", "nishat", "bagh", "chashme", "pari mahal"],
    qs: [
      { part: "who built what", text: "Shalimar Bagh in Srinagar was built by which Mughal emperor?", opts: ["Akbar", "Jahangir", "Shah Jahan", "Aurangzeb"], correct: "b", why: "Jahangir built it for Nur Jahan in 1619." },
      { part: "who built what", text: "Nishat Bagh was built by whom?", opts: ["Asif Khan", "Ali Mardan Khan", "Dara Shikoh", "Jahangir"], correct: "a", why: "Asif Khan, Nur Jahan's brother, built Nishat Bagh in 1633." },
      { part: "who built what", text: "Chashme Shahi was built for which emperor?", opts: ["Jahangir", "Akbar", "Shah Jahan", "Humayun"], correct: "c", why: "Ali Mardan Khan built it for Shah Jahan in 1632, around a natural spring." },
      { part: "who built what", text: "Pari Mahal above Dal Lake was built by whom?", opts: ["Dara Shikoh", "Shah Jahan", "Asif Khan", "Nur Jahan"], correct: "a", why: "Dara Shikoh built Pari Mahal for his teacher, Mullah Shah Badakhshi." },
    ],
  },
  {
    id: "shrines",
    subject: "jk",
    label: "SHRINES & SAINTS",
    words: ["shrine", "shrines", "saint", "saints", "sufi", "rishi", "lal ded", "hazratbal", "temple", "vaishno", "charar"],
    qs: [
      { part: "saints", text: "Charar-i-Sharif is the shrine of which saint?", opts: ["Sheikh Noor-ud-din Wali", "Mir Sayyid Ali Hamadani", "Baba Reshi", "Shah Hamadan"], correct: "a", why: "It holds the tomb of Sheikh Noor-ud-din Wali, also called Nund Rishi, in Budgam district." },
      { part: "saints", text: "The sayings of Lal Ded are known as what?", opts: ["Shruks", "Vakhs", "Dohas", "Abhangs"], correct: "b", why: "Lal Ded (Lalleshwari), the 14th-century mystic, spoke in short verses called vakhs." },
      { part: "shrines", text: "Hazratbal shrine stands on the bank of which lake?", opts: ["Wular", "Dal", "Manasbal", "Nigeen"], correct: "b", why: "Hazratbal stands on the bank of Dal Lake in Srinagar and holds a relic of the Prophet." },
      { part: "shrines", text: "The Vaishno Devi shrine is in which district?", opts: ["Udhampur", "Reasi", "Jammu", "Kathua"], correct: "b", why: "It is in the Trikuta hills of Reasi district, with the base camp at Katra." },
    ],
  },
  {
    id: "consti",
    subject: "static",
    label: "POLITY",
    words: ["constitution", "constitutional", "amendment", "amendments", "fundamental", "rights", "duties", "article", "polity"],
    qs: [
      { part: "rights & duties", text: "Fundamental Rights are in which Part of the Constitution?", opts: ["Part II", "Part III", "Part IV", "Part IV-A"], correct: "b", why: "Part III, Articles 12 to 35." },
      { part: "rights & duties", text: "Fundamental Duties are listed in which Article?", opts: ["Article 21A", "Article 39", "Article 51A", "Article 32"], correct: "c", why: "Article 51A, in Part IV-A." },
      { part: "rights & duties", text: "The idea of Fundamental Duties was taken from which country's constitution?", opts: ["USA", "Ireland", "USSR", "Canada"], correct: "c", why: "They were inspired by the constitution of the former USSR." },
      { part: "amendments", text: "Which amendment added 'socialist' and 'secular' to the Preamble?", opts: ["42nd", "44th", "52nd", "61st"], correct: "a", why: "The 42nd Amendment (1976) added 'socialist', 'secular' and 'integrity'. It also added the Fundamental Duties." },
      { part: "amendments", text: "Which amendment removed the right to property from the Fundamental Rights?", opts: ["42nd", "44th", "73rd", "86th"], correct: "b", why: "The 44th Amendment (1978). Property is now a legal right under Article 300A." },
      { part: "amendments", text: "The 73rd Amendment is about what?", opts: ["Municipalities", "Panchayati Raj", "GST", "Anti-defection"], correct: "b", why: "The 73rd Amendment (1992) gave constitutional status to Panchayati Raj. The 74th did the same for municipalities." },
      { part: "amendments", text: "Which amendment made education a Fundamental Right under Article 21A?", opts: ["86th", "91st", "97th", "101st"], correct: "a", why: "The 86th Amendment (2002), for children aged 6 to 14." },
      { part: "amendments", text: "Goods and Services Tax came in through which amendment?", opts: ["99th", "100th", "101st", "103rd"], correct: "c", why: "The 101st Amendment (2016)." },
    ],
  },
  {
    id: "dams",
    subject: "static",
    label: "INDIAN RIVERS & DAMS",
    words: ["dam", "dams", "india", "indian", "river", "rivers", "bhakra", "tehri", "hirakud", "narmada"],
    qs: [
      { part: "dams", text: "The Bhakra Nangal Dam is on which river?", opts: ["Beas", "Ravi", "Sutlej", "Chenab"], correct: "c", why: "Bhakra Nangal is on the Sutlej, on the Himachal–Punjab border." },
      { part: "dams", text: "The Tehri Dam is built on which river?", opts: ["Alaknanda", "Bhagirathi", "Yamuna", "Ganga"], correct: "b", why: "Tehri is on the Bhagirathi in Uttarakhand." },
      { part: "dams", text: "The Hirakud Dam is on which river?", opts: ["Godavari", "Krishna", "Mahanadi", "Damodar"], correct: "c", why: "Hirakud is on the Mahanadi in Odisha." },
      { part: "dams", text: "Sardar Sarovar Dam is built on which river?", opts: ["Tapi", "Narmada", "Sabarmati", "Mahi"], correct: "b", why: "Sardar Sarovar is on the Narmada in Gujarat." },
      { part: "dams", text: "The Baglihar hydroelectric project in J&K is on which river?", opts: ["Jhelum", "Chenab", "Tawi", "Kishanganga"], correct: "b", why: "Baglihar is on the Chenab in Ramban district." },
    ],
  },
];

const BANK_SIZE = GROUPS.reduce((n, g) => n + g.qs.length, 0);

export function scoreGroup(g: Group, topic: string) {
  const t = ` ${topic.toLowerCase().replace(/[^a-z0-9& ]/g, " ")} `;
  return g.words.reduce((s, w) => s + (t.includes(` ${w}`) ? 1 : 0), 0);
}

function shuffle<T>(xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type CookedMock = {
  questions: MockQuestion[];
  /** Set when the sample bank couldn't cover the request, so the page can say so honestly. */
  notice?: string;
};

/**
 * Builds a mock for the config. Stand-in for the future Claude-backed generator: keep the
 * signature, swap the body for a fetch to the API route.
 */
export async function cookMock(cfg: MockConfig): Promise<CookedMock> {
  const scored = GROUPS.map((g) => ({ g, s: scoreGroup(g, cfg.topic) }));
  const best = Math.max(...scored.map((x) => x.s));
  const matched = best > 0 ? scored.filter((x) => x.s === best).map((x) => x.g) : [];
  const sameSubject = GROUPS.filter((g) => !matched.includes(g) && (cfg.subject === "auto" || g.subject === cfg.subject));
  const rest = GROUPS.filter((g) => !matched.includes(g) && !sameSubject.includes(g));

  const tagged = (gs: Group[], extra: boolean) =>
    shuffle(gs.flatMap((g) => g.qs.map((q, i) => ({ ...q, id: `${g.id}-${i}`, tag: `${g.label} · ${q.part.toUpperCase()}`, extra }))));
  const pool = [...tagged(matched, false), ...tagged(sameSubject, true), ...tagged(rest, true)];
  const onTopic = matched.reduce((n, g) => n + g.qs.length, 0);

  const questions: MockQuestion[] = [];
  for (let i = 0; i < cfg.n; i++) {
    const q = pool[i % pool.length];
    questions.push(i < pool.length ? q : { ...q, id: `${q.id}-r${Math.floor(i / pool.length)}` });
  }

  let notice: string | undefined;
  if (onTopic === 0) notice = `Preview build: the sample bank has nothing on “${cfg.topic}” yet, so this is a mixed set. Live AI questions will cover any topic.`;
  else if (cfg.n > onTopic) notice = `Preview build: the sample bank has ${onTopic} questions on this topic, so the rest come from nearby topics${cfg.n > BANK_SIZE ? " and some repeat" : ""}. Live AI questions will all be on your topic.`;

  // Feels like cooking. The real generator will take a few seconds on its own.
  await new Promise((r) => setTimeout(r, 300));
  return { questions, notice };
}

/* ── Links ────────────────────────────────────────────────────────── */

export const DEFAULT_CONFIG: MockConfig = { topic: "", subject: "auto", n: 20, heat: "exam", neg: true, reveal: "end" };

const clampN = (n: number) => Math.min(MAX_QS, Math.max(MIN_QS, Math.round(n)));
const pick = <T extends string>(v: string | null, ok: readonly T[], fallback: T) => (v && (ok as readonly string[]).includes(v) ? (v as T) : fallback);

/** Reads a config from ?topic=…&n=… so builder links (run it back, turn up the heat) can prefill it. */
export function configFromQuery(q: { get(name: string): string | null }): MockConfig {
  const n = Number(q.get("n"));
  return {
    topic: (q.get("topic") ?? "").slice(0, 120),
    subject: pick(q.get("subject"), ["jk", "static", "ca", "auto"] as const, DEFAULT_CONFIG.subject),
    n: Number.isFinite(n) && n > 0 ? clampN(n) : DEFAULT_CONFIG.n,
    heat: pick(q.get("heat"), ["warm", "exam", "brutal"] as const, DEFAULT_CONFIG.heat),
    neg: q.get("neg") !== "0",
    reveal: pick(q.get("reveal"), ["end", "each"] as const, DEFAULT_CONFIG.reveal),
  };
}

function toQuery(cfg: Partial<MockConfig>) {
  const p = new URLSearchParams();
  if (cfg.topic) p.set("topic", cfg.topic);
  if (cfg.subject) p.set("subject", cfg.subject);
  if (cfg.n) p.set("n", String(cfg.n));
  if (cfg.heat) p.set("heat", cfg.heat);
  if (cfg.neg === false) p.set("neg", "0");
  if (cfg.reveal) p.set("reveal", cfg.reveal);
  return p.toString();
}

export const builderHref = (cfg: Partial<MockConfig> = {}) => `/weak-spot${Object.keys(cfg).length ? `?${toQuery(cfg)}` : ""}`;
export const playHref = (cfg: MockConfig) => `/weak-spot/play?${toQuery(cfg)}`;
