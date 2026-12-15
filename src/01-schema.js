/* ---------- Category list ---------- */
const CATS = [
  { id: "noun",   name: "Nouns",               hi: "संज्ञा" },
  { id: "adj",    name: "Adjectives",          hi: "विशेषण" },
  { id: "adv",    name: "Adverbs",             hi: "क्रिया-विशेषण" },
  { id: "pron",   name: "Pronouns",            hi: "सर्वनाम" },
  { id: "diff",   name: "Differentiate",       hi: "अंतर पहचानें" },
  { id: "how",    name: "How & Why",           hi: "कैसे और क्यों" },
  { id: "verb",   name: "Verbs",               hi: "क्रिया" },
  { id: "idiom",  name: "Idioms & Phrases",    hi: "मुहावरे" },
  { id: "ows",    name: "One-word substitutions", hi: "एक शब्द" },
  { id: "phrasal",name: "Phrasal verbs",       hi: "वाक्यांश क्रिया" },
  { id: "spell",  name: "Spelling & pronunciation", hi: "वर्तनी" },
  { id: "hindu",  name: "The Hindu editorial", hi: "द हिंदू शब्दावली" },
  { id: "cloze",  name: "Cloze passages",      hi: "क्लोज़ टेस्ट" }
];
const POS_DEFAULT_CAT = { noun: "noun", adjective: "adj", adverb: "adv", pronoun: "pron", verb: "verb" };

/* ---------- Constructors (just normalise the objects) ---------- */
const W = o => o;                     // a word / idiom / phrase entry
const P = o => o;                     // a confusing pair/set (Differentiate)
const Q = (c, q, opts, a, why, how) => ({ c, q, o: opts.split("|"), a, why, how: how || "" }); // hand-written MCQ
const CZ = o => o;                    // cloze passage
const LESSON = o => o;                // pronoun lesson card

/* data arrays are filled by the data files that follow */
const WORDS = [];
const PAIRS = [];
const QBANK = [];
const CLOZE = [];
const LESSONS = [];
