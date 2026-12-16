/**
 * The shape of the learning journey, shared by the server and the browser: lesson kinds, the five
 * stages, levels and leagues, and the starting units and lesson titles for each accent (the seed
 * script loads those into the database; after that the database is the source of truth).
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

/** Onboarding levels, and the stage (unit) each one starts at. */
export const LEVEL_START: Record<string, number> = { beginner: 0, elementary: 1, intermediate: 2, upper: 3, advanced: 4, unsure: 0 };

/** The weekly league tiers, lowest first. */
export const LEAGUES = ["Small Talker", "Chatterbox", "Smooth Talker", "Silver Tongue", "Mic Drop"];

/** Aura needed to reach a level: 0, 100, 300, 600, 1000… */
export const levelFloor = (level: number) => 50 * level * (level - 1);

export function levelOf(aura: number) {
  let level = 1;
  while (levelFloor(level + 1) <= aura) level++;
  const floor = levelFloor(level);
  const next = levelFloor(level + 1);
  return { level, floor, next, pct: (aura - floor) / (next - floor) };
}

export type UnitSeed = { title: string; blurb: string; lessons: string[] };

/** Starting units and lesson titles, loaded by the seed script. */
export const UNIT_SEEDS: Record<AccentId, UnitSeed[]> = {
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
export const kindFor = (name: string, i: number): LessonKind => {
  const n = name.toLowerCase();
  if (n.startsWith("checkpoint")) return "check";
  if (n.startsWith("say it")) return "speak";
  if (n.startsWith("chat")) return "chat";
  if (/(listening|overheard|announcements|hearing)/.test(n)) return "listen";
  if (/(sound|vowel|glottal|linking|intonation|stress|the t|long a|flapped|r sounds|fast speech|'ay')/.test(n)) return "sounds";
  if (/(slang|banter|keen|yeah nah|mick|laugh|understatement|humour|wanna|means|cheers|thanks|sorry|polite|worries|mate|ta and|my bad|what's up|not much|shortened|g'day)/.test(n)) return "slang";
  if (/(introduce|ordering|order like|asking|making plans|calling|tell me|talking)/.test(n)) return "speak";
  return KIND_ORDER[i] === "check" ? "words" : i % 3 === 0 ? "words" : i % 3 === 1 ? "grammar" : "words";
};

export type LessonStatus = "done" | "current" | "next" | "locked";

/** A lesson as the roadmap shows it. */
export type Lesson = {
  id: string;
  accent: AccentId;
  /** The unit's number, 1–5. */
  unit: number;
  /** Position in the unit, 1–10. */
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

export type Unit = { id: string; n: number; accent: AccentId; title: string; blurb: string; stage: (typeof STAGES)[number]; lessons: Lesson[]; done: number };

/** Which lessons in each unit are Plus-only bonuses (positions, 1-based). */
export const PLUS_LESSONS: Record<number, number[]> = { 5: [7, 9] };
