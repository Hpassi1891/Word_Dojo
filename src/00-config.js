/* ============================================================
   WORD DOJO — CONFIG  (edit these numbers freely)
   ============================================================ */
const CONFIG = {
  dailyWords: 10,              // words in "Today's words"
  maxRevisionPerDay: 5,        // at most this many due-revision words are mixed in
  srsIntervals: [1, 3, 7, 15], // days after each successful "Learned" (spaced repetition)
  needRevisionDays: 1,         // "Need Revision" words return after this many days
  dailyQuizLength: 15,         // fixed daily quiz size
  quizLengths: [10, 20, 30],
  timerOptions: [0, 15, 30, 45], // seconds per question, 0 = off
  badgesStreak: [7, 30, 100],
  badgesWords: [100, 500, 1000],
  heatDays: 30,
  weakMinAttempts: 3,          // min attempts before a category can be called "weak"
  reminderDefault: "20:00",
  storageKey: "wordDojo.v1"
};

/* ============================================================
   DATA FORMAT — how to add words (also use the in-app "Add my own word" form)
   Each word is one W({...}) entry inside WORDS below. Fields:
     w   word                         pr  pronunciation hint, e.g. "ab-DIK-ate"
     pos part of speech               hi  Hindi meaning       en  short English meaning
     syn "a, b, c"  (3-5)             ant "a, b, c"  (3-5)
     ex1 sentence in The Hindu style  ex2 exam-style sentence with ___ where the word goes
     d   E | M | H  (difficulty)      ex  letters from C P M (Clerk, PO, Mains)
     src H (The Hindu) | B (Banking)  c   category id (see CATS) — defaults from pos
     tr  memory trick (Hinglish ok)   how how to use it (pattern / preposition / collocation)
     alt [{pos,hi,en,ex}] other parts of speech      th theme (hindu words)
     mis "wrong1, wrong2, wrong3" misspellings (spell category only)
   ============================================================ */
