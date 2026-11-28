/**
 * Sample data for the front-end build.
 * Everything here will later come from the database / content team.
 * Bracketed values like "[XP]" are placeholders the design left open on purpose.
 */

export const DISTRICTS = [
  "Srinagar", "Budgam", "Ganderbal", "Anantnag", "Kulgam", "Pulwama", "Shopian",
  "Baramulla", "Bandipora", "Kupwara", "Jammu", "Samba", "Kathua", "Udhampur",
  "Reasi", "Doda", "Kishtwar", "Ramban", "Rajouri", "Poonch",
];

export const EXAMS = ["Patwari", "Naib Tehsildar", "Junior Assistant", "Supervisor", "Constable", "Accounts Assistant", "Panchayat Secretary", "Forester"];

/* ── Daily quiz ───────────────────────────────────────────────────── */

export type Question = {
  bg: string;
  tag: string;
  text: string;
  opts: [string, string, string, string];
  correct: "a" | "b" | "c" | "d";
  hint: string;
  why: string;
  /** Stable id, used for bookmarks and "fix my mistakes". */
  savedId: number | string;
};

export const DAILY_QUIZ: Question[] = [
  {
    bg: "#FF6A2B",
    tag: "J&K GK · GEOGRAPHY",
    text: "Which mountain pass connects Srinagar with Leh?",
    opts: ["Banihal Pass", "Zoji La", "Khardung La", "Sinthan Top"],
    correct: "b",
    hint: "psst… it guards the road into Ladakh from the Sonamarg side.",
    why: "Zoji La, on the Srinagar–Leh highway (NH-1), links the Kashmir Valley with Ladakh. Heavy snow closes it for part of every winter.",
    savedId: 1,
  },
  {
    bg: "#2F5BFF",
    tag: "J&K GK · HISTORY",
    text: "Which treaty of 1846 made Gulab Singh the ruler of Jammu & Kashmir?",
    opts: ["Treaty of Lahore", "Treaty of Amritsar", "Treaty of Bhyrowal", "Treaty of Salbai"],
    correct: "b",
    hint: "psst… same city as the Golden Temple.",
    why: "The Treaty of Amritsar, signed on 16 March 1846 with the East India Company, transferred Kashmir to Gulab Singh and began Dogra rule over J&K.",
    savedId: 7,
  },
  {
    bg: "#FF8AD1",
    tag: "J&K GK · CULTURE",
    text: "Rouf is a traditional folk dance of which region?",
    opts: ["Ladakh", "Jammu", "Kashmir Valley", "Himachal Pradesh"],
    correct: "c",
    hint: "psst… think Srinagar, not Jammu.",
    why: "Rouf is performed by rows of women in the Kashmir Valley, mainly at festivals and weddings. Kud and Dumhal are other J&K folk dances to remember.",
    savedId: 6,
  },
  {
    bg: "#B9A6FF",
    tag: "J&K GK · FLORA & FAUNA",
    text: "Which national park is the main home of the Hangul (Kashmir stag)?",
    opts: ["Dachigam National Park", "Kishtwar National Park", "Hemis National Park", "Kazinag National Park"],
    correct: "a",
    hint: "psst… it's right next to Srinagar.",
    why: "Dachigam National Park near Srinagar is the main home of the Hangul, Kashmir's endangered red deer.",
    savedId: 9,
  },
];

/** Sample set used when practising a Static GK topic. */
export const STATIC_QUIZ: Question[] = [
  {
    bg: "#7CF0FF",
    tag: "STATIC GK · POLITY",
    text: "Fundamental Rights are contained in which Part of the Constitution of India?",
    opts: ["Part II", "Part III", "Part IV", "Part IV-A"],
    correct: "b",
    hint: "psst… it comes right before the Directive Principles.",
    why: "Part III, Articles 12 to 35, holds the Fundamental Rights. Part IV holds the Directive Principles.",
    savedId: 4,
  },
  {
    bg: "#FFB443",
    tag: "STATIC GK · MODERN HISTORY",
    text: "In which year was the Quit India Movement launched?",
    opts: ["1930", "1940", "1942", "1945"],
    correct: "c",
    hint: "psst… the middle of the Second World War.",
    why: "The Quit India Movement was launched in August 1942 at the Bombay session of the Congress.",
    savedId: 5,
  },
  {
    bg: "#B9A6FF",
    tag: "STATIC GK · MODERN HISTORY",
    text: "In which year was the Indian National Congress founded?",
    opts: ["1857", "1885", "1905", "1920"],
    correct: "b",
    hint: "psst… between the Revolt of 1857 and the Partition of Bengal.",
    why: "The Indian National Congress held its first session in Bombay in December 1885.",
    savedId: 10,
  },
];

/* ── Current affairs ──────────────────────────────────────────────── */

export const CA_CATEGORY_COLORS: Record<string, string> = {
  "J&K": "#FF8AD1",
  National: "#D4FF3F",
  International: "#B9A6FF",
  Economy: "#FF6A2B",
  Sports: "#7CF0FF",
  Schemes: "#FFFFFF",
};

export const CA_DAYS = [
  { dow: "SAT", num: 21 }, { dow: "SUN", num: 22 }, { dow: "MON", num: 23 }, { dow: "TUE", num: 24 },
  { dow: "WED", num: 25 }, { dow: "THU", num: 26 }, { dow: "FRI", num: 27 },
];

export const CA_STORIES = [
  { cat: "J&K", headline: "[Top J&K story headline of the day]", summary: "[Two-line summary by the content team: who, what, where, and why it matters for the exam.]", angle: "[The one fact most likely to be asked, e.g. a name, scheme, place or date]" },
  { cat: "National", headline: "[National story headline]", summary: "[Two-line summary: the decision or event and the ministry or body involved.]", angle: "[Likely MCQ fact: the body, the person or the number]" },
  { cat: "Schemes", headline: "[Government scheme launched or updated]", summary: "[Two-line summary: what the scheme does, who it covers, which ministry runs it.]", angle: "[Likely MCQ fact: the ministry, launch year or target group]" },
  { cat: "International", headline: "[International story headline]", summary: "[Two-line summary: countries or organisations involved and India's role.]", angle: "[Likely MCQ fact: the venue, the organisation or its headquarters]" },
  { cat: "Sports", headline: "[Sports story headline]", summary: "[Two-line summary: the event, the winner and the record or first.]", angle: "[Likely MCQ fact: the venue, the athlete or the title]" },
];

export const CA_ONE_LINERS = ["[One-liner fact 1]", "[One-liner fact 2]", "[One-liner fact 3]", "[One-liner fact 4]", "[One-liner fact 5]"];

export const LEAGUE_TOP3 = [
  { rank: 1, name: "Jammu", xp: "[XP]" },
  { rank: 2, name: "Srinagar", xp: "[XP]" },
  { rank: 3, name: "Anantnag", xp: "[XP]" },
];

/* ── J&K GK topics ────────────────────────────────────────────────── */

export const JK_TOPICS = [
  { id: "anc", name: "Ancient & Medieval History", short: "Kalhana to the Mughals", color: "#FF8AD1", pct: 48, subs: ["Kalhana's Rajatarangini", "Karkota dynasty and Lalitaditya", "Zain-ul-Abidin (Budshah)", "Mughal period", "Afghan and Sikh rule"] },
  { id: "dog", name: "Dogra Rule & Accession", short: "From 1846 to 1947", color: "#FF6A2B", pct: 55, subs: ["Treaty of Amritsar, 1846", "Maharaja Gulab Singh", "Maharaja Hari Singh", "Instrument of Accession, 1947"] },
  { id: "pol", name: "Polity & Reorganisation", short: "J&K as a Union Territory", color: "#7CF0FF", pct: 70, subs: ["Abrogation of Article 370 (2019)", "J&K Reorganisation Act, 2019", "UT since 31 October 2019", "Lieutenant Governor and Assembly", "The 20 districts"] },
  { id: "geo", name: "Geography", short: "Rivers, lakes, passes, ranges", color: "#D4FF3F", pct: 82, subs: ["Rivers: Jhelum, Chenab, Tawi", "Lakes: Wular, Dal, Manasbal", "Passes: Zoji La, Banihal, Pir Panjal", "Mountain ranges", "Climate and soils"] },
  { id: "eco", name: "Economy & Agriculture", short: "Saffron to hydropower", color: "#FFB443", pct: 52, subs: ["Saffron of Pampore", "Apples and horticulture", "Pashmina and papier-mâché", "Tourism economy", "Hydropower: Salal, Baglihar"] },
  { id: "cul", name: "Art, Culture & Festivals", short: "Dances, food, languages", color: "#B9A6FF", pct: 64, subs: ["Folk dances: Rouf, Dumhal, Kud", "Wazwan and food culture", "Kashmiri, Dogri and other languages", "Fairs and festivals"] },
  { id: "per", name: "Personalities", short: "Saints, poets, leaders", color: "#FF8AD1", pct: 31, subs: ["Lal Ded (Lalleshwari)", "Sheikh-ul-Alam (Nund Rishi)", "Habba Khatoon", "Mahjoor and modern poets"] },
  { id: "mon", name: "Places & Monuments", short: "Temples, shrines, gardens, forts", color: "#7CF0FF", pct: 58, subs: ["Martand Sun Temple", "Shankaracharya Temple", "Hazratbal", "Mughal gardens: Shalimar, Nishat", "Bahu Fort"] },
  { id: "flo", name: "Flora & Fauna", short: "Parks, wildlife, the Chinar", color: "#D4FF3F", pct: 66, subs: ["Hangul (Kashmir stag)", "Dachigam National Park", "The Chinar tree", "Wildlife sanctuaries"] },
];

/* ── Mock tests ───────────────────────────────────────────────────── */

export type Mock = {
  exam: string;
  type: "Full" | "Sectional" | "PYQ";
  title: string;
  meta: string;
  state: "done" | "new" | "pro";
  score?: string;
  rank?: string;
};

export const MOCKS: Mock[] = [
  { exam: "Patwari", type: "Full", title: "Patwari Full Mock 01", meta: "Full length · latest exam pattern", state: "done", score: "71.25", rank: "#212" },
  { exam: "Patwari", type: "Full", title: "Patwari Full Mock 02", meta: "Full length · latest exam pattern", state: "new" },
  { exam: "Naib Tehsildar", type: "Full", title: "Naib Tehsildar Full Mock 01", meta: "Full length · latest exam pattern", state: "new" },
  { exam: "Junior Assistant", type: "Full", title: "Junior Assistant Full Mock 01", meta: "Full length · latest exam pattern", state: "pro" },
  { exam: "Any", type: "Sectional", title: "J&K GK Sectional 01", meta: "25 Qs · 20 min · J&K GK only", state: "done", score: "19.50", rank: "#88" },
  { exam: "Any", type: "Sectional", title: "Current Affairs: November", meta: "25 Qs · 20 min · this month", state: "new" },
  { exam: "Supervisor", type: "PYQ", title: "Supervisor previous paper", meta: "[Year] paper · timed replay", state: "pro" },
  { exam: "Constable", type: "Full", title: "Constable Full Mock 01", meta: "Full length · latest exam pattern", state: "new" },
];

/* ── Results ──────────────────────────────────────────────────────── */

export type ReviewRow = {
  tag: string;
  q: string;
  yours: string;
  status: "ok" | "bad" | "skip";
  answer?: string;
  why?: string;
};

export const REVIEW: ReviewRow[] = [
  { tag: "J&K GK · GEOGRAPHY", q: "Which mountain pass connects Srinagar with Leh?", yours: "Zoji La", status: "ok" },
  { tag: "J&K GK · HISTORY", q: "Which treaty of 1846 made Gulab Singh the ruler of Jammu & Kashmir?", yours: "Treaty of Amritsar", status: "ok" },
  { tag: "J&K GK · CULTURE", q: "Rouf is a traditional folk dance of which region?", yours: "Kashmir Valley", status: "ok" },
  { tag: "J&K GK · FLORA & FAUNA", q: "Which national park is the main home of the Hangul?", yours: "Dachigam National Park", status: "ok" },
  { tag: "J&K GK · GEOGRAPHY", q: "Wular Lake lies in which district?", yours: "Baramulla", answer: "Bandipora", status: "bad", why: "Wular Lake is in Bandipora district. The Jhelum flows through it." },
  { tag: "J&K GK · PERSONALITIES", q: "Lal Ded, the 14th-century mystic poet, is also known as?", yours: "Lalleshwari", status: "ok" },
  { tag: "J&K GK · POLITY", q: "On which date did Jammu & Kashmir become a Union Territory?", yours: "5 August 2019", answer: "31 October 2019", status: "bad", why: "Article 370 was abrogated in August 2019; the Union Territory came into existence on 31 October 2019 under the Reorganisation Act." },
  { tag: "J&K GK · MONUMENTS", q: "The Martand Sun Temple is in which district?", yours: "Anantnag", status: "ok" },
  { tag: "CURRENT AFFAIRS · NATIONAL", q: "[Current affairs question from today's page]", yours: "[answer]", status: "ok" },
  { tag: "CURRENT AFFAIRS · J&K", q: "[Current affairs question from today's page]", yours: "skipped", answer: "[answer]", status: "skip", why: "[Short explanation from the content team]" },
  { tag: "J&K GK · HISTORY", q: "In which year was the Treaty of Amritsar signed with Gulab Singh?", yours: "1846", status: "ok" },
  { tag: "J&K GK · GEOGRAPHY", q: "The Jawahar Tunnel runs under which pass?", yours: "Banihal", status: "ok" },
  { tag: "J&K GK · MONUMENTS", q: "Which Mughal emperor laid out Shalimar Bagh in Srinagar?", yours: "Jahangir", status: "ok" },
  { tag: "CURRENT AFFAIRS · SPORTS", q: "[Current affairs question from today's page]", yours: "[answer]", status: "ok" },
  { tag: "CURRENT AFFAIRS · SCHEMES", q: "[Current affairs question from today's page]", yours: "[answer]", status: "ok" },
];

/* ── My stats ─────────────────────────────────────────────────────── */

/** Daily drop scores (out of 15), oldest first, ending Fri 27 Nov 2026. */
export const DAILY_SCORES_30 = [8, 9, 10, 9, 11, 7, 10, 12, 11, 9, 10, 12, 13, 11, 10, 11, 9, 11, 10, 12, 8, 11, 13, 12, 10, 14, 11, 12, 13, 12];

/** Subject accuracy (%) per range. Chart colours passed the colour-blind + contrast check. */
export const SUBJECT_ACCURACY = [
  { name: "Current Affairs", color: "#E8590C", byRange: { "7d": 78, "14d": 76, "30d": 74 } },
  { name: "Static GK", color: "#2F5BFF", byRange: { "7d": 72, "14d": 71, "30d": 68 } },
  { name: "J&K GK", color: "#B8329E", byRange: { "7d": 86, "14d": 84, "30d": 82 } },
] as const;

/** Questions answered per day for the last 5 weeks (Mon–Sun rows, from Mon 26 Oct). */
export const HEATMAP_WEEKS = ["26 Oct", "2 Nov", "9 Nov", "16 Nov", "23 Nov"];
export const HEATMAP_COUNTS = [15, 15, 0, 15, 30, 15, 15, 15, 30, 15, 15, 45, 15, 0, 30, 15, 15, 15, 30, 15, 15, 15, 30, 45, 15, 15, 15, 30, 15, 15, 30, 15, 15, 0, 0];

export type TopicStatus = "strong" | "okay" | "weak";
export const TOPIC_STATS: { name: string; subject: "J&K GK" | "Static GK" | "Current Affairs"; attempted: number; accuracy: number; trend: string; status: TopicStatus }[] = [
  { name: "J&K Geography", subject: "J&K GK", attempted: 64, accuracy: 88, trend: "▲ 6 pts", status: "strong" },
  { name: "J&K Polity & dates", subject: "J&K GK", attempted: 38, accuracy: 61, trend: "▼ 4 pts", status: "weak" },
  { name: "Personalities", subject: "J&K GK", attempted: 22, accuracy: 55, trend: "▲ 2 pts", status: "weak" },
  { name: "Indian Polity", subject: "Static GK", attempted: 51, accuracy: 74, trend: "▲ 3 pts", status: "okay" },
  { name: "Modern History", subject: "Static GK", attempted: 47, accuracy: 69, trend: "no change", status: "okay" },
  { name: "CA: Schemes", subject: "Current Affairs", attempted: 41, accuracy: 80, trend: "▲ 4 pts", status: "strong" },
  { name: "CA: Sports", subject: "Current Affairs", attempted: 33, accuracy: 58, trend: "▼ 5 pts", status: "weak" },
];

/* ── Pricing ──────────────────────────────────────────────────────── */

export const PLAN_FEATURES = {
  free: ["Daily drop with explanations", "District League", "[N] practice sets a day", "1 full mock a month", "Basic stats and streaks"],
  pro: ["Every full mock + the Sunday live mock", "Full PYQ library", "Unlimited practice and revenge mode", "Monthly current affairs PDF", "Detailed stats and weak-topic plans", "Offline packs for bad network days", "Streak shields"],
  pack: ["Full mock series for one exam", "That exam's PYQs, replayed timed", "Section-wise reports", "Valid until your exam date", "Great right after a notification drops"],
};

export const PLAN_COMPARE: [feature: string, free: string, pro: string, pack: string][] = [
  ["Daily drop (15 Qs)", "✓", "✓", "✓"],
  ["J&K GK and Static GK practice", "[N] sets a day", "unlimited", "unlimited"],
  ["District League", "✓", "✓", "✓"],
  ["Full-length mocks", "1 a month", "all", "your exam's series"],
  ["Sunday live mock", "—", "✓", "✓"],
  ["PYQ library", "sample papers", "full", "your exam"],
  ["Revenge mode (your mistakes)", "last 7 days", "all time", "all time"],
  ["Monthly current affairs PDF", "—", "✓", "—"],
  ["Detailed stats", "basic", "full", "full"],
  ["Offline packs", "—", "✓", "—"],
];

export const PRICING_FAQ: [q: string, a: string][] = [
  ["Is the free plan actually free?", "Yes. The daily drop, the district league and a set amount of practice every day are free, with no card needed. Pro unlocks the extras."],
  ["Can I pay with UPI?", "Yes. UPI, debit and credit cards and net banking all work. You get a GST invoice for every payment."],
  ["Does it follow the latest JKSSB pattern?", "Mocks are built on the pattern in the latest official notification for each post. When JKSSB changes it, we update the mocks."],
  ["My network is bad. Will it still work?", "The site is built to stay light on 2G, and Pro lets you download practice packs to use offline."],
  ["Is CurryAF official or linked to JKSSB?", "No. CurryAF is an independent practice platform made in J&K. Always check exam dates and rules on the official JKSSB website."],
];

/* ── District League ──────────────────────────────────────────────── */

export type LeagueRow = { name: string; division: "jammu" | "kashmir"; aura: number; move: number };

/** Sample standings, ranked by average aura per active student. */
export const LEAGUE_DISTRICTS: LeagueRow[] = [
  { name: "Jammu", division: "jammu", aura: 1820, move: 1 }, { name: "Srinagar", division: "kashmir", aura: 1765, move: 0 },
  { name: "Anantnag", division: "kashmir", aura: 1702, move: 2 }, { name: "Kishtwar", division: "jammu", aura: 1688, move: 4 },
  { name: "Baramulla", division: "kashmir", aura: 1640, move: -1 }, { name: "Udhampur", division: "jammu", aura: 1612, move: 0 },
  { name: "Pulwama", division: "kashmir", aura: 1590, move: 3 }, { name: "Kathua", division: "jammu", aura: 1544, move: -2 },
  { name: "Budgam", division: "kashmir", aura: 1530, move: -1 }, { name: "Rajouri", division: "jammu", aura: 1498, move: 1 },
  { name: "Kupwara", division: "kashmir", aura: 1470, move: 0 }, { name: "Doda", division: "jammu", aura: 1452, move: 2 },
  { name: "Ganderbal", division: "kashmir", aura: 1431, move: -3 }, { name: "Samba", division: "jammu", aura: 1406, move: 0 },
  { name: "Kulgam", division: "kashmir", aura: 1380, move: 1 }, { name: "Poonch", division: "jammu", aura: 1362, move: -1 },
  { name: "Bandipora", division: "kashmir", aura: 1340, move: 0 }, { name: "Reasi", division: "jammu", aura: 1311, move: -2 },
  { name: "Shopian", division: "kashmir", aura: 1290, move: 1 }, { name: "Ramban", division: "jammu", aura: 1264, move: -1 },
];

export const LEAGUE_STUDENTS = [
  { name: "[Student]", sub: "[Exam]", aura: 2410, move: 0 }, { name: "[Student]", sub: "[Exam]", aura: 2280, move: 1 },
  { name: "Zoya (you)", sub: "Patwari", aura: 2195, move: 1, me: true }, { name: "[Student]", sub: "[Exam]", aura: 2120, move: -2 },
  { name: "[Student]", sub: "[Exam]", aura: 2050, move: 0 }, { name: "[Student]", sub: "[Exam]", aura: 1990, move: 2 },
  { name: "[Student]", sub: "[Exam]", aura: 1935, move: -1 }, { name: "[Student]", sub: "[Exam]", aura: 1880, move: 0 },
];

/* ── PYQ library ──────────────────────────────────────────────────── */

export const PYQ_EXAMS = ["Patwari", "Naib Tehsildar", "Junior Assistant", "Supervisor", "Constable", "Accounts Assistant"];

export const PYQ_TOPICS: [subject: string, name: string][] = [
  ["J&K GK", "J&K Geography"], ["J&K GK", "Dogra rule & accession"], ["J&K GK", "Art, culture & festivals"], ["J&K GK", "Polity & Reorganisation"],
  ["Static GK", "Indian Polity"], ["Static GK", "Modern Indian History"], ["Static GK", "General Science"], ["Current Affairs", "Schemes & awards"],
];

/* ── Static GK topics ─────────────────────────────────────────────── */

export const STATIC_TOPICS = [
  { id: "anc", name: "Ancient India", short: "Harappa to the Guptas", color: "#FF8AD1", pct: 40, subs: ["Indus Valley Civilisation", "Vedic age", "Buddhism and Jainism", "The Mauryas and Ashoka", "The Gupta age"] },
  { id: "med", name: "Medieval India", short: "Sultanate to the Marathas", color: "#FFB443", pct: 35, subs: ["Delhi Sultanate", "Vijayanagara Empire", "The Mughals", "Bhakti and Sufi movements", "The Marathas"] },
  { id: "mod", name: "Modern India", short: "1857 to Independence", color: "#FF6A2B", pct: 52, subs: ["Revolt of 1857", "Indian National Congress, 1885", "Partition of Bengal, 1905", "Non-Cooperation Movement, 1920", "Quit India Movement, 1942"] },
  { id: "pol", name: "Indian Polity", short: "The Constitution, decoded", color: "#7CF0FF", pct: 74, subs: ["The Preamble", "Fundamental Rights (Articles 12–35)", "Directive Principles", "Parliament, President and PM", "Judiciary and key amendments"] },
  { id: "geo", name: "Indian Geography", short: "Mountains, rivers, monsoon", color: "#D4FF3F", pct: 58, subs: ["The Himalayas", "River systems", "The monsoon", "Soils and crops", "National parks"] },
  { id: "wgeo", name: "World Geography", short: "Continents to capitals", color: "#B9A6FF", pct: 22, subs: ["Continents and oceans", "Major world rivers", "Important straits", "Countries and capitals"] },
  { id: "eco", name: "Indian Economy", short: "Budget, RBI, GST", color: "#FF8AD1", pct: 38, subs: ["RBI and monetary policy", "The Union Budget", "GST basics", "NITI Aayog and planning", "Banking basics"] },
  { id: "sci", name: "General Science", short: "Physics, chemistry, biology", color: "#D4FF3F", pct: 47, subs: ["Units and motion", "Elements, acids and bases", "Human body systems", "Vitamins and diseases", "ISRO and space missions"] },
  { id: "art", name: "Art & Culture", short: "Dances, heritage, music", color: "#FFB443", pct: 44, subs: ["Classical dances", "UNESCO sites in India", "Festivals", "Music and instruments"] },
  { id: "misc", name: "Misc. Static", short: "Books, days, awards, firsts", color: "#7CF0FF", pct: 30, subs: ["Books and authors", "Important days", "Awards: Bharat Ratna, Nobel and more", "Sports trophies", "Firsts in India"] },
];

/* ── Mock exam screen ─────────────────────────────────────────────── */

export type ExamSection = { id: "ga" | "jk" | "rs" | "en"; label: string; from: number };
export const EXAM_SECTIONS: ExamSection[] = [
  { id: "ga", label: "General Awareness", from: 1 },
  { id: "jk", label: "J&K GK", from: 11 },
  { id: "rs", label: "Reasoning", from: 21 },
  { id: "en", label: "English", from: 31 },
];

/* ── Notes: J&K Geography › Passes ────────────────────────────────── */

export const GEO_CHAPTERS: { label: string; status: "done" | "current" | "todo" }[] = [
  { label: "Rivers: Jhelum, Chenab, Tawi", status: "done" },
  { label: "Lakes: Wular, Dal, Manasbal", status: "done" },
  { label: "Passes", status: "current" },
  { label: "Mountain ranges", status: "todo" },
  { label: "Climate and soils", status: "todo" },
];

export const PASSES: [pass: string, connects: string, remember: string][] = [
  ["Zoji La", "Kashmir Valley ↔ Ladakh (Srinagar–Leh road, NH-1)", "the gateway to Ladakh, near Sonamarg"],
  ["Banihal", "Jammu region ↔ Kashmir Valley", "the Jawahar Tunnel runs under it"],
  ["Pir Panjal (Pir Ki Gali)", "Shopian ↔ Poonch–Rajouri", "the high point of the Mughal Road"],
  ["Sinthan Top", "Anantnag ↔ Kishtwar", "the Kokernag–Kishtwar route"],
  ["Khardung La", "Leh ↔ Nubra Valley", "in Ladakh, not J&K UT"],
];

/* ── Saved questions ──────────────────────────────────────────────── */

export type SavedQ = { id: number | string; subject: "jk" | "static" | "ca"; q: string; a: string; why: string; when: string };
export const SAVED_QUESTIONS: SavedQ[] = [
  { id: 1, subject: "jk", q: "Which mountain pass connects Srinagar with Leh?", a: "Zoji La", why: "On NH-1, the gateway from the Kashmir Valley into Ladakh.", when: "saved today" },
  { id: 2, subject: "jk", q: "On which date did Jammu & Kashmir become a Union Territory?", a: "31 October 2019", why: "Article 370 was abrogated in August 2019; the UT came into existence on 31 October 2019.", when: "saved yesterday" },
  { id: 3, subject: "jk", q: "Wular Lake lies in which district?", a: "Bandipora", why: "One of Asia's largest freshwater lakes. The Jhelum flows through it.", when: "saved 2 days ago" },
  { id: 4, subject: "static", q: "Fundamental Rights are in which Part of the Constitution?", a: "Part III", why: "Articles 12 to 35.", when: "saved 3 days ago" },
  { id: 5, subject: "static", q: "In which year was the Quit India Movement launched?", a: "1942", why: "Launched in August 1942 at the Bombay session of the Congress.", when: "saved 4 days ago" },
  { id: 6, subject: "jk", q: "Rouf is a traditional folk dance of which region?", a: "Kashmir Valley", why: "Performed by rows of women at festivals and weddings.", when: "saved last week" },
  { id: 7, subject: "jk", q: "Which treaty of 1846 made Gulab Singh the ruler of J&K?", a: "Treaty of Amritsar", why: "Signed on 16 March 1846; it began Dogra rule over J&K.", when: "saved last week" },
  { id: 8, subject: "ca", q: "[Saved current affairs question]", a: "[answer]", why: "[Short explanation from the content team]", when: "saved last week" },
];
