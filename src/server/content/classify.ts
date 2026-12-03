/** Files a question under the site's topics and the admin panel's subjects. Shared by the seed, the admin tools and the AI. */

export type Area = "jk" | "static" | "ca" | "reasoning" | "english";

/** Lowercase words only, for spotting the same question written twice. */
export const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9& ]+/g, " ").replace(/\s+/g, " ").trim();

/** The practice page each part of the site's topics points at. */
export function topicKeyFor(area: Area, tagTail: string, text: string) {
  const t = `${tagTail} ${text}`.toLowerCase();
  if (area === "jk") {
    if (/treaty|gulab|hari singh|dogra|accession|ranbir|zorawar|praja sabha|state subject/.test(t)) return "jk:dog";
    if (/union territory|article 370|reorganisation|lieutenant governor/.test(t)) return "jk:pol";
    if (/lal ded|nund rishi|habba|mahjoor|personalit/.test(t)) return "jk:per";
    if (/dance|rouf|wazwan|festival|culture/.test(t)) return "jk:cul";
    if (/hangul|dachigam|chinar|national park|flora|fauna/.test(t)) return "jk:flo";
    if (/temple|bagh|garden|shrine|hazratbal|fort|monument|mughal/.test(t)) return "jk:mon";
    if (/saffron|apple|pashmina|hydro|tourism/.test(t)) return "jk:eco";
    if (/kalhana|rajatarangini|lalitaditya|zain|karkota|afghan|sikh/.test(t)) return "jk:anc";
    return "jk:geo";
  }
  if (area === "static") {
    if (/article|constitution|rights|parliament|amendment|emergency|polity|preamble/.test(t)) return "static:pol";
    if (/congress|quit india|1857|movement|modern/.test(t)) return "static:mod";
    if (/dam|river|monsoon|himalaya|geograph/.test(t)) return "static:geo";
    return "static:misc";
  }
  return null;
}

export function subjectFor(area: Area, topicKey: string | null) {
  if (area === "reasoning") return "Reasoning";
  if (area === "english") return "English";
  if (area === "ca") return "Current affairs";
  if (area === "jk") return "J&K GK";
  if (topicKey === "static:pol") return "Polity";
  if (topicKey === "static:geo") return "Geography";
  if (topicKey === "static:sci") return "Science";
  return "History";
}

export const SUBJECTS = ["J&K GK", "Ladakh GK", "Current affairs", "History", "Geography", "Polity", "Science", "Reasoning", "English"] as const;
export type Subject = (typeof SUBJECTS)[number];

/** The part of the site an admin-made question belongs to. History and Geography can be J&K or all-India: the topic decides. */
export function areaFor(subject: Subject, topic: string, text: string): Area {
  if (subject === "J&K GK" || subject === "Ladakh GK") return "jk";
  if (subject === "Current affairs") return "ca";
  if (subject === "Reasoning") return "reasoning";
  if (subject === "English") return "english";
  const t = `${topic} ${text}`.toLowerCase();
  return /kashmir|jammu|ladakh|j&k|srinagar|dogra|pir panjal|zoji|banihal|wular|dal lake|chenab|jhelum|leh|kargil|gulmarg|pahalgam/.test(t) ? "jk" : "static";
}

/** The label on the question card, e.g. "J&K GK · PASSES". */
export function tagFor(area: Area, subject: string, topic: string) {
  const head = area === "jk" ? "J&K GK" : area === "ca" ? "CURRENT AFFAIRS" : area === "static" ? "STATIC GK" : subject.toUpperCase();
  return `${head} · ${topic.toUpperCase()}`;
}

const SMALL = new Set(["the", "a", "an", "of", "in", "on", "at", "to", "is", "was", "which", "what", "who", "and", "for", "by", "with", "from", "its", "it", "as", "be", "are", "were", "this", "that"]);
const words = (s: string) => new Set(plain(s).split(" ").filter((w) => w && !SMALL.has(w)));

/** How much two questions' wording overlaps, from 0 to 1. Above 0.8 is a near-copy. */
export function overlap(a: string, b: string) {
  const x = words(a);
  const y = words(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / Math.max(x.size, y.size);
}
