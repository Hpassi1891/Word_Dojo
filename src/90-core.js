/* ============================================================
   ENGINE — core: storage, state, helpers, spaced repetition
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s).trim().toLowerCase();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const list = s => Array.isArray(s) ? s : String(s || "").split(",").map(x => x.trim()).filter(Boolean);
const catName = id => (CATS.find(c => c.id === id) || { name: id }).name;

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number); return ymd(new Date(y, m - 1, d + n)); };
const dayDiff = (a, b) => { const p = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(a) - p(b)) / 864e5); };

/* ---------- seeded random (daily sets are fixed per date) ---------- */
function hashStr(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
function rngFrom(seed) { let a = typeof seed === "string" ? hashStr(seed) : seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, rng = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- storage with graceful fallback ---------- */
let storageOK = true; const memStore = {};
function sGet(k) { try { return localStorage.getItem(k); } catch (e) { storageOK = false; return memStore[k] || null; } }
function sSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { storageOK = false; memStore[k] = v; } }
function sDel(k) { try { localStorage.removeItem(k); } catch (e) { storageOK = false; } delete memStore[k]; }

const freshState = () => ({
  v: 1, settings: { theme: "auto", level: "all", timer: 0, qlen: 20, remindOn: false, remindAt: CONFIG.reminderDefault, lastNotif: "" },
  prog: {}, days: {}, daily: {}, dq: {}, stats: {}, totals: { a: 0, c: 0 }, wrong: {}, custom: [], best: 0
});
let S = freshState();
function load() {
  try { const raw = sGet(CONFIG.storageKey); if (raw) { const o = JSON.parse(raw); S = Object.assign(freshState(), o); S.settings = Object.assign(freshState().settings, o.settings || {}); } } catch (e) { S = freshState(); }
}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => sSet(CONFIG.storageKey, JSON.stringify(S)), 80); }
function saveNow() { clearTimeout(saveT); sSet(CONFIG.storageKey, JSON.stringify(S)); }

/* ---------- word index ---------- */
let ALL = [], BYID = {};
function prepWord(w) {
  w.c = w.c || POS_DEFAULT_CAT[norm(w.pos || "")] || "noun";
  w.id = w.id || (w.c + "_" + slug(w.w));
  w.d = w.d || "M"; w.ex = w.ex || "CPM"; w.src = w.src || "B";
  w.syn = list(w.syn); w.ant = list(w.ant); w.mis = list(w.mis);
  return w;
}
function buildIndex() {
  ALL = []; BYID = {}; const seen = {};
  [...WORDS, ...S.custom].forEach(w => { prepWord(w); let id = w.id, n = 2; while (seen[id]) id = w.id + "-" + n++; w.id = id; seen[id] = 1; ALL.push(w); BYID[id] = w; });
  PAIRS.forEach(p => { p.id = p.id || "pair_" + slug(p.ws.map(x => x.w).join("-")); p.c = "diff"; p.d = p.d || "M"; p.ex = p.ex || "CPM"; BYID[p.id] = p; });
}
const wordsOf = c => ALL.filter(w => w.c === c);
const posKey = w => norm(w.pos || "").split(/[ /,]/)[0];

/* ---------- progress / spaced repetition ---------- */
const pr = id => S.prog[id] || (S.prog[id] = { lvl: 0, due: "", st: "new", nr: false, seen: 0, ok: 0, bad: 0, bm: false });
const isLearned = id => { const p = S.prog[id]; return !!p && p.st === "learned" && !p.nr; };
function markLearned(id) {
  const p = pr(id), I = CONFIG.srsIntervals;
  p.st = "learned"; p.nr = false;
  const step = Math.min(p.lvl, I.length - 1);
  p.due = addDays(today(), I[step]); p.lvl = Math.min(p.lvl + 1, I.length); p.last = today();
  dailyDone(id); save();
}
function markRevision(id) {
  const p = pr(id); p.st = "learning"; p.nr = true; p.lvl = 0; p.due = addDays(today(), CONFIG.needRevisionDays); p.last = today();
  dailyDone(id); save();
}
function toggleBm(id) { const p = pr(id); p.bm = !p.bm; save(); return p.bm; }
const dueIds = () => Object.keys(S.prog).filter(id => BYID[id] && S.prog[id].due && S.prog[id].due <= today() && S.prog[id].st !== "new");
const revisionIds = () => Object.keys(S.prog).filter(id => BYID[id] && (S.prog[id].nr || (S.prog[id].due && S.prog[id].due <= today() && S.prog[id].st !== "new")));
const learnedCount = () => Object.keys(S.prog).filter(id => BYID[id] && isLearned(id)).length;

/* ---------- today's words ---------- */
function dailySet() {
  const t = today(); let d = S.daily[t];
  if (d && d.ids.every(id => BYID[id])) return d;
  const rng = rngFrom("words-" + t);
  const due = dueIds().sort((a, b) => (S.prog[b].nr - S.prog[a].nr) || (S.prog[a].due < S.prog[b].due ? -1 : 1)).filter(id => BYID[id].c !== "diff");
  const rev = due.slice(0, Math.min(CONFIG.maxRevisionPerDay, CONFIG.dailyWords));
  const lv = S.settings.level;
  let fresh = ALL.filter(w => !S.prog[w.id] && !rev.includes(w.id) && (lv === "all" || w.ex.includes(lv)));
  if (fresh.length < CONFIG.dailyWords - rev.length) fresh = ALL.filter(w => !S.prog[w.id] && !rev.includes(w.id));
  fresh = shuffle(fresh, rng);
  const ids = rev.concat(fresh.slice(0, CONFIG.dailyWords - rev.length).map(w => w.id));
  if (ids.length < CONFIG.dailyWords) { // everything seen: top up with oldest-learned words
    const extra = shuffle(ALL.filter(w => !ids.includes(w.id)), rng).slice(0, CONFIG.dailyWords - ids.length).map(w => w.id); ids.push(...extra);
  }
  d = S.daily[t] = { ids, done: [], rev: rev.length }; save(); return d;
}
function dailyDone(id) {
  const d = S.daily[today()]; if (d && d.ids.includes(id) && !d.done.includes(id)) d.done.push(id);
  if (d && d.done.length >= d.ids.length) { dayRec().w = true; }
}
const dayRec = (t = today()) => S.days[t] || (S.days[t] = { w: false, q: false });
function dayLevel(t) { const r = S.days[t]; if (!r) return 0; return (r.w && r.q) ? 2 : (r.w || r.q) ? 1 : 0; }
function streaks() {
  const t = today(); let cur = 0, d = dayLevel(t) === 2 ? t : addDays(t, -1);
  while (dayLevel(d) === 2) { cur++; d = addDays(d, -1); }
  const keys = Object.keys(S.days).filter(k => dayLevel(k) === 2).sort(); let best = 0, run = 0, prev = null;
  keys.forEach(k => { run = (prev && dayDiff(k, prev) === 1) ? run + 1 : 1; best = Math.max(best, run); prev = k; });
  best = Math.max(best, S.best || 0, cur); if (best > S.best) { S.best = best; save(); }
  return { cur, best };
}
const practisedToday = () => { const r = S.days[today()]; return !!(r && r.w && r.q); };

/* ---------- toast ---------- */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

/* ---------- speech ---------- */
function speak(text) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") { toast("Audio is not supported here — use the pronunciation hint."); return; }
  try {
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "en-IN"; u.rate = .85;
    const vs = speechSynthesis.getVoices(); const v = vs.find(v => /en-IN/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { toast("Audio failed — use the pronunciation hint."); }
}
