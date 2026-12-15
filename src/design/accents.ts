/**
 * The three English varieties. Every screen reads its accent identity from here:
 * colours, typeface, route, landmark and voice. Order follows the main navigation.
 */
export type AccentId = "au" | "uk" | "us";
export type AccentOrAll = AccentId | "all";

export type Accent = {
  id: AccentId;
  /** "British" */
  name: string;
  /** "British English" */
  long: string;
  /** "/british" */
  href: string;
  ink: string;
  tint: string;
  soft: string;
  deep: string;
  /** Text colour on the ink. */
  onInk: string;
  /** Utility class for the accent's typeface. */
  voice: string;
  /** Where the illustration is set. */
  place: string;
  /** Art direction in two words. */
  mood: string;
  /** One-line pitch. */
  pitch: string;
  /** Sample expression used on cards and in the hero. */
  sample: { text: string; meaning: string; ipa: string; stress: number[]; when: string };
  /** Mascot accessory. */
  wear: "specs" | "cap" | "sunnies";
  /** Greeting lines for the home screen. */
  nudges: string[];
};

export const ACCENTS: Record<AccentId, Accent> = {
  au: {
    id: "au",
    name: "Australian",
    long: "Australian English",
    href: "/australian",
    ink: "#FFBE0B",
    tint: "#FFF4D1",
    soft: "#FFE08A",
    deep: "#6B4800",
    onInk: "#17132B",
    voice: "voice-au",
    place: "Sydney Harbour",
    mood: "Sunny, laid-back",
    pitch: "Laid-back, fast and full of shortcuts. Brekkie, arvo, servo: if a word can be shortened, it will be.",
    sample: { text: "No worries, see you this arvo.", meaning: "No problem, see you this afternoon.", ipa: "/nəʉ ˈwɐriz · siː jə ðɪs ˈɐːvəʉ/", stress: [1, 5], when: "Making plans for later today" },
    wear: "sunnies",
    nudges: ["Keen for a quick arvo session?", "Ten minutes. Too easy.", "Let's get those vowels sounding sunny."],
  },
  uk: {
    id: "uk",
    name: "British",
    long: "British English",
    href: "/british",
    ink: "#DA3224",
    tint: "#FDEBE7",
    soft: "#F7C6BD",
    deep: "#861A10",
    onInk: "#FFFFFF",
    voice: "voice-uk",
    place: "London",
    mood: "Witty, understated",
    pitch: "Understatement, dry jokes and a lot of tea. Learn when 'not bad' means 'brilliant' and why everyone says sorry.",
    sample: { text: "I'm absolutely knackered.", meaning: "I'm really, really tired.", ipa: "/aɪm ˌæbsəˈluːtli ˈnækəd/", stress: [1, 2], when: "With friends, after a long day" },
    wear: "specs",
    nudges: ["Ready to sound a little more British today?", "Fancy a quick lesson before tea?", "Ten minutes. Then the kettle."],
  },
  us: {
    id: "us",
    name: "American",
    long: "American English",
    href: "/american",
    ink: "#2D4EF5",
    tint: "#E8EDFF",
    soft: "#C2CDFF",
    deep: "#14238F",
    onInk: "#FFFFFF",
    voice: "voice-us",
    place: "New York",
    mood: "Bold, direct",
    pitch: "Direct, upbeat and everywhere you look online. Nail the flapped T and talk like you've lived there for years.",
    sample: { text: "I'm down. Wanna grab coffee?", meaning: "I'm in. Do you want to get coffee?", ipa: "/aɪm daʊn · ˈwɑnə ɡræb ˈkɑfi/", stress: [1, 4], when: "Saying yes to a plan" },
    wear: "cap",
    nudges: ["Let's get those words flowing.", "Quick reps, big gains.", "Your future fluent self says thanks."],
  },
};

export const ACCENT_ORDER: AccentId[] = ["au", "uk", "us"];
export const accentList = () => ACCENT_ORDER.map((id) => ACCENTS[id]);

export const accentFromSlug = (slug: string): AccentId | null =>
  slug === "australian" ? "au" : slug === "british" ? "uk" : slug === "american" ? "us" : null;

export const slugOf = (id: AccentId) => ACCENTS[id].href.slice(1);
