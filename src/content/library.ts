/**
 * The starting content library: words, expressions, sounds, listening clips, conversation
 * scenarios, grammar patterns and cross-accent comparisons. The seed script loads it into the
 * database (the `items` table), where the admin panel edits it. The public pages also use it
 * directly for their examples. Ids here are short slugs; in the database they're prefixed by type,
 * e.g. "word:knackered".
 */
import type { AccentId } from "@/design/accents";

export type Formality = "slang" | "casual" | "everyday" | "work";

/* ── Same idea, three ways ─────────────────────────────────────────────── */

export type Comparison = { id: string; idea: string; uk: string; us: string; au: string; note: string; say: Record<AccentId, string> };

export const COMPARISONS: Comparison[] = [
  {
    id: "home",
    idea: "A place to live",
    uk: "Flat",
    us: "Apartment",
    au: "Unit",
    note: "Australians say 'apartment' too, especially for newer high-rise buildings. 'Unit' is common for smaller blocks.",
    say: { uk: "We've just moved into a flat in Hackney.", us: "We just moved into an apartment in Brooklyn.", au: "We've just moved into a unit near the beach." },
  },
  {
    id: "fuel",
    idea: "Where you fill up the car",
    uk: "Petrol station",
    us: "Gas station",
    au: "Servo",
    note: "'Servo' (service station) is casual Australian. 'Petrol station' works there too.",
    say: { uk: "Let's stop at the petrol station.", us: "Let's stop at the gas station.", au: "Pull into the servo, I need a pie." },
  },
  {
    id: "afternoon",
    idea: "Later today, after lunch",
    uk: "Afternoon",
    us: "Afternoon",
    au: "Arvo",
    note: "'Arvo' is informal. Plenty of Australians say 'afternoon' in formal settings.",
    say: { uk: "See you this afternoon.", us: "See you this afternoon.", au: "See ya this arvo." },
  },
  {
    id: "football",
    idea: "The round-ball game",
    uk: "Football",
    us: "Soccer",
    au: "Soccer",
    note: "In Australia 'footy' can mean AFL or rugby league depending on the state, so 'soccer' keeps it clear.",
    say: { uk: "Are you watching the football tonight?", us: "Are you watching the soccer game tonight?", au: "Are you watching the soccer tonight?" },
  },
  {
    id: "friend",
    idea: "Your friend",
    uk: "Mate",
    us: "Buddy",
    au: "Mate",
    note: "'Mate' is everywhere in the UK and Australia. In the US you'll hear 'buddy', 'dude' or 'man', depending on the crowd.",
    say: { uk: "Cheers, mate.", us: "Thanks, buddy.", au: "Cheers, mate." },
  },
  {
    id: "jumper",
    idea: "A warm knitted top",
    uk: "Jumper",
    us: "Sweater",
    au: "Jumper",
    note: "Ask for a 'jumper' in the US and you might get a pinafore dress.",
    say: { uk: "Grab a jumper, it's freezing.", us: "Grab a sweater, it's freezing.", au: "Grab a jumper, it's freezing." },
  },
  {
    id: "fries",
    idea: "Long fried potatoes",
    uk: "Chips",
    us: "Fries",
    au: "Hot chips",
    note: "Australians call crisps 'chips' too, so 'hot chips' tells them apart.",
    say: { uk: "Fish and chips, please.", us: "Can I get fries with that?", au: "Large hot chips with chicken salt, thanks." },
  },
  {
    id: "sweets",
    idea: "Sugary treats",
    uk: "Sweets",
    us: "Candy",
    au: "Lollies",
    note: "In the UK a 'lolly' is usually an ice lolly on a stick.",
    say: { uk: "Do you want some sweets?", us: "Do you want some candy?", au: "Want some lollies?" },
  },
  {
    id: "flipflops",
    idea: "Rubber summer sandals",
    uk: "Flip-flops",
    us: "Flip-flops",
    au: "Thongs",
    note: "Yes, really. In Australia, thongs go on your feet.",
    say: { uk: "I forgot my flip-flops.", us: "I forgot my flip-flops.", au: "I forgot my thongs." },
  },
  {
    id: "holiday",
    idea: "Time off to travel",
    uk: "Holiday",
    us: "Vacation",
    au: "Holiday",
    note: "Americans use 'the holidays' for the end-of-year season.",
    say: { uk: "We're going on holiday to Spain.", us: "We're going on vacation to Mexico.", au: "We're going on a holiday up the coast." },
  },
];

/* ── Slang and everyday expressions ────────────────────────────────────── */

export type Expression = {
  id: string;
  accent: AccentId;
  text: string;
  meaning: string;
  formality: Formality;
  /** When to use it, in one line. */
  when: string;
  example: string;
  /** Optional caution. */
  careful?: string;
  /** Rough age vibe. */
  vibe?: string;
};

export const EXPRESSIONS: Expression[] = [
  { id: "brilliant", accent: "uk", text: "That's brilliant.", meaning: "That's great.", formality: "everyday", when: "Good news, a nice surprise, a clever idea.", example: "You got the job? That's brilliant!" },
  { id: "knackered", accent: "uk", text: "I'm knackered.", meaning: "I'm exhausted.", formality: "casual", when: "With friends, after a long day.", example: "Double shift today. I'm absolutely knackered." },
  { id: "cheers", accent: "uk", text: "Cheers.", meaning: "Thanks. Also: bye.", formality: "everyday", when: "Thanking the barista, ending a message.", example: "Cheers for holding the door." },
  { id: "cuppa", accent: "uk", text: "Fancy a cuppa?", meaning: "Would you like a cup of tea?", formality: "casual", when: "Offering tea. Also a way of saying 'let's chat'.", example: "Rough day? Sit down, fancy a cuppa?" },
  { id: "gutted", accent: "uk", text: "I'm gutted.", meaning: "I'm really disappointed.", formality: "casual", when: "When something goes wrong for you.", example: "They sold out of tickets. I'm gutted." },
  { id: "chuffed", accent: "uk", text: "I'm chuffed.", meaning: "I'm really pleased.", formality: "casual", when: "Proud of something, quietly happy.", example: "Passed my driving test! Well chuffed." },
  { id: "not-bad", accent: "uk", text: "Not bad at all.", meaning: "Really good, actually.", formality: "everyday", when: "British understatement: sounds mild, means a lot.", example: "Your presentation? Not bad at all." },
  { id: "peak", accent: "uk", text: "That's peak.", meaning: "That's bad luck.", formality: "slang", when: "London youth slang, among friends.", example: "Missed the last train? That's peak.", vibe: "Gen Z, London" },
  { id: "innit", accent: "uk", text: "Innit.", meaning: "Isn't it? / Right?", formality: "slang", when: "Agreeing casually. Very informal.", example: "Cold today. — Innit.", careful: "Can sound like you're putting it on. Use with people who say it." },

  { id: "whats-up", accent: "us", text: "What's up?", meaning: "Hi, how's it going?", formality: "casual", when: "Greeting friends. 'Not much' is the usual answer.", example: "Hey, what's up? — Not much, you?" },
  { id: "im-down", accent: "us", text: "I'm down.", meaning: "I'm in. I'd like to.", formality: "casual", when: "Saying yes to a plan.", example: "Tacos after class? — I'm down." },
  { id: "my-bad", accent: "us", text: "My bad.", meaning: "Sorry, my mistake.", formality: "casual", when: "Small mistakes, not serious apologies.", example: "Oh, that was your seat? My bad." },
  { id: "beat", accent: "us", text: "I'm beat.", meaning: "I'm exhausted.", formality: "casual", when: "After a long day or workout.", example: "Long flight. I'm beat." },
  { id: "rain-check", accent: "us", text: "Can I take a rain check?", meaning: "Can we do it another time?", formality: "everyday", when: "Politely postponing an invite.", example: "Dinner tonight? Can I take a rain check? Swamped at work." },
  { id: "touch-base", accent: "us", text: "Let's touch base.", meaning: "Let's check in with each other.", formality: "work", when: "Work chats and emails.", example: "Let's touch base Thursday about the launch." },
  { id: "low-key", accent: "us", text: "Low-key", meaning: "Kind of; secretly.", formality: "slang", when: "Admitting something softly.", example: "I low-key love this song.", vibe: "Gen Z" },
  { id: "bet", accent: "us", text: "Bet.", meaning: "OK, deal. Sounds good.", formality: "slang", when: "Agreeing to a plan, very casually.", example: "Meet at 7? — Bet.", vibe: "Gen Z", careful: "Too casual for work or people you don't know well." },
  { id: "for-real", accent: "us", text: "For real?", meaning: "Really? Are you serious?", formality: "casual", when: "Reacting to surprising news.", example: "You met her? For real?" },

  { id: "no-worries", accent: "au", text: "No worries, mate.", meaning: "No problem. You're welcome.", formality: "everyday", when: "Answering thanks or sorry. Used constantly.", example: "Thanks for the lift! — No worries, mate." },
  { id: "how-ya-going", accent: "au", text: "How ya going?", meaning: "How are you?", formality: "casual", when: "Greeting anyone, even shop staff.", example: "How ya going? — Good thanks, you?" },
  { id: "arvo", accent: "au", text: "See you this arvo.", meaning: "See you this afternoon.", formality: "casual", when: "Making plans for later today.", example: "Footy training's on. See you this arvo." },
  { id: "reckon", accent: "au", text: "I reckon...", meaning: "I think...", formality: "everyday", when: "Giving an opinion. Common in the UK too.", example: "I reckon it'll rain later." },
  { id: "stoked", accent: "au", text: "I'm stoked.", meaning: "I'm really happy.", formality: "casual", when: "Big excitement. Also used in the US.", example: "Got the sharehouse! So stoked." },
  { id: "keen", accent: "au", text: "Keen?", meaning: "Do you want to? Are you up for it?", formality: "casual", when: "Inviting someone.", example: "Beach tomorrow, keen?" },
  { id: "too-easy", accent: "au", text: "Too easy.", meaning: "No problem at all.", formality: "casual", when: "Agreeing to a small request.", example: "Can you grab milk? — Too easy." },
  { id: "yeah-nah", accent: "au", text: "Yeah, nah.", meaning: "No (said politely).", formality: "casual", when: "Softening a no. 'Nah, yeah' means yes.", example: "Coming out tonight? — Yeah, nah, I'm wrecked." },
  { id: "shell-be-right", accent: "au", text: "She'll be right.", meaning: "It'll be fine.", formality: "casual", when: "Reassuring someone, or shrugging off a problem.", example: "Bit of rain? She'll be right." },
];

/* ── Vocabulary flashcards ─────────────────────────────────────────────── */

export type Word = { id: string; accent: AccentId; word: string; ipa: string; meaning: string; example: string; elsewhere?: string; set: string };

const BASE_WORDS: Word[] = [
  { id: "knackered", accent: "uk", word: "knackered", ipa: "/ˈnækəd/", meaning: "Extremely tired.", example: "I'm knackered after that hike.", elsewhere: "US: beat · AU: wrecked", set: "Feelings" },
  { id: "chuffed", accent: "uk", word: "chuffed", ipa: "/tʃʌft/", meaning: "Very pleased.", example: "She was chuffed with her results.", set: "Feelings" },
  { id: "skint", accent: "uk", word: "skint", ipa: "/skɪnt/", meaning: "Having no money.", example: "Can't come out, I'm skint till payday.", elsewhere: "US: broke", set: "Money" },
  { id: "quid", accent: "uk", word: "quid", ipa: "/kwɪd/", meaning: "A pound (£1). Same in plural.", example: "It's only five quid.", elsewhere: "US: bucks", set: "Money" },
  { id: "fortnight", accent: "uk", word: "fortnight", ipa: "/ˈfɔːtnaɪt/", meaning: "Two weeks.", example: "I'm away for a fortnight.", elsewhere: "AU: fortnight · US: two weeks", set: "Time" },
  { id: "brolly", accent: "uk", word: "brolly", ipa: "/ˈbrɒli/", meaning: "Umbrella.", example: "Take a brolly, it's chucking it down.", set: "Everyday" },
  { id: "queue", accent: "uk", word: "queue", ipa: "/kjuː/", meaning: "A line of people waiting.", example: "The queue for the loo was massive.", elsewhere: "US: line", set: "Everyday" },
  { id: "cheeky", accent: "uk", word: "cheeky", ipa: "/ˈtʃiːki/", meaning: "Playfully rude, or a small treat.", example: "Fancy a cheeky Nando's?", set: "Slang" },

  { id: "rain-check", accent: "us", word: "rain check", ipa: "/ˈreɪn ˌtʃek/", meaning: "A promise to do something later.", example: "Can I take a rain check on lunch?", set: "Plans" },
  { id: "sidewalk", accent: "us", word: "sidewalk", ipa: "/ˈsaɪdwɔːk/", meaning: "The path beside a road.", example: "Stay on the sidewalk.", elsewhere: "UK: pavement · AU: footpath", set: "City" },
  { id: "sketchy", accent: "us", word: "sketchy", ipa: "/ˈsketʃi/", meaning: "Suspicious or unsafe.", example: "That alley looks sketchy.", set: "Slang" },
  { id: "bummer", accent: "us", word: "bummer", ipa: "/ˈbʌmɚ/", meaning: "A disappointing thing.", example: "The concert's cancelled? Bummer.", set: "Feelings" },
  { id: "ballpark", accent: "us", word: "ballpark", ipa: "/ˈbɔːlpɑːrk/", meaning: "A rough estimate.", example: "Can you give me a ballpark figure?", set: "Work" },
  { id: "check", accent: "us", word: "check", ipa: "/tʃek/", meaning: "The bill at a restaurant.", example: "Could we get the check?", elsewhere: "UK & AU: bill", set: "Eating out" },
  { id: "freshman", accent: "us", word: "freshman", ipa: "/ˈfreʃmən/", meaning: "A first-year student.", example: "She's a freshman at NYU.", elsewhere: "UK: fresher", set: "Campus" },

  { id: "arvo", accent: "au", word: "arvo", ipa: "/ˈɐːvəʉ/", meaning: "Afternoon.", example: "Catch you this arvo.", set: "Time" },
  { id: "servo", accent: "au", word: "servo", ipa: "/ˈsɜːvəʉ/", meaning: "Service station.", example: "Grab some ice from the servo.", elsewhere: "UK: petrol station · US: gas station", set: "Around town" },
  { id: "brekkie", accent: "au", word: "brekkie", ipa: "/ˈbreki/", meaning: "Breakfast.", example: "Brekkie at the café?", set: "Food" },
  { id: "ute", accent: "au", word: "ute", ipa: "/juːt/", meaning: "A pickup truck.", example: "Chuck the boards in the ute.", elsewhere: "US: pickup", set: "Around town" },
  { id: "esky", accent: "au", word: "esky", ipa: "/ˈeski/", meaning: "A cooler box for drinks.", example: "Fill the esky, we're off to the beach.", elsewhere: "US: cooler", set: "Beach" },
  { id: "togs", accent: "au", word: "togs", ipa: "/tɒɡz/", meaning: "Swimwear (Queensland). Also 'swimmers', 'bathers'.", example: "Don't forget your togs.", set: "Beach" },
  { id: "sunnies", accent: "au", word: "sunnies", ipa: "/ˈsʌniz/", meaning: "Sunglasses.", example: "Has anyone seen my sunnies?", set: "Beach" },
  { id: "avo", accent: "au", word: "avo", ipa: "/ˈævəʉ/", meaning: "Avocado.", example: "Smashed avo on toast, thanks.", set: "Food" },
];

const MORE_WORDS: Word[] = [
  { id: "gutted", accent: "uk", word: "gutted", ipa: "/ˈɡʌtɪd/", meaning: "Really disappointed.", example: "I was gutted when the gig got cancelled.", set: "Feelings" },
  { id: "loo", accent: "uk", word: "loo", ipa: "/luː/", meaning: "Toilet.", example: "Where's the loo, please?", elsewhere: "US: restroom · AU: dunny (casual)", set: "Everyday" },
  { id: "chips", accent: "uk", word: "chips", ipa: "/tʃɪps/", meaning: "Thick fried potatoes.", example: "Fish and chips on the beach.", elsewhere: "US: fries · AU: chips (both kinds)", set: "Food" },
  { id: "flat", accent: "uk", word: "flat", ipa: "/flæt/", meaning: "A home on one floor of a building.", example: "My flat's above a bakery.", elsewhere: "US: apartment · AU: unit", set: "Home" },
  { id: "skive", accent: "uk", word: "skive", ipa: "/skaɪv/", meaning: "To avoid work or school.", example: "He skived off maths again.", elsewhere: "US: cut class · AU: wag", set: "Slang" },
  { id: "rubbish", accent: "uk", word: "rubbish", ipa: "/ˈrʌbɪʃ/", meaning: "Waste; also 'nonsense' or 'bad'.", example: "That film was rubbish.", elsewhere: "US: trash · AU: rubbish", set: "Everyday" },

  { id: "apartment", accent: "us", word: "apartment", ipa: "/əˈpɑːrtmənt/", meaning: "A home on one floor of a building.", example: "Our apartment has a tiny balcony.", elsewhere: "UK: flat · AU: unit", set: "Home" },
  { id: "fries", accent: "us", word: "fries", ipa: "/fraɪz/", meaning: "Thin fried potato sticks.", example: "Can I get fries with that?", elsewhere: "UK & AU: chips", set: "Eating out" },
  { id: "restroom", accent: "us", word: "restroom", ipa: "/ˈrestruːm/", meaning: "A public toilet.", example: "The restroom is down the hall.", elsewhere: "UK: loo · AU: toilet", set: "City" },
  { id: "awesome", accent: "us", word: "awesome", ipa: "/ˈɔːsəm/", meaning: "Great, really good.", example: "You got tickets? Awesome!", set: "Feelings" },
  { id: "line", accent: "us", word: "line", ipa: "/laɪn/", meaning: "People waiting one behind another.", example: "The line for coffee is out the door.", elsewhere: "UK: queue", set: "City" },
  { id: "vacation", accent: "us", word: "vacation", ipa: "/veɪˈkeɪʃən/", meaning: "Time off, a holiday trip.", example: "We're on vacation next week.", elsewhere: "UK & AU: holiday", set: "Plans" },
  { id: "cart", accent: "us", word: "cart", ipa: "/kɑːrt/", meaning: "A wheeled basket for shopping.", example: "Grab a cart, the store's huge.", elsewhere: "UK: trolley · AU: trolley", set: "City" },

  { id: "thongs", accent: "au", word: "thongs", ipa: "/θɒŋz/", meaning: "Flip-flops.", example: "Kick your thongs off at the door.", elsewhere: "UK: flip-flops · US: flip-flops", set: "Beach" },
  { id: "bottle-o", accent: "au", word: "bottle-o", ipa: "/ˈbɒtələʉ/", meaning: "A shop that sells alcohol.", example: "Grab some drinks from the bottle-o.", elsewhere: "UK: off-licence · US: liquor store", set: "Around town" },
  { id: "reckon", accent: "au", word: "reckon", ipa: "/ˈrekən/", meaning: "To think, to have an opinion.", example: "Reckon it'll rain later?", set: "Everyday" },
  { id: "unit", accent: "au", word: "unit", ipa: "/ˈjuːnət/", meaning: "A flat or apartment.", example: "We rent a two-bedroom unit near the beach.", elsewhere: "UK: flat · US: apartment", set: "Home" },
  { id: "maccas", accent: "au", word: "Maccas", ipa: "/ˈmækəz/", meaning: "McDonald's.", example: "Late-night Maccas run?", set: "Food" },
  { id: "heaps", accent: "au", word: "heaps", ipa: "/hiːps/", meaning: "A lot; very.", example: "Thanks heaps for the lift.", set: "Everyday" },
];

export const WORDS: Word[] = [...BASE_WORDS, ...MORE_WORDS];

/* ── Pronunciation ─────────────────────────────────────────────────────── */

export type Pron = { ipa: string; syllables: string[]; stress: number; respell: string };
export type PronItem = { id: string; word: string; tip: string; uk: Pron; us: Pron; au: Pron; focus: string };

export const PRONUNCIATION: PronItem[] = [
  {
    id: "water",
    word: "water",
    focus: "The T and the R",
    tip: "Americans and many Australians tap the T so it sounds like a quick D. Southern British English keeps a crisp T and drops the final R.",
    uk: { ipa: "/ˈwɔː.tə/", syllables: ["wa", "ter"], stress: 0, respell: "WAW-tuh" },
    us: { ipa: "/ˈwɑː.t̬ɚ/", syllables: ["wa", "ter"], stress: 0, respell: "WAH-der" },
    au: { ipa: "/ˈwoː.tə/", syllables: ["wa", "ter"], stress: 0, respell: "WOH-dah" },
  },
  {
    id: "advertisement",
    word: "advertisement",
    focus: "Where the stress lands",
    tip: "Same word, different beat. British and Australian speakers stress the second syllable; Americans hit the third.",
    uk: { ipa: "/ədˈvɜː.tɪs.mənt/", syllables: ["ad", "ver", "tise", "ment"], stress: 1, respell: "ad-VER-tiss-muhnt" },
    us: { ipa: "/ˌæd.vɚˈtaɪz.mənt/", syllables: ["ad", "ver", "tise", "ment"], stress: 2, respell: "ad-ver-TIZE-muhnt" },
    au: { ipa: "/ədˈvɜː.təs.mənt/", syllables: ["ad", "ver", "tise", "ment"], stress: 1, respell: "ad-VER-tuss-muhnt" },
  },
  {
    id: "schedule",
    word: "schedule",
    focus: "SH or SK",
    tip: "'Shed-yool' is traditional British. 'Sked-jool' is American and now common in Australia and with younger British speakers.",
    uk: { ipa: "/ˈʃed.juːl/", syllables: ["sche", "dule"], stress: 0, respell: "SHED-yool" },
    us: { ipa: "/ˈskedʒ.uːl/", syllables: ["sche", "dule"], stress: 0, respell: "SKEJ-ool" },
    au: { ipa: "/ˈskedʒ.uːl/", syllables: ["sche", "dule"], stress: 0, respell: "SKEJ-ool" },
  },
  {
    id: "tomato",
    word: "tomato",
    focus: "The middle vowel",
    tip: "The famous one. 'Toh-MAH-toh' in the UK and Australia, 'tuh-MAY-doh' in the US.",
    uk: { ipa: "/təˈmɑː.təʊ/", syllables: ["to", "ma", "to"], stress: 1, respell: "tuh-MAH-toh" },
    us: { ipa: "/təˈmeɪ.t̬oʊ/", syllables: ["to", "ma", "to"], stress: 1, respell: "tuh-MAY-doh" },
    au: { ipa: "/təˈmɐː.təʉ/", syllables: ["to", "ma", "to"], stress: 1, respell: "tuh-MAH-tuh" },
  },
  {
    id: "vitamin",
    word: "vitamin",
    focus: "Short or long I",
    tip: "British: 'VIT-uh-min'. American and Australian: 'VY-tuh-min'.",
    uk: { ipa: "/ˈvɪt.ə.mɪn/", syllables: ["vi", "ta", "min"], stress: 0, respell: "VIT-uh-min" },
    us: { ipa: "/ˈvaɪ.t̬ə.mɪn/", syllables: ["vi", "ta", "min"], stress: 0, respell: "VY-tuh-min" },
    au: { ipa: "/ˈvaɪ.tə.mən/", syllables: ["vi", "ta", "min"], stress: 0, respell: "VY-tuh-muhn" },
  },
  {
    id: "dance",
    word: "dance",
    focus: "The A in 'dance'",
    tip: "Southern England says 'dahnce'. Americans say 'dance' with the vowel in 'cat'. Australians mostly say 'dance' too, though you'll hear 'dahnce' in South Australia.",
    uk: { ipa: "/dɑːns/", syllables: ["dance"], stress: 0, respell: "DAHNSS" },
    us: { ipa: "/dæns/", syllables: ["dance"], stress: 0, respell: "DANSS" },
    au: { ipa: "/dæns/", syllables: ["dance"], stress: 0, respell: "DANSS" },
  },
];

/* ── Listening ─────────────────────────────────────────────────────────── */

export type Line = { who: string; text: string };
export type Question =
  | { kind: "choice"; prompt: string; options: string[]; answer: number; why: string }
  | { kind: "gap"; before: string; after: string; options: string[]; answer: number; why: string };

export type Clip = { id: string; accent: AccentId; title: string; setting: string; ms: number; lines: Line[]; questions: Question[]; level: string };

const BASE_CLIPS: Clip[] = [
  {
    id: "uk-cafe",
    accent: "uk",
    title: "Takeaway flat white",
    setting: "A café near Borough Market",
    level: "Small talk",
    ms: 14000,
    lines: [
      { who: "Barista", text: "Alright? What can I get you?" },
      { who: "Customer", text: "Could I get a flat white, please?" },
      { who: "Barista", text: "Course. Eat in or take away?" },
      { who: "Customer", text: "Take away, cheers." },
      { who: "Barista", text: "Lovely. That's three pound eighty." },
    ],
    questions: [
      { kind: "choice", prompt: "Where will the customer drink their coffee?", options: ["At the café", "Somewhere else", "They don't say"], answer: 1, why: "'Take away' means they're taking it with them." },
      { kind: "gap", before: "Course. Eat in or", after: "away?", options: ["take", "go", "carry"], answer: 0, why: "In the UK it's 'take away'. In the US you'd hear 'for here or to go?'" },
      { kind: "choice", prompt: "What does the barista mean by 'Alright?'", options: ["Are you hurt?", "Hello, how are you?", "Is that everything?"], answer: 1, why: "'Alright?' is a casual British hello. Reply with 'Yeah, good thanks'." },
    ],
  },
  {
    id: "us-gate",
    accent: "us",
    title: "Gate change at JFK",
    setting: "Terminal 4 announcement",
    level: "Everyday life",
    ms: 15000,
    lines: [
      { who: "Announcer", text: "Attention passengers on flight two-eighteen to Denver." },
      { who: "Announcer", text: "Your flight will now depart from gate B-twelve." },
      { who: "Announcer", text: "Boarding begins in about twenty minutes." },
      { who: "Announcer", text: "Please have your boarding pass and ID ready." },
    ],
    questions: [
      { kind: "choice", prompt: "What changed?", options: ["The departure time", "The gate", "The destination"], answer: 1, why: "The flight now leaves from gate B12." },
      { kind: "gap", before: "Boarding begins in about", after: "minutes.", options: ["twelve", "twenty", "thirty"], answer: 1, why: "Listen for 'twenty'. Americans often tap the T: 'twenny'." },
      { kind: "choice", prompt: "What should passengers have ready?", options: ["Boarding pass and ID", "Bags and tickets", "Passport and visa"], answer: 0, why: "'Have your boarding pass and ID ready.'" },
    ],
  },
  {
    id: "au-beach",
    accent: "au",
    title: "Beach this arvo?",
    setting: "Voice note from a flatmate",
    level: "Small talk",
    ms: 13000,
    lines: [
      { who: "Mia", text: "Hey, you keen for the beach this arvo?" },
      { who: "Josh", text: "Yeah, nah, I've got work till four." },
      { who: "Mia", text: "No worries, we'll be at Bronte till sunset." },
      { who: "Mia", text: "Bring your togs and grab ice from the servo." },
    ],
    questions: [
      { kind: "choice", prompt: "Can Josh go to the beach this afternoon?", options: ["Yes, straight away", "Not until after four", "No, not today"], answer: 1, why: "'Yeah, nah' is a no for now, but Mia says they'll be there till sunset." },
      { kind: "gap", before: "Bring your", after: "and grab ice from the servo.", options: ["thongs", "togs", "sunnies"], answer: 1, why: "'Togs' are swimwear." },
      { kind: "choice", prompt: "What's a 'servo'?", options: ["A café", "A service station", "A surf shop"], answer: 1, why: "'Servo' is short for service station." },
    ],
  },
];

const MORE_CLIPS: Clip[] = [
  {
    id: "uk-tube",
    accent: "uk",
    title: "Mind the gap",
    setting: "Platform announcement, King's Cross",
    level: "Everyday life",
    ms: 12000,
    lines: [
      { who: "Announcer", text: "The next train to arrive at platform two is for Brixton." },
      { who: "Announcer", text: "Please mind the gap between the train and the platform." },
      { who: "Announcer", text: "Change here for the Northern line." },
    ],
    questions: [
      { kind: "choice", prompt: "Where is the next train going?", options: ["Brixton", "Bristol", "Barking"], answer: 0, why: "'The next train... is for Brixton.'" },
      { kind: "gap", before: "Please mind the", after: "between the train and the platform.", options: ["step", "gap", "doors"], answer: 1, why: "'Mind the gap' is the famous Tube warning." },
      { kind: "choice", prompt: "What does 'change here' mean?", options: ["Swap trains here", "Get your money back", "Wait here"], answer: 0, why: "To 'change' is to swap to another line." },
    ],
  },
  {
    id: "us-diner",
    accent: "us",
    title: "Booth for two",
    setting: "A diner off Route 66",
    level: "Small talk",
    ms: 13000,
    lines: [
      { who: "Server", text: "Hey folks, can I start you off with something to drink?" },
      { who: "Guest", text: "Could I get an iced tea, please?" },
      { who: "Server", text: "Sure thing. Sweet or unsweet?" },
      { who: "Guest", text: "Unsweet, thanks. And can we get the check when you get a chance?" },
    ],
    questions: [
      { kind: "choice", prompt: "What does the guest order to drink?", options: ["Hot tea", "Iced tea", "Coffee"], answer: 1, why: "'Could I get an iced tea, please?'" },
      { kind: "gap", before: "Can we get the", after: "when you get a chance?", options: ["bill", "check", "receipt"], answer: 1, why: "Americans ask for 'the check'." },
      { kind: "choice", prompt: "What does 'sure thing' mean?", options: ["Of course", "I'm not sure", "One thing only"], answer: 0, why: "'Sure thing' is a friendly 'of course'." },
    ],
  },
  {
    id: "au-cafe",
    accent: "au",
    title: "Brekkie order",
    setting: "A café in Fitzroy",
    level: "Small talk",
    ms: 12000,
    lines: [
      { who: "Barista", text: "Morning! What can I get ya?" },
      { who: "Customer", text: "Can I grab a flat white and the smashed avo, thanks?" },
      { who: "Barista", text: "No worries. Want a poached egg on that?" },
      { who: "Customer", text: "Yeah, go on. Ta!" },
    ],
    questions: [
      { kind: "choice", prompt: "What food does the customer order?", options: ["Smashed avocado", "A bacon roll", "Pancakes"], answer: 0, why: "'Smashed avo' is smashed avocado on toast." },
      { kind: "gap", before: "Can I", after: "a flat white?", options: ["take", "grab", "have got"], answer: 1, why: "'Can I grab' is a casual way to order." },
      { kind: "choice", prompt: "What does 'ta' mean?", options: ["Goodbye", "Thanks", "Yes"], answer: 1, why: "'Ta' is a short, casual thanks." },
    ],
  },
];

export const CLIPS: Clip[] = [...BASE_CLIPS, ...MORE_CLIPS];

/* ── Conversation scenarios ────────────────────────────────────────────── */

export type Turn = { from: "them" | "you"; text: string; options?: { text: string; note?: string; best?: boolean }[] };

export type Scenario = {
  id: string;
  accent: AccentId;
  title: string;
  where: string;
  minutes: number;
  level: string;
  partner: { name: string; role: string };
  goal: string;
  turns: Turn[];
  locked?: boolean;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "coffee-london",
    accent: "uk",
    title: "Ordering coffee",
    where: "A café in Shoreditch",
    minutes: 4,
    level: "Small talk",
    partner: { name: "Sam", role: "Barista" },
    goal: "Order a drink, choose eat in or take away, and pay.",
    turns: [
      { from: "them", text: "Hiya! What can I get you?" },
      {
        from: "you",
        text: "",
        options: [
          { text: "Could I get a flat white, please?", best: true, note: "Polite and natural. 'Could I get' is very common in British cafés." },
          { text: "I want a flat white.", note: "Understood, but sounds a bit blunt in the UK. Add 'please' or start with 'Could I'." },
          { text: "Gimme a flat white.", note: "Too casual for a stranger." },
        ],
      },
      { from: "them", text: "Course. Eat in or take away?" },
      {
        from: "you",
        text: "",
        options: [
          { text: "Take away, please.", best: true, note: "Exactly what a Londoner would say." },
          { text: "To go, please.", note: "Totally understood, just more American." },
          { text: "Take out.", note: "'Takeout' is American for food you collect." },
        ],
      },
      { from: "them", text: "Lovely. Anything else? The almond croissants just came out." },
      {
        from: "you",
        text: "",
        options: [
          { text: "Go on then, I'll have one.", best: true, note: "'Go on then' is a very British way to give in to a treat." },
          { text: "No, that's everything, thanks.", best: true, note: "Polite and clear." },
          { text: "No.", note: "A bare 'no' can sound cold. Add 'thanks'." },
        ],
      },
      { from: "them", text: "Perfect. That's six pound twenty. Tap whenever you're ready." },
      {
        from: "you",
        text: "",
        options: [
          { text: "Cheers!", best: true, note: "Thanks and goodbye in one word." },
          { text: "Thank you very much indeed.", note: "Correct, but very formal for a café." },
        ],
      },
      { from: "them", text: "Ta, have a good one!" },
    ],
  },
  {
    id: "airport-us",
    accent: "us",
    title: "Navigating an American airport",
    where: "JFK, Terminal 4",
    minutes: 5,
    level: "Everyday life",
    partner: { name: "Jordan", role: "Gate agent" },
    goal: "Ask about a gate change and your seat.",
    turns: [
      { from: "them", text: "Hi there, how can I help you?" },
      {
        from: "you",
        text: "",
        options: [
          { text: "Hi! Is this the gate for Denver? My app says B12.", best: true, note: "Clear and friendly. Americans like getting to the point." },
          { text: "Excuse me, sorry to bother you, I was wondering if possibly...", note: "Polite, but long. Short and friendly works better here." },
        ],
      },
      { from: "them", text: "Yep, you're in the right place. We start boarding in about twenty minutes." },
      {
        from: "you",
        text: "",
        options: [
          { text: "Awesome. Could I switch to a window seat?", best: true, note: "'Awesome' is a natural, upbeat American reply." },
          { text: "Brilliant. Can I change my seat?", note: "Works, but 'brilliant' sounds British." },
        ],
      },
      { from: "them", text: "Let me check... I've got 14A. Does that work?" },
      { from: "you", text: "", options: [{ text: "Perfect, thank you so much!", best: true, note: "Warm and natural." }, { text: "That is acceptable.", note: "Sounds robotic." }] },
      { from: "them", text: "You're all set. Have a great flight!" },
    ],
  },
  {
    id: "uni-au",
    accent: "au",
    title: "Studying in Australia",
    where: "O-Week, University of Melbourne",
    minutes: 5,
    level: "Small talk",
    partner: { name: "Mia", role: "Student buddy" },
    goal: "Introduce yourself and make plans.",
    turns: [
      { from: "them", text: "Hey! How ya going? You new?" },
      { from: "you", text: "", options: [{ text: "Good, thanks! Yeah, first week. I'm doing commerce.", best: true, note: "Answer 'how ya going' with how you are, then add something." }, { text: "I am going to the library.", note: "'How ya going?' means 'how are you?', not 'where are you going?'" }] },
      { from: "them", text: "Nice one. A few of us are grabbing lunch this arvo. Keen?" },
      { from: "you", text: "", options: [{ text: "Yeah, keen! Where are you heading?", best: true, note: "'Keen' back to them is perfect." }, { text: "What is an arvo?", note: "Fair question! 'Arvo' means afternoon." }] },
      { from: "them", text: "Probably the dumpling place on Swanston. Meet at the clock tower at one?" },
      { from: "you", text: "", options: [{ text: "Too easy. See you then!", best: true, note: "'Too easy' means no problem at all." }, { text: "Affirmative.", note: "Sounds like a robot." }] },
      { from: "them", text: "Legend. See ya!" },
    ],
  },
  { id: "meet-new", accent: "au", title: "Meeting new people", where: "A sharehouse barbie", minutes: 4, level: "Small talk", partner: { name: "Kai", role: "Flatmate's friend" }, goal: "Introduce yourself and keep the chat going.", turns: [
      { from: "them", text: "G'day! You must be the new flatmate. I'm Kai." },
      { from: "you", text: "", options: [{ text: "Hey Kai, nice to meet you! Yeah, I just moved in.", best: true, note: "Friendly and easy. Aussies keep intros relaxed." }, { text: "Good day to you, sir.", note: "Far too formal for a barbie." }] },
      { from: "them", text: "Legend. Where are you from originally?" },
      { from: "you", text: "", options: [{ text: "I'm from Pune. Still getting used to the accent, to be honest.", best: true, note: "Sharing a little keeps the chat going." }, { text: "India.", note: "Fine, but add a detail so they can ask more." }] },
      { from: "them", text: "Ha, you'll be saying 'arvo' in no time. Grab a sausage, mate." },
      { from: "you", text: "", options: [{ text: "Cheers, don't mind if I do!", best: true, note: "Warm and natural." }, { text: "I will consume one sausage.", note: "Sounds like a robot." }] },
      { from: "them", text: "Good on ya. Welcome to the house!" },
    ] },
  { id: "interview-us", accent: "us", title: "Attending a job interview", where: "A startup in Austin", minutes: 8, level: "Real conversations", partner: { name: "Priya", role: "Hiring manager" }, goal: "Talk about yourself with confidence.", turns: [
      { from: "them", text: "Thanks for coming in. So, tell me a little about yourself." },
      { from: "you", text: "", options: [{ text: "Sure! I'm a product designer with three years in fintech, and I love simplifying messy problems.", best: true, note: "Role, experience and a hook, in one breath." }, { text: "I was born in 2001 and went to school in Delhi...", note: "Too far back. Start with what you do now." }] },
      { from: "them", text: "Nice. What would you say is your biggest strength?" },
      { from: "you", text: "", options: [{ text: "I'm good at turning feedback into quick, testable changes. Last quarter that cut drop-off by 20%.", best: true, note: "A strength plus proof." }, { text: "I'm a perfectionist.", note: "A cliché. Give a real example." }] },
      { from: "them", text: "Love that. Any questions for me?" },
      { from: "you", text: "", options: [{ text: "What does success look like in the first ninety days?", best: true, note: "Shows you're already thinking about the job." }, { text: "No, I'm good.", note: "Always ask at least one question." }] },
      { from: "them", text: "Great question. We'll touch base by Friday. Thanks again!" },
    ], locked: true },
  { id: "explore-london", accent: "uk", title: "Exploring London", where: "Asking for directions in Soho", minutes: 5, level: "Everyday life", partner: { name: "Ollie", role: "Local" }, goal: "Ask the way and understand the answer.", turns: [
      { from: "them", text: "You alright? You look a bit lost." },
      { from: "you", text: "", options: [{ text: "Yeah, sorry, could you tell me how to get to Covent Garden?", best: true, note: "A 'sorry' first is very British." }, { text: "Where is Covent Garden?", note: "Fine, but softer is more natural here." }] },
      { from: "them", text: "Course. Go to the end of the road, turn left, and it's about five minutes." },
      { from: "you", text: "", options: [{ text: "Brilliant, is it walkable or should I get the Tube?", best: true, note: "'Brilliant' fits perfectly here." }, { text: "Repeat please.", note: "Sounds abrupt. Try 'Sorry, could you say that again?'" }] },
      { from: "them", text: "Honestly, it's quicker to walk. You can't miss it." },
      { from: "you", text: "", options: [{ text: "Cheers, that's really kind.", best: true, note: "Thanks, the British way." }] },
      { from: "them", text: "No worries. Enjoy!" },
    ] },
  { id: "small-talk-uk", accent: "uk", title: "Making small talk", where: "Waiting for a delayed train", minutes: 3, level: "Small talk", partner: { name: "Margaret", role: "Fellow commuter" }, goal: "Chat about the weather, the British way.", turns: [
      { from: "them", text: "Another delay. Typical, isn't it?" },
      { from: "you", text: "", options: [{ text: "Honestly. And it's absolutely freezing out here.", best: true, note: "Agreeing and adding the weather: textbook British small talk." }, { text: "I don't know.", note: "Closes the chat down." }] },
      { from: "them", text: "Supposed to rain all week, apparently." },
      { from: "you", text: "", options: [{ text: "Of course it is. At least it's not snowing, I suppose.", best: true, note: "Mild complaining, then a silver lining. Very British." }, { text: "Weather is bad.", note: "Correct, but flat." }] },
      { from: "them", text: "Ha, don't jinx it! Oh, here it comes." },
      { from: "you", text: "", options: [{ text: "Finally! Have a good one.", best: true, note: "A friendly way to wrap up." }] },
      { from: "them", text: "You too, love." },
    ] },
  { id: "meeting-us", accent: "us", title: "A professional meeting", where: "Monday stand-up", minutes: 6, level: "Real conversations", partner: { name: "Dev", role: "Team lead" }, goal: "Give a quick update and ask a question.", turns: [
      { from: "them", text: "Morning, everyone. Let's go around. How's your week looking?" },
      { from: "you", text: "", options: [{ text: "Pretty good! I shipped the onboarding fix yesterday and I'm on the checkout bug today.", best: true, note: "Done, doing, clear and short." }, { text: "I have been doing many things.", note: "Too vague for a stand-up." }] },
      { from: "them", text: "Nice. Any blockers?" },
      { from: "you", text: "", options: [{ text: "One: I need API access from the platform team. Could you loop them in?", best: true, note: "Names the blocker and asks for help." }, { text: "No problem.", note: "'No problem' doesn't answer the question." }] },
      { from: "them", text: "Sure, I'll ping them after this. Anything else?" },
      { from: "you", text: "", options: [{ text: "That's it from me. Thanks!", best: true, note: "Clean hand-off." }] },
      { from: "them", text: "Awesome, thanks. Next up!" },
    ], locked: true },
];

/* ── Grammar ───────────────────────────────────────────────────────────── */

export type GrammarItem = { id: string; topic: string; prompt: string; options: string[]; answer: number; why: string; varies?: Partial<Record<AccentId, string>> };

export const GRAMMAR: GrammarItem[] = [
  {
    id: "have-got",
    topic: "Have you got / Do you have",
    prompt: "In a London shop: “Excuse me, ___ any oat milk?”",
    options: ["have you got", "do you got", "have you"],
    answer: 0,
    why: "'Have you got' is very British. 'Do you have' works everywhere and is the American default.",
    varies: { uk: "Have you got any oat milk?", us: "Do you have any oat milk?", au: "Have you got any oat milk?" },
  },
  {
    id: "yet",
    topic: "Present perfect with 'yet'",
    prompt: "Your flatmate asks: “___ dinner yet?”",
    options: ["Have you had", "Did you had", "Are you having"],
    answer: 0,
    why: "'Have you had dinner yet?' is standard everywhere. Americans also say 'Did you have dinner yet?'",
    varies: { uk: "Have you had dinner yet?", us: "Did you eat yet?", au: "Have you had dinner yet?" },
  },
  {
    id: "weekend",
    topic: "At / on the weekend",
    prompt: "“What are you doing ___ the weekend?”",
    options: ["at", "on", "in"],
    answer: 1,
    why: "'On the weekend' is American and Australian. British speakers usually say 'at the weekend'. Both are correct.",
    varies: { uk: "at the weekend", us: "on the weekend", au: "on the weekend" },
  },
  {
    id: "team",
    topic: "Collective nouns",
    prompt: "“The team ___ playing really well this season.”",
    options: ["is", "are", "both work"],
    answer: 2,
    why: "British English often treats groups as plural (the team are). American English uses singular (the team is).",
    varies: { uk: "The team are...", us: "The team is...", au: "The team is / are..." },
  },
  {
    id: "gotten",
    topic: "Got or gotten",
    prompt: "“Your English has ___ so much better.”",
    options: ["got", "gotten", "both work"],
    answer: 2,
    why: "'Gotten' is standard American. British English uses 'got'. Australians use both.",
    varies: { uk: "has got better", us: "has gotten better", au: "has got / gotten better" },
  },
];

/* ── Daily speaking prompts ────────────────────────────────────────────── */

/** One a day for the daily speaking challenge, in order. */
export const SPEAKING_PROMPTS = [
  "Describe your perfect weekend in three sentences.",
  "Tell a friend about the best meal you've had this month.",
  "Explain how to get from your home to the nearest shop.",
  "Talk about a film or show you'd recommend, and why.",
  "Describe your morning routine, from alarm to leaving home.",
  "Tell someone about a place you'd love to visit.",
  "Explain a hobby to someone who has never tried it.",
];
