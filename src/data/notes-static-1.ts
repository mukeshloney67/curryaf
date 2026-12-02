/** Static GK notes, part 1: history and polity. Keyed by the subtopic titles in STATIC_TOPICS. */
import type { NoteBody } from "./notes-index";

const FACT: [string, string, string] = ["Fact", "Answer", "Remember it as"];

export const STATIC_NOTES_1: Record<string, NoteBody> = {
  /* ── Ancient India ──────────────────────────────────────────────── */
  "Indus Valley Civilisation": {
    headline: "the indus valley.",
    dek: "planned cities, 4,500 years ago.",
    intro: "The Indus Valley (Harappan) Civilisation flourished in its mature phase from about 2600 to 1900 BCE across today's Pakistan and north-west India. It is known for planned cities, drains, standard weights and a script nobody has deciphered yet.",
    table: {
      cols: ["Site", "Where / found by", "Known for"],
      rows: [
        ["Harappa", "On the Ravi; Daya Ram Sahni, 1921", "the first site found, gives the name"],
        ["Mohenjo-daro", "On the Indus; R. D. Banerji, 1922", "the Great Bath, the dancing girl"],
        ["Lothal", "Gujarat", "a dockyard"],
        ["Kalibangan", "Rajasthan", "a ploughed field, fire altars"],
        ["Dholavira", "Gujarat", "water reservoirs; UNESCO site since 2021"],
      ],
    },
    sections: [
      ["City life", "Harappan towns were laid out on a grid, with baked-brick houses, covered drains and a raised citadel. Trade reached as far as Mesopotamia, and seals with animal figures were used to mark goods."],
      ["Indian sites", "Rakhigarhi in Haryana is the largest Harappan site in India. Ropar in Punjab, Banawali in Haryana and Surkotada in Gujarat are other sites that show up in exams."],
    ],
    trap: "The Great Bath is at Mohenjo-daro, not Harappa. The dockyard is at Lothal.",
    cheat: "Harappa 1921, Mohenjo-daro 1922, bath at Mohenjo-daro, dock at Lothal.",
    check: { q: "The dockyard of the Indus Valley Civilisation was found at which site?", opts: ["Kalibangan", "Lothal", "Harappa", "Banawali"], answer: 1, why: "Lothal in Gujarat had a dockyard, evidence of the Harappans' sea trade." },
    practice: "Indus Valley Civilisation",
  },
  "Vedic age": {
    headline: "the vedic age.",
    dek: "four Vedas and the ideas that came after them.",
    intro: "The Vedic age runs from about 1500 to 500 BCE. It is split into the Early (Rig Vedic) period and the Later Vedic period, and is named after the four Vedas composed in it.",
    table: {
      cols: ["Veda", "Contains", "Remember it as"],
      rows: [
        ["Rig Veda", "Hymns to the gods", "the oldest; has the Gayatri mantra"],
        ["Sama Veda", "Hymns set to melody", "the root of Indian music"],
        ["Yajur Veda", "Sacrificial formulas", "how to perform rituals"],
        ["Atharva Veda", "Charms, spells and remedies", "everyday life and medicine"],
        ["Upanishads", "Philosophy", "“Satyameva Jayate” is from the Mundaka"],
      ],
    },
    sections: [
      ["Early Vedic life", "In the Rig Vedic period people were mainly pastoral, cattle meant wealth, and tribes were led by a raja with assemblies called sabha and samiti. Indra, Agni and Varuna were important gods."],
      ["Later Vedic changes", "Settlement moved east into the Ganga plains, farming grew, iron came into use, and the varna system became more rigid. The Brahmanas, Aranyakas and Upanishads were composed in this period."],
    ],
    trap: "The Gayatri mantra is in the Rig Veda, not the Sama Veda. The Sama Veda is the one linked to music.",
    cheat: "Rig: hymns. Sama: songs. Yajur: rituals. Atharva: spells.",
    check: { q: "India's motto “Satyameva Jayate” comes from which text?", opts: ["Rig Veda", "Mundaka Upanishad", "Bhagavad Gita", "Atharva Veda"], answer: 1, why: "“Satyameva Jayate” (truth alone triumphs) is taken from the Mundaka Upanishad." },
  },
  "Buddhism and Jainism": {
    headline: "buddha and mahavira.",
    dek: "two teachers, one century, two lasting faiths.",
    intro: "Buddhism and Jainism both arose in the 6th–5th centuries BCE in the Ganga plains. Exams test the four big places in the Buddha's life, the councils, and the basic facts about Mahavira.",
    table: {
      cols: ["Event", "Place", "Remember it as"],
      rows: [
        ["Buddha's birth", "Lumbini (Nepal)", "Siddhartha of the Shakya clan"],
        ["Enlightenment", "Bodh Gaya", "under the Bodhi tree"],
        ["First sermon", "Sarnath", "the wheel of law set in motion"],
        ["Death (mahaparinirvana)", "Kushinagar", "the end of the cycle"],
        ["Fourth Buddhist council", "Kashmir, under Kanishka", "split into Mahayana and Hinayana"],
      ],
    },
    sections: [
      ["Buddhism", "The Buddha taught the Four Noble Truths and the Eightfold Path as a middle way between luxury and harsh self-denial. The first council was held at Rajagriha soon after his death, and the third at Pataliputra under Ashoka."],
      ["Jainism", "Mahavira, born near Vaishali, was the 24th and last tirthankara; Rishabhanatha was the first. Jainism stresses ahimsa (non-violence) and the three jewels: right faith, right knowledge and right conduct. It later split into the Digambara and Shvetambara sects."],
    ],
    trap: "The first sermon was at Sarnath, not Bodh Gaya. Bodh Gaya is where the Buddha attained enlightenment.",
    cheat: "Born Lumbini, enlightened Bodh Gaya, taught Sarnath, died Kushinagar.",
    check: { q: "Where was the Fourth Buddhist Council held?", opts: ["Rajagriha", "Vaishali", "Pataliputra", "Kashmir"], answer: 3, why: "The Fourth Council met in Kashmir under Kanishka; the Buddhist community split into Mahayana and Hinayana around this time." },
    practice: "Buddhism and Jainism",
  },
  "The Mauryas and Ashoka": {
    headline: "the mauryas.",
    dek: "India's first great empire, and the king who gave up war.",
    intro: "Chandragupta Maurya founded the Maurya empire around 321 BCE with the help of his adviser Chanakya (Kautilya). His grandson Ashoka ruled most of the subcontinent and turned to the Buddha's teaching after the Kalinga war.",
    table: {
      cols: FACT,
      rows: [
        ["Founder", "Chandragupta Maurya", "with Chanakya, author of the Arthashastra"],
        ["Greek envoy", "Megasthenes", "wrote Indica; sent by Seleucus"],
        ["Capital", "Pataliputra", "near modern Patna"],
        ["Turning point", "Kalinga war, about 261 BCE", "Ashoka turned to dhamma"],
        ["National emblem", "Lion Capital of Ashoka, Sarnath", "adopted on 26 January 1950"],
      ],
    },
    sections: [
      ["Ashoka's dhamma", "After the bloodshed at Kalinga, Ashoka gave up conquest and spread a moral code of tolerance and kindness through rock and pillar edicts across his empire. Most were written in Brahmi script, which James Prinsep deciphered in 1837."],
      ["Ashoka and Kashmir", "According to Kalhana's Rajatarangini, Ashoka founded the city of Srinagari in Kashmir. His son Mahendra and daughter Sanghamitra took Buddhism to Sri Lanka."],
    ],
    trap: "Megasthenes wrote Indica; Kautilya wrote the Arthashastra. Exams swap the authors.",
    cheat: "Chandragupta founds, Chanakya advises, Ashoka fights Kalinga then preaches.",
    check: { q: "Who deciphered the Brahmi script of Ashoka's edicts?", opts: ["Alexander Cunningham", "James Prinsep", "William Jones", "John Marshall"], answer: 1, why: "James Prinsep deciphered the Brahmi script in 1837, making Ashoka's edicts readable again." },
    practice: "Mauryan empire",
  },
  "The Gupta age": {
    headline: "the guptas.",
    dek: "the so-called golden age of ancient India.",
    intro: "The Gupta empire (about 320 to 550 CE) is often called the golden age of ancient India for its art, literature, mathematics and science. Chandragupta I started the Gupta era in 320 CE.",
    table: {
      cols: FACT,
      rows: [
        ["Gupta era begins", "320 CE", "Chandragupta I"],
        ["Samudragupta", "The Allahabad pillar inscription", "written by his court poet Harisena"],
        ["Chandragupta II", "Vikramaditya", "Kalidasa at his court"],
        ["Chinese visitor", "Fa-Hien (Faxian)", "came under Chandragupta II"],
        ["Nalanda", "Founded under Kumaragupta I", "a great centre of learning"],
      ],
    },
    sections: [
      ["Kings", "Samudragupta's conquests are described in the Allahabad (Prayag) pillar inscription, and the historian V. A. Smith called him the Napoleon of India. Chandragupta II, called Vikramaditya, defeated the Shakas in western India."],
      ["Science and art", "Aryabhata wrote the Aryabhatiya and suggested that the Earth rotates on its axis. Kalidasa wrote Abhijnanashakuntalam and Meghaduta. The Ajanta paintings and the iron pillar at Mehrauli date from around this time."],
    ],
    trap: "Fa-Hien came in the Gupta age; Hiuen Tsang came later, in Harsha's time. Don't swap the two Chinese travellers.",
    cheat: "Chandragupta I starts it, Samudragupta conquers, Vikramaditya hosts Kalidasa.",
    check: { q: "Who wrote the Allahabad pillar inscription praising Samudragupta?", opts: ["Kalidasa", "Harisena", "Banabhatta", "Aryabhata"], answer: 1, why: "Harisena, Samudragupta's court poet, composed the Allahabad pillar inscription." },
    practice: "Gupta empire",
  },

  /* ── Medieval India ─────────────────────────────────────────────── */
  "Delhi Sultanate": {
    headline: "the delhi sultanate.",
    dek: "five dynasties in 320 years.",
    intro: "The Delhi Sultanate lasted from 1206 to 1526 under five dynasties. It ended when Babur defeated Ibrahim Lodi at the First Battle of Panipat.",
    table: {
      cols: ["Dynasty", "From", "Remember it as"],
      rows: [
        ["Mamluk (Slave)", "1206", "Qutb-ud-din Aibak; Iltutmish; Razia"],
        ["Khalji", "1290", "Alauddin's market reforms"],
        ["Tughlaq", "1320", "Muhammad bin Tughlaq's experiments"],
        ["Sayyid", "1414", "short and weak"],
        ["Lodi", "1451", "Ibrahim Lodi lost at Panipat, 1526"],
      ],
    },
    sections: [
      ["Rulers to know", "Qutb-ud-din Aibak began the Qutub Minar, and Iltutmish completed it. Razia Sultan was the first and only woman to rule from Delhi. Alauddin Khalji fixed market prices and kept a large standing army."],
      ["Muhammad bin Tughlaq", "He moved the capital from Delhi to Daulatabad and back, and introduced token copper currency that failed. He is remembered as brilliant but unpractical."],
    ],
    trap: "Aibak started the Qutub Minar, but Iltutmish completed it. If the question asks who finished it, it's Iltutmish.",
    cheat: "Slave, Khalji, Tughlaq, Sayyid, Lodi: “some kings tried so long”.",
    check: { q: "Who was the first woman ruler of the Delhi Sultanate?", opts: ["Nur Jahan", "Razia Sultan", "Chand Bibi", "Rani Durgavati"], answer: 1, why: "Razia Sultan, daughter of Iltutmish, ruled from 1236 to 1240." },
  },
  "Vijayanagara Empire": {
    headline: "vijayanagara.",
    dek: "the southern empire with Hampi at its heart.",
    intro: "The Vijayanagara empire was founded in 1336 by the brothers Harihara and Bukka of the Sangama dynasty. Its capital, Vijayanagara (today's Hampi in Karnataka), was one of the largest cities in the world at its height.",
    table: {
      cols: FACT,
      rows: [
        ["Founded", "1336", "Harihara and Bukka"],
        ["Capital", "Vijayanagara (Hampi)", "on the Tungabhadra; a UNESCO site"],
        ["Greatest king", "Krishnadevaraya", "Tuluva dynasty"],
        ["Court poets", "The Ashtadiggajas", "eight great Telugu poets"],
        ["End of glory", "Battle of Talikota, 1565", "defeated by the Deccan sultanates"],
      ],
    },
    sections: [
      ["Krishnadevaraya", "Krishnadevaraya (1509–1529) was a strong ruler and a poet. He wrote Amuktamalyada in Telugu, and his court held eight poets known as the Ashtadiggajas."],
      ["Rivals", "Vijayanagara fought long wars with the Bahmani sultanate and the Deccan sultanates that followed it. The Portuguese traveller Domingo Paes described the city's markets and wealth."],
    ],
    trap: "Talikota was in 1565. Don't mix it up with the Second Battle of Panipat (1556) or Haldighati (1576).",
    cheat: "Harihara and Bukka found it in 1336, Krishnadevaraya peaks it, Talikota ends it in 1565.",
    check: { q: "Which battle in 1565 ended the glory of Vijayanagara?", opts: ["Panipat", "Talikota", "Haldighati", "Raichur"], answer: 1, why: "The Deccan sultanates defeated Vijayanagara at Talikota in 1565 and sacked the capital." },
    practice: "Vijayanagara",
  },
  "The Mughals": {
    headline: "the mughals.",
    dek: "six great emperors, in order.",
    intro: "The Mughal empire began when Babur won the First Battle of Panipat in 1526 and lasted, in name, until 1857. Its six great emperors ruled from Babur to Aurangzeb.",
    table: {
      cols: ["Emperor", "Ruled", "Remember it as"],
      rows: [
        ["Babur", "1526–1530", "Panipat I; wrote the Baburnama"],
        ["Humayun", "1530–1540, 1555–1556", "lost to Sher Shah Suri, came back"],
        ["Akbar", "1556–1605", "Panipat II, mansabdari, Din-i-Ilahi"],
        ["Jahangir", "1605–1627", "chain of justice; Kashmir's gardens"],
        ["Shah Jahan", "1628–1658", "Taj Mahal, Red Fort"],
      ],
    },
    sections: [
      ["Akbar", "Akbar won the Second Battle of Panipat in 1556, built a strong administration with the mansabdari system and Todar Mal's land revenue system, and followed a policy of tolerance, sulh-i-kul. Abul Fazl wrote the Akbarnama."],
      ["Aurangzeb and after", "Aurangzeb (1658–1707) pushed the empire to its largest size but spent decades at war in the Deccan. After him the empire weakened, and the last emperor, Bahadur Shah Zafar, was exiled to Rangoon after 1857."],
    ],
    trap: "Sher Shah Suri was not a Mughal. He drove Humayun out and ruled from 1540 to 1545, building the Grand Trunk Road and issuing the silver rupiya.",
    cheat: "Babur, Humayun, Akbar, Jahangir, Shah Jahan, Aurangzeb: “Black Horses Always Jump Sideways Accidentally”.",
    check: { q: "Who wrote the Akbarnama?", opts: ["Badauni", "Abul Fazl", "Faizi", "Birbal"], answer: 1, why: "Abul Fazl wrote the Akbarnama, the official history of Akbar's reign." },
  },
  "Bhakti and Sufi movements": {
    headline: "bhakti and sufi.",
    dek: "saints who sang their way past ritual.",
    intro: "The Bhakti and Sufi movements spread devotion to God through poetry and song, often in the people's own languages. Exams usually ask you to match a saint with a region, a work or a disciple.",
    table: {
      cols: ["Saint", "Known for", "Remember it as"],
      rows: [
        ["Kabir", "Dohas; Bijak", "against ritual of every kind"],
        ["Guru Nanak", "Founded Sikhism", "born at Talwandi, 1469"],
        ["Mirabai", "Bhajans to Krishna", "a Rajput princess of Mewar"],
        ["Tulsidas", "Ramcharitmanas", "in Awadhi"],
        ["Moinuddin Chishti", "Chishti order in India", "his dargah is at Ajmer"],
      ],
    },
    sections: [
      ["Bhakti", "Bhakti began with the Alvars (Vishnu) and Nayanars (Shiva) of Tamil Nadu. Later saints include Ramanuja, Ramananda, Chaitanya in Bengal, and Namdev and Tukaram in Maharashtra."],
      ["Sufi", "Sufi orders such as the Chishti and Suhrawardi spread across India. Nizamuddin Auliya of Delhi was a famous Chishti saint, and the poet Amir Khusrau was his disciple. In Kashmir, the Rishi order of Nund Rishi grew from this tradition."],
    ],
    trap: "Tulsidas wrote the Ramcharitmanas in Awadhi, not Sanskrit. Valmiki wrote the Sanskrit Ramayana.",
    cheat: "Kabir: dohas. Mira: Krishna. Tulsi: Ram. Chishti: Ajmer.",
    check: { q: "Amir Khusrau was a disciple of which Sufi saint?", opts: ["Moinuddin Chishti", "Nizamuddin Auliya", "Baba Farid", "Salim Chishti"], answer: 1, why: "Amir Khusrau was a disciple of Nizamuddin Auliya of Delhi." },
    practice: "Bhakti and Sufi",
  },
  "The Marathas": {
    headline: "the marathas.",
    dek: "Shivaji's kingdom and the Peshwas who grew it.",
    intro: "Shivaji built the Maratha kingdom in the 17th century and was crowned Chhatrapati at Raigad in 1674. Under the Peshwas in the 18th century, Maratha power spread across much of India until defeat at Panipat in 1761.",
    table: {
      cols: FACT,
      rows: [
        ["Coronation", "Raigad, 1674", "Shivaji became Chhatrapati"],
        ["Council", "Ashtapradhan", "eight ministers"],
        ["Taxes", "Chauth and sardeshmukhi", "25% and 10% extra"],
        ["Peshwa power", "From Balaji Vishwanath", "Baji Rao I expanded it"],
        ["Third Battle of Panipat", "1761", "lost to Ahmad Shah Abdali"],
      ],
    },
    sections: [
      ["Shivaji", "Shivaji built a network of hill forts, a navy and a light, fast army. He escaped from Aurangzeb's court at Agra in 1666 and went on to rule an independent kingdom."],
      ["The Peshwas", "The Peshwa, the chief minister, became the real power after Shivaji's descendants. Maratha strength was broken at Panipat in 1761 and finally ended by the British in the Anglo-Maratha wars, the last in 1818."],
    ],
    trap: "The Third Battle of Panipat (1761) was between the Marathas and Ahmad Shah Abdali, not the Mughals.",
    cheat: "Shivaji crowned 1674 at Raigad, eight ministers, Panipat lost 1761.",
    check: { q: "Where was Shivaji crowned in 1674?", opts: ["Pune", "Raigad", "Satara", "Sinhagad"], answer: 1, why: "Shivaji was crowned Chhatrapati at Raigad fort in 1674." },
  },

  /* ── Modern India ───────────────────────────────────────────────── */
  "Revolt of 1857": {
    headline: "1857.",
    dek: "the revolt that ended Company rule.",
    intro: "The Revolt of 1857 began at Meerut on 10 May 1857 and spread across north and central India. It failed, but it ended the rule of the East India Company: the Government of India Act 1858 put India under the British Crown.",
    table: {
      cols: ["Centre", "Leader", "Remember it as"],
      rows: [
        ["Delhi", "Bahadur Shah Zafar", "proclaimed emperor by the rebels"],
        ["Kanpur", "Nana Saheb, Tantia Tope", "the Peshwa's adopted son"],
        ["Lucknow", "Begum Hazrat Mahal", "led for her son"],
        ["Jhansi", "Rani Lakshmibai", "died fighting in 1858"],
        ["Bihar (Arrah)", "Kunwar Singh", "fought in his seventies"],
      ],
    },
    sections: [
      ["Causes", "Sepoys resented new cartridges rumoured to be greased with cow and pig fat, while landlords and rulers had lost land and states to the Doctrine of Lapse and annexation. Mangal Pandey attacked his officers at Barrackpore in March 1857."],
      ["Results", "Queen Victoria's Proclamation of 1858 promised to respect Indian princes and religions. The Governor-General became the Viceroy, and Lord Canning was the first."],
    ],
    trap: "The revolt started at Meerut, not Barrackpore. Mangal Pandey's act at Barrackpore came earlier, in March 1857.",
    cheat: "Meerut, 10 May 1857. Company out, Crown in, Canning the first Viceroy.",
    check: { q: "Where did the Revolt of 1857 begin on 10 May 1857?", opts: ["Barrackpore", "Meerut", "Delhi", "Kanpur"], answer: 1, why: "Sepoys at Meerut rose on 10 May 1857 and marched to Delhi." },
  },
  "Indian National Congress, 1885": {
    headline: "the congress.",
    dek: "how the INC began, and its firsts.",
    intro: "The Indian National Congress was founded on 28 December 1885 at Bombay. A. O. Hume, a retired British civil servant, helped organise it, and W. C. Bonnerjee presided over the first session.",
    table: {
      cols: FACT,
      rows: [
        ["Founded", "28 December 1885, Bombay", "at Gokuldas Tejpal Sanskrit College"],
        ["Organised by", "A. O. Hume", "a retired civil servant"],
        ["First president", "W. C. Bonnerjee", "72 delegates attended"],
        ["First woman president", "Annie Besant, 1917", "Calcutta session"],
        ["First Indian woman president", "Sarojini Naidu, 1925", "Kanpur session"],
      ],
    },
    sections: [
      ["Moderates and extremists", "The early Congress, led by moderates such as Dadabhai Naoroji and G. K. Gokhale, used petitions and speeches. Extremists such as Bal Gangadhar Tilak, Lala Lajpat Rai and Bipin Chandra Pal (Lal-Bal-Pal) wanted stronger action, and the party split at Surat in 1907."],
      ["Key sessions", "The Lahore session of 1929, under Jawaharlal Nehru, called for Purna Swaraj (complete independence), and 26 January 1930 was celebrated as Independence Day. That date later became Republic Day."],
    ],
    trap: "Annie Besant was the first woman president of the Congress; Sarojini Naidu was the first Indian woman president. Read the question carefully.",
    cheat: "1885, Bombay, Hume organised, Bonnerjee presided, split at Surat 1907.",
    check: { q: "Who presided over the first session of the Indian National Congress?", opts: ["A. O. Hume", "Dadabhai Naoroji", "W. C. Bonnerjee", "Surendranath Banerjee"], answer: 2, why: "W. C. Bonnerjee presided over the first session in Bombay in December 1885." },
    practice: "Indian National Congress",
  },
  "Partition of Bengal, 1905": {
    headline: "bengal, 1905.",
    dek: "Curzon's partition and the swadeshi answer.",
    intro: "Lord Curzon announced the partition of Bengal in 1905, and it took effect on 16 October 1905. Officially it was for easier administration, but it was widely seen as a way to divide Bengal along religious lines, and it set off the Swadeshi movement.",
    table: {
      cols: FACT,
      rows: [
        ["Viceroy", "Lord Curzon", "announced in July 1905"],
        ["Came into effect", "16 October 1905", "observed as a day of mourning"],
        ["Response", "Swadeshi and boycott", "burn foreign cloth, buy Indian"],
        ["Annulled", "1911", "at the Delhi Durbar of George V"],
        ["Capital moved", "Calcutta to Delhi, 1911", "announced at the same durbar"],
      ],
    },
    sections: [
      ["Swadeshi", "People boycotted British goods, set up Indian schools and industries, and tied rakhis as a sign of unity on the day the partition took effect. Rabindranath Tagore wrote “Amar Shonar Bangla”, now Bangladesh's national anthem, in this period."],
      ["Results", "The movement forced the British to reverse the partition in 1911. The Muslim League was founded in Dhaka in 1906, in the same years."],
    ],
    trap: "The partition was cancelled in 1911, not 1905 or 1919. The same 1911 Durbar shifted the capital to Delhi.",
    cheat: "Curzon cuts 1905, swadeshi answers, Delhi Durbar undoes it in 1911.",
    check: { q: "Which Viceroy partitioned Bengal in 1905?", opts: ["Lord Minto", "Lord Curzon", "Lord Hardinge", "Lord Ripon"], answer: 1, why: "Lord Curzon partitioned Bengal in 1905." },
    practice: "Partition of Bengal",
  },
  "Non-Cooperation Movement, 1920": {
    headline: "non-cooperation.",
    dek: "Gandhi's first mass movement, and why he stopped it.",
    intro: "Mahatma Gandhi launched the Non-Cooperation Movement on 1 August 1920, joining it with the Khilafat movement. Indians were asked to give up British titles, schools, courts and goods. Gandhi called it off in February 1922 after the violence at Chauri Chaura.",
    table: {
      cols: FACT,
      rows: [
        ["Launched", "1 August 1920", "the day Tilak died"],
        ["Approved", "Calcutta (Sept) and Nagpur (Dec) 1920", "Congress sessions"],
        ["Linked with", "Khilafat movement", "led by the Ali brothers"],
        ["Called off", "February 1922", "after Chauri Chaura"],
        ["Chauri Chaura", "Gorakhpur, UP", "a police station was set on fire"],
      ],
    },
    sections: [
      ["Why it began", "The Rowlatt Act, the Jallianwala Bagh massacre of April 1919 and the treatment of the Khilafat in Turkey turned many moderate Indians against British rule. Gandhi returned his Kaiser-i-Hind medal."],
      ["What it achieved", "Thousands left government schools and courts, foreign cloth was burned, and new national schools such as Jamia Millia Islamia and Kashi Vidyapith were set up. It turned the Congress into a mass party."],
    ],
    trap: "Non-Cooperation was called off because of Chauri Chaura (1922), not Jallianwala Bagh (1919). Jallianwala was one of its causes.",
    cheat: "Launched August 1920, joined with Khilafat, stopped after Chauri Chaura in 1922.",
    check: { q: "Which incident made Gandhi call off the Non-Cooperation Movement?", opts: ["Jallianwala Bagh", "Chauri Chaura", "Kakori", "Dandi March"], answer: 1, why: "After a mob set fire to the police station at Chauri Chaura in February 1922, Gandhi called the movement off." },
    practice: "Non-Cooperation Movement",
  },
  "Quit India Movement, 1942": {
    headline: "quit india.",
    dek: "“do or die”, August 1942.",
    intro: "The Quit India resolution was passed at the Bombay session of the Congress on 8 August 1942, at Gowalia Tank Maidan, now August Kranti Maidan. Gandhi gave the call “Do or Die”, and top leaders were arrested the next morning.",
    table: {
      cols: FACT,
      rows: [
        ["Resolution passed", "8 August 1942, Bombay", "Gowalia Tank Maidan"],
        ["Slogan", "Do or Die", "Karo ya Maro"],
        ["Leaders arrested", "9 August 1942", "now marked as August Kranti Day"],
        ["Before it", "Cripps Mission, March 1942", "its offer was rejected"],
        ["Underground radio", "Usha Mehta's Congress Radio", "broadcast in secret"],
      ],
    },
    sections: [
      ["Leaderless revolt", "With the leaders in jail, the movement was carried on by students, workers and underground leaders such as Jayaprakash Narayan, Ram Manohar Lohia and Aruna Asaf Ali, who hoisted the flag at Gowalia Tank. Parallel governments were set up in Ballia, Satara and Tamluk."],
      ["Why it mattered", "The British crushed the movement within months, but it showed that India could no longer be ruled without consent. Independence came five years later."],
    ],
    trap: "Quit India was launched in 1942, after the Cripps Mission, not in 1940 (the August Offer) or 1946 (the Cabinet Mission).",
    cheat: "8 August 1942, Bombay, Do or Die, arrests on the 9th.",
    check: { q: "Which mission's failure led to the Quit India Movement?", opts: ["Simon Commission", "Cripps Mission", "Cabinet Mission", "Wavell Plan"], answer: 1, why: "The Cripps Mission of March 1942 failed to satisfy Indian leaders, and the Quit India resolution followed in August." },
    practice: "Quit India Movement",
  },

  /* ── Indian Polity ──────────────────────────────────────────────── */
  "The Preamble": {
    headline: "the preamble.",
    dek: "the Constitution's opening lines, word by word.",
    intro: "The Preamble sets out who made the Constitution (“We, the people of India”), what kind of state India is, and what it aims for. It is based on the Objectives Resolution moved by Jawaharlal Nehru on 13 December 1946.",
    table: {
      cols: FACT,
      rows: [
        ["Based on", "Objectives Resolution, 1946", "moved by Nehru"],
        ["India is", "Sovereign, Socialist, Secular, Democratic, Republic", "in that order"],
        ["Amended", "Once, by the 42nd Amendment (1976)", "added socialist, secular, integrity"],
        ["Part of the Constitution?", "Yes, Kesavananda Bharati (1973)", "Berubari (1960) had said no"],
        ["Adopted", "26 November 1949", "Constitution Day"],
      ],
    },
    sections: [
      ["The aims", "The Preamble promises justice (social, economic and political), liberty (of thought, expression, belief, faith and worship), equality (of status and opportunity) and fraternity, assuring the dignity of the individual and the unity and integrity of the nation."],
      ["What courts have said", "In Berubari (1960) the Supreme Court said the Preamble was not part of the Constitution. In Kesavananda Bharati (1973) it said it is, and that it can be amended so long as the basic structure is not destroyed."],
    ],
    trap: "“Socialist”, “secular” and “integrity” were not in the original Preamble. They came with the 42nd Amendment in 1976.",
    cheat: "Sovereign, socialist, secular, democratic, republic: SSSDR. Amended once, in 1976.",
    check: { q: "Which amendment added the words “socialist” and “secular” to the Preamble?", opts: ["24th", "42nd", "44th", "52nd"], answer: 1, why: "The 42nd Amendment (1976) added “socialist”, “secular” and “integrity”." },
    practice: "Preamble",
  },
  "Fundamental Rights (Articles 12–35)": {
    headline: "fundamental rights.",
    dek: "Part III, article by article.",
    intro: "Fundamental Rights are in Part III of the Constitution, Articles 12 to 35. They can be enforced in court, and Article 32, the right to go to the Supreme Court for them, was called the heart and soul of the Constitution by Dr B. R. Ambedkar.",
    table: {
      cols: ["Right", "Articles", "Remember it as"],
      rows: [
        ["Equality", "14–18", "17 abolishes untouchability"],
        ["Freedom", "19–22", "21: life and personal liberty; 21A: education"],
        ["Against exploitation", "23–24", "no forced or child labour"],
        ["Religion", "25–28", "freedom of conscience"],
        ["Cultural and educational; remedies", "29–30; 32", "32 is the heart and soul"],
      ],
    },
    sections: [
      ["Six, not seven", "The Constitution started with seven Fundamental Rights. The right to property was removed by the 44th Amendment (1978) and is now a legal right under Article 300A, leaving six."],
      ["Writs", "Under Article 32 the Supreme Court, and under Article 226 the High Courts, can issue five writs: habeas corpus (produce the person), mandamus (do your duty), prohibition, certiorari and quo warranto (by what authority)."],
    ],
    trap: "The right to education (Article 21A) was added by the 86th Amendment in 2002. It wasn't in the original Constitution.",
    cheat: "Part III, 12 to 35, six rights, 32 is the heart and soul.",
    check: { q: "Which Article did Dr Ambedkar call the heart and soul of the Constitution?", opts: ["Article 14", "Article 19", "Article 21", "Article 32"], answer: 3, why: "Article 32, the right to constitutional remedies, lets anyone go to the Supreme Court to enforce Fundamental Rights." },
    practice: "Fundamental Rights",
  },
  "Directive Principles": {
    headline: "directive principles.",
    dek: "the goals the state should work towards.",
    intro: "The Directive Principles of State Policy are in Part IV, Articles 36 to 51. They guide the government in making laws but cannot be enforced in court. The idea was borrowed from the Irish Constitution.",
    table: {
      cols: ["Article", "Says", "Remember it as"],
      rows: [
        ["40", "Organise village panchayats", "made real by the 73rd Amendment"],
        ["44", "A uniform civil code", "one civil law for all citizens"],
        ["45", "Early childhood care and education", "for children under 6"],
        ["48A", "Protect the environment", "added in 1976"],
        ["50", "Separate the judiciary from the executive", "independent courts"],
      ],
    },
    sections: [
      ["Rights vs directives", "Fundamental Rights limit what the state can do and can be enforced in court. Directive Principles tell the state what it should do and cannot be. Courts try to read the two together."],
      ["Fundamental Duties", "Fundamental Duties are in Part IV-A, Article 51A. They were added by the 42nd Amendment in 1976 on the Swaran Singh Committee's advice; there were 10, and the 86th Amendment added an 11th."],
    ],
    trap: "Directive Principles came from the Irish Constitution; Fundamental Rights were inspired by the US Bill of Rights. Exams swap the sources.",
    cheat: "Part IV, 36 to 51, Irish, not enforceable. Duties are IV-A, 51A.",
    check: { q: "Which Article of the Directive Principles deals with a uniform civil code?", opts: ["Article 40", "Article 44", "Article 45", "Article 48"], answer: 1, why: "Article 44 asks the state to secure a uniform civil code for citizens throughout India." },
    practice: "Directive Principles",
  },
  "Parliament, President and PM": {
    headline: "parliament.",
    dek: "who's elected how, and the numbers that matter.",
    intro: "India's Parliament is the President, the Lok Sabha and the Rajya Sabha. The President is head of state, but real executive power lies with the Council of Ministers led by the Prime Minister, who answers to the Lok Sabha.",
    table: {
      cols: FACT,
      rows: [
        ["President", "Article 52", "elected by MPs and MLAs"],
        ["Lok Sabha", "Up to 550 elected members", "5-year term"],
        ["Rajya Sabha", "Up to 250 (12 nominated)", "permanent; a third retire every 2 years"],
        ["Money Bill", "Article 110", "starts only in the Lok Sabha"],
        ["Joint sitting", "Article 108", "chaired by the Speaker"],
      ],
    },
    sections: [
      ["The President", "The President is elected by an electoral college of the elected members of both Houses and of the state and UT Legislative Assemblies. Under Article 74 the President acts on the advice of the Council of Ministers."],
      ["The Prime Minister", "The President appoints as Prime Minister the leader who can command a majority in the Lok Sabha (Article 75). The Council of Ministers is collectively responsible to the Lok Sabha. The Vice-President chairs the Rajya Sabha."],
    ],
    trap: "Nominated MPs vote in the Vice-President's election but not in the President's. Only elected members choose the President.",
    cheat: "President 52, Council of Ministers 74, PM 75, money bill 110, joint sitting 108.",
    check: { q: "Who presides over a joint sitting of the two Houses of Parliament?", opts: ["The President", "The Vice-President", "The Speaker of the Lok Sabha", "The Prime Minister"], answer: 2, why: "The Speaker of the Lok Sabha presides over a joint sitting under Article 108." },
    practice: "Parliament",
  },
  "Judiciary and key amendments": {
    headline: "courts and amendments.",
    dek: "the Supreme Court, and the amendments every exam asks.",
    intro: "The Supreme Court of India began on 28 January 1950 under Article 124. Through judicial review and the basic structure doctrine it guards the Constitution, while Article 368 lets Parliament amend it.",
    table: {
      cols: ["Amendment", "Year", "What it did"],
      rows: [
        ["42nd", "1976", "the “mini-Constitution”; changed the Preamble"],
        ["44th", "1978", "removed the right to property"],
        ["73rd and 74th", "1992", "panchayats and municipalities"],
        ["101st", "2016", "brought in GST"],
        ["106th", "2023", "a third of Lok Sabha and Assembly seats for women"],
      ],
    },
    sections: [
      ["Basic structure", "In Kesavananda Bharati v State of Kerala (1973), a 13-judge bench held that Parliament can amend any part of the Constitution but cannot destroy its basic structure, such as democracy, federalism and judicial review."],
      ["The courts", "Supreme Court judges are appointed through the collegium system and retire at 65; High Court judges retire at 62. Article 32 lets you go to the Supreme Court directly, and Article 226 gives High Courts wider writ powers."],
    ],
    trap: "Kesavananda Bharati (1973) set out the basic structure. Golaknath (1967) had said Parliament could not amend Fundamental Rights at all; that was later overturned.",
    cheat: "42 mini-Constitution, 44 property out, 73/74 local bodies, 101 GST, 106 women.",
    check: { q: "Which amendment introduced GST?", opts: ["99th", "101st", "103rd", "104th"], answer: 1, why: "The 101st Amendment Act of 2016 introduced the Goods and Services Tax." },
    practice: "Judiciary",
  },
};
