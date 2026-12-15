/**
 * Phase 1 mock: the learning journey (units and lessons) and one demo learner's progress.
 * Every number here is example data for the prototype.
 */
import type { AccentId } from "@/design/accents";
import type { IconName } from "@/design/icons";

export type LessonKind = "words" | "listen" | "sounds" | "speak" | "slang" | "chat" | "grammar" | "check";

export const KIND: Record<LessonKind, { label: string; icon: IconName; verb: string }> = {
  words: { label: "Vocabulary", icon: "cards", verb: "Learn the words" },
  listen: { label: "Listening", icon: "headphones", verb: "Tune your ear" },
  sounds: { label: "Pronunciation", icon: "wave", verb: "Shape the sounds" },
  speak: { label: "Speaking", icon: "mic", verb: "Say it out loud" },
  slang: { label: "Slang", icon: "quote", verb: "Talk like a local" },
  chat: { label: "Conversation", icon: "chat", verb: "Hold a conversation" },
  grammar: { label: "Grammar", icon: "book", verb: "Get the patterns" },
  check: { label: "Checkpoint", icon: "trophy", verb: "Prove it" },
};

/** The five stages every accent follows, beginner to advanced. */
export const STAGES = [
  { n: 1, name: "First words", cefr: "A1" },
  { n: 2, name: "Small talk", cefr: "A2" },
  { n: 3, name: "Everyday life", cefr: "B1" },
  { n: 4, name: "Real conversations", cefr: "B2" },
  { n: 5, name: "Sound like a local", cefr: "C1" },
];

type UnitSeed = { title: string; blurb: string; lessons: string[] };

const UNITS: Record<AccentId, UnitSeed[]> = {
  uk: [
    { title: "Hiya, London", blurb: "Greetings, please, thanks and a lot of sorry.", lessons: ["Hiya and alright", "Cheers means thanks", "The art of sorry", "Hearing 'innit'", "Introduce yourself", "Numbers and quid", "Small polite words", "Say it: introductions", "At the corner shop", "Checkpoint: first chat"] },
    { title: "Cuppa culture", blurb: "Cafés, tea rituals and weather small talk.", lessons: ["Ordering at a café", "Eat in or take away", "Fancy a cuppa?", "Weather chat", "The T in 'water'", "Understatement 101", "Overheard at Pret", "Say it: ordering", "Chat with Sam", "Checkpoint: café run"] },
    { title: "On the Tube", blurb: "Directions, transport and city life.", lessons: ["Platforms and lines", "Mind the gap", "Asking for directions", "Left, right, round the corner", "Long A: 'bath', 'path'", "Station announcements", "Rush hour slang", "Say it: directions", "Chat with Ollie", "Checkpoint: across town"] },
    { title: "Flat hunting", blurb: "Renting, bills, flatmates and landlords.", lessons: ["Flat vocabulary", "Viewing a flat", "Bills and deposits", "Flatmate rules", "Linking sounds", "Calling an estate agent", "Moaning politely", "Say it: negotiating", "Chat with a landlord", "Checkpoint: signed"] },
    { title: "Proper banter", blurb: "Sarcasm, irony and slang that lands.", lessons: ["Dry humour", "Taking the mick", "Gen Z London slang", "Regional accents", "Glottal stops", "Pub quiz listening", "Banter or rude?", "Say it: a story", "Chat at the pub", "Checkpoint: local"] },
  ],
  us: [
    { title: "Hey, what's up", blurb: "Greetings, reactions and first chats.", lessons: ["What's up?", "Not much, you?", "Thanks and no problem", "My bad", "Introduce yourself", "Numbers and bucks", "Wanna and gonna", "Say it: introductions", "At the deli", "Checkpoint: first chat"] },
    { title: "Coffee to go", blurb: "Ordering, tipping and quick small talk.", lessons: ["Coffee shop words", "For here or to go", "Tipping talk", "Small talk starters", "The flapped T", "Overheard at the counter", "Upbeat replies", "Say it: ordering", "Chat with a barista", "Checkpoint: coffee run"] },
    { title: "Campus life", blurb: "Classes, dorms and making friends.", lessons: ["Freshman vocab", "Dorm life", "Office hours", "Making plans", "R sounds", "Lecture listening", "Campus slang", "Say it: plans", "Chat with a roommate", "Checkpoint: semester"] },
    { title: "Road trip", blurb: "Gas stations, diners and directions.", lessons: ["Road trip words", "Gas station talk", "Ordering at a diner", "Asking for directions", "Vowels: 'can' vs 'can't'", "Road sign listening", "Slang on the road", "Say it: directions", "Chat at a motel", "Checkpoint: cross-country"] },
    { title: "The interview", blurb: "Work talk, confidence and follow-ups.", lessons: ["Interview vocab", "Tell me about yourself", "Talking strengths", "Touch base and circle back", "Stress for confidence", "Panel listening", "Office slang", "Say it: your pitch", "Chat with Priya", "Checkpoint: hired"] },
  ],
  au: [
    { title: "G'day basics", blurb: "Greetings and the famous shortcuts.", lessons: ["G'day and how ya going", "No worries", "Ta and cheers", "Shortened words", "Introduce yourself", "Numbers and dollars", "Mate, mate, mate", "Say it: introductions", "At the bottle-o", "Checkpoint: first chat"] },
    { title: "Brekkie & flat whites", blurb: "Café culture, the Aussie way.", lessons: ["Brekkie words", "Order like a local", "Smashed avo", "Café small talk", "The Aussie 'ay' sound", "Overheard in Fitzroy", "Keen and stoked", "Say it: ordering", "Chat with a barista", "Checkpoint: brunch"] },
    { title: "Beach day", blurb: "Sun, surf, safety and slang.", lessons: ["Beach words", "Between the flags", "Sunnies, togs, thongs", "Making plans", "Rising intonation", "Lifeguard listening", "Yeah nah, nah yeah", "Say it: plans", "Chat at Bondi", "Checkpoint: summer"] },
    { title: "Uni & sharehouses", blurb: "Study life, rent and flatmates.", lessons: ["Uni vocab", "Sharehouse rules", "Rent and bills", "Group assignments", "Linking and dropping sounds", "Lecture listening", "Uni slang", "Say it: negotiating", "Chat with Mia", "Checkpoint: semester"] },
    { title: "Arvo barbie", blurb: "Banter, humour and sounding local.", lessons: ["Barbie words", "Having a laugh", "Understatement, Aussie style", "Regional words", "Fast speech", "Footy chat listening", "Slang deep dive", "Say it: a story", "Chat at a barbie", "Checkpoint: local"] },
  ],
};

const KIND_ORDER: LessonKind[] = ["words", "chat", "slang", "listen", "speak", "words", "slang", "speak", "chat", "check"];
// Tune each unit's kinds so names and types agree.
const KIND_BY_NAME = (name: string, i: number): LessonKind => {
  const n = name.toLowerCase();
  if (n.startsWith("checkpoint")) return "check";
  if (n.startsWith("say it")) return "speak";
  if (n.startsWith("chat")) return "chat";
  if (/(listening|overheard|announcements|hearing)/.test(n)) return "listen";
  if (/(sound|vowel|glottal|linking|intonation|stress|the t|long a|flapped|r sounds|fast speech|'ay')/.test(n)) return "sounds";
  if (/(slang|banter|keen|yeah nah|mick|laugh|understatement|humour|wanna)/.test(n)) return "slang";
  if (/(introduce|ordering|order like|asking|making plans|calling|tell me|talking)/.test(n)) return "speak";
  return KIND_ORDER[i] === "check" ? "words" : i % 3 === 0 ? "words" : i % 3 === 1 ? "grammar" : "words";
};

export type LessonStatus = "done" | "current" | "next" | "locked";

export type Lesson = {
  id: string;
  accent: AccentId;
  unit: number;
  index: number;
  title: string;
  kind: LessonKind;
  minutes: number;
  aura: number;
  status: LessonStatus;
  /** Plus-only bonus lessons. */
  plus?: boolean;
  stars?: number;
};

export type Unit = { n: number; accent: AccentId; title: string; blurb: string; stage: (typeof STAGES)[number]; lessons: Lesson[]; done: number };

/* ── Demo learner ──────────────────────────────────────────────────────── */

export const TRACKS: Record<AccentId, { done: number; total: number; minutes: number; words: number; speakingMins: number }> = {
  au: { done: 12, total: 50, minutes: 182, words: 96, speakingMins: 41 },
  uk: { done: 29, total: 50, minutes: 512, words: 214, speakingMins: 128 },
  us: { done: 38, total: 50, minutes: 590, words: 176, speakingMins: 149 },
};

export function unitsFor(accent: AccentId, fresh = false): Unit[] {
  const doneCount = fresh ? 0 : TRACKS[accent].done;
  let k = 0;
  return UNITS[accent].map((u, ui) => {
    const lessons: Lesson[] = u.lessons.map((title, li) => {
      const i = k++;
      const status: LessonStatus = i < doneCount ? "done" : i === doneCount ? "current" : i < doneCount + 4 ? "next" : "locked";
      const kind = KIND_BY_NAME(title, li);
      return {
        id: `${accent}-${ui + 1}-${li + 1}`,
        accent,
        unit: ui + 1,
        index: li + 1,
        title,
        kind,
        minutes: kind === "check" ? 8 : kind === "chat" ? 6 : 4 + (li % 3),
        aura: kind === "check" ? 60 : kind === "chat" ? 35 : 20,
        status,
        plus: ui === 4 && (li === 6 || li === 8),
        stars: status === "done" ? 1 + ((i * 7) % 3) : 0,
      };
    });
    return { n: ui + 1, accent, title: u.title, blurb: u.blurb, stage: STAGES[ui], lessons, done: lessons.filter((l) => l.status === "done").length };
  });
}

export function lessonById(id: string): { lesson: Lesson; unit: Unit } | null {
  const [a, u] = id.split("-");
  if (a !== "uk" && a !== "us" && a !== "au") return null;
  const unit = unitsFor(a).find((x) => x.n === Number(u));
  const lesson = unit?.lessons.find((l) => l.id === id);
  return unit && lesson ? { lesson, unit } : null;
}

export const allLessonIds = () => (["uk", "us", "au"] as AccentId[]).flatMap((a) => unitsFor(a).flatMap((u) => u.lessons.map((l) => l.id)));

export function currentLesson(accent: AccentId, fresh = false) {
  for (const u of unitsFor(accent, fresh)) {
    const l = u.lessons.find((x) => x.status === "current");
    if (l) return { lesson: l, unit: u };
  }
  return null;
}

export const LEARNER = {
  name: "Maya",
  handle: "@maya.talks",
  joined: "March 2026",
  streak: 23,
  bestStreak: 41,
  aura: 12480,
  level: 14,
  levelName: "Smooth Talker",
  nextLevelAt: 13000,
  levelFloor: 11500,
  minutesTotal: 1284,
  wordsLearned: 486,
  lessonsDone: 79,
  speakingMinutes: 318,
  todayMinutes: 6,
  freezes: 2,
  /** Minutes practised, Monday to Sunday, this week. Today is Thursday. */
  week: [14, 11, 18, 6, 0, 0, 0],
  lastWeek: [9, 12, 10, 15, 8, 20, 4],
  /** Days practised this month (1-based), for the calendar. December 2026. */
  monthDays: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15],
  /** Accuracy by skill, 0–1. */
  skills: { Speaking: 0.72, Listening: 0.81, Pronunciation: 0.66, Vocabulary: 0.88, Grammar: 0.79, Slang: 0.74 },
};

/* ── Achievements ──────────────────────────────────────────────────────── */

export type Badge = { id: string; name: string; how: string; icon: IconName; tone: "au" | "uk" | "us" | "aura" | "flame" | "good"; got?: string; progress?: [number, number] };

export const BADGES: Badge[] = [
  { id: "first-words", name: "First words", how: "Finish your first lesson.", icon: "sparkle", tone: "aura", got: "Mar 4" },
  { id: "streak-7", name: "Week one", how: "Practise 7 days in a row.", icon: "flame", tone: "flame", got: "Mar 11" },
  { id: "streak-30", name: "Habit formed", how: "Practise 30 days in a row.", icon: "flame", tone: "flame", progress: [23, 30] },
  { id: "tri-accent", name: "Three-way talker", how: "Finish a lesson in all three accents.", icon: "globe", tone: "aura", got: "Apr 2" },
  { id: "chuffed", name: "Well chuffed", how: "Finish a British unit.", icon: "star", tone: "uk", got: "Jun 19" },
  { id: "flapped-t", name: "Flapped T", how: "Score 90%+ on American T sounds.", icon: "wave", tone: "us", got: "Aug 8" },
  { id: "arvo", name: "Arvo regular", how: "Practise Australian English 10 afternoons.", icon: "clock", tone: "au", progress: [6, 10] },
  { id: "chatterbox", name: "Chatterbox", how: "Hold 25 full conversations.", icon: "chat", tone: "good", progress: [17, 25] },
  { id: "mic-drop", name: "Mic drop", how: "Get a perfect speaking score.", icon: "mic", tone: "aura", got: "Oct 30" },
  { id: "word-500", name: "Word hoard", how: "Learn 500 words.", icon: "cards", tone: "good", progress: [486, 500] },
  { id: "night-owl", name: "Night owl", how: "Practise after 11pm five times.", icon: "star", tone: "us", progress: [2, 5] },
  { id: "slang-50", name: "Slang scholar", how: "Save 50 expressions.", icon: "quote", tone: "uk", progress: [31, 50] },
];

/* ── Learning league ───────────────────────────────────────────────────── */

export const LEAGUES = ["Small Talker", "Chatterbox", "Smooth Talker", "Silver Tongue", "Mic Drop"];

export const LEADERBOARD = [
  { name: "Aarav", aura: 1860, accent: "us" as AccentId, color: "#2D4EF5" },
  { name: "Zoya", aura: 1715, accent: "uk" as AccentId, color: "#DA3224" },
  { name: "Leo", aura: 1640, accent: "au" as AccentId, color: "#FFBE0B" },
  { name: "Maya", aura: 1385, accent: "uk" as AccentId, color: "#7C5CFF", you: true },
  { name: "Ishaan", aura: 1290, accent: "au" as AccentId, color: "#1E8466" },
  { name: "Sara", aura: 1205, accent: "us" as AccentId, color: "#FF6A1A" },
  { name: "Kabir", aura: 990, accent: "uk" as AccentId, color: "#14238F" },
  { name: "Noor", aura: 940, accent: "au" as AccentId, color: "#861A10" },
  { name: "Dev", aura: 815, accent: "us" as AccentId, color: "#6B4800" },
  { name: "Ananya", aura: 760, accent: "uk" as AccentId, color: "#4A2DC4" },
];

/* ── Notifications ─────────────────────────────────────────────────────── */

export const NOTIFICATIONS = [
  { id: "n1", icon: "flame" as IconName, title: "Your streak is on the line", body: "Six minutes keeps day 24 alive.", when: "20m", tone: "flame" },
  { id: "n2", icon: "trophy" as IconName, title: "You moved up to 4th", body: "Smooth Talker league. 255 aura to the podium.", when: "2h", tone: "aura" },
  { id: "n3", icon: "quote" as IconName, title: "Slang of the day: keen", body: "The Aussie way to say 'up for it'.", when: "8h", tone: "au" },
  { id: "n4", icon: "star" as IconName, title: "Badge unlocked: Mic drop", body: "A perfect speaking score. Mic: dropped.", when: "Oct 30", tone: "aura" },
];

/** Older notifications, shown only on the full notifications page. */
export const OLDER_NOTIFICATIONS: typeof NOTIFICATIONS = [
  { id: "n5", icon: "book" as IconName, title: "New unit unlocked", body: "American English, unit 5: Small talk at work.", when: "Oct 28", tone: "us" },
  { id: "n6", icon: "progress" as IconName, title: "Your week in English", body: "64 minutes, 38 new words, 5 days practised.", when: "Oct 27", tone: "aura" },
  { id: "n7", icon: "chat" as IconName, title: "A new conversation to try", body: "Ordering at a London pub. Mind the round.", when: "Oct 24", tone: "uk" },
];
