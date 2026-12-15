/* ============================================================
   ENGINE — views
   ============================================================ */
const EXAMN = { C: "Clerk", P: "PO", M: "Mains" };
const DIFFN = { E: "Easy", M: "Moderate", H: "Hard" };
const hl = (sent, word) => {
  let t = esc(sent); const base = esc(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (t.includes("___")) return t.replace("___", `<b>${esc(word)}</b>`);
  return t.replace(new RegExp("\\b(" + base + "\\w*)", "i"), "<b>$1</b>");
};
const qHTML = s => esc(s).replace(/‹(.*?)›/g, "<u>$1</u>");
const passHTML = s => esc(s).replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>");
const chips = w => `<span class="chip">${w.src === "H" ? "The Hindu" : "Banking exam"}</span><span class="chip ${(w.d || "M").toLowerCase()}">${DIFFN[w.d || "M"]}</span>` +
  [...(w.ex || "")].map(c => `<span class="chip">${EXAMN[c] || ""}</span>`).join("") + (w.th ? `<span class="chip">${esc(w.th)}</span>` : "");
const sayBtn = t => `<button class="iconbtn" data-act="say" data-t="${esc(t)}" aria-label="Pronounce ${esc(t)}">🔊</button>`;
const listChips = a => a.length ? a.map(x => `<span class="chip">${esc(x)}</span>`).join("") : '<span class="muted small">—</span>';

function actionsHTML(id) {
  const p = S.prog[id] || {};
  return `<div class="row" style="margin-top:12px">
   <button class="btn pri sm" data-act="learn" data-id="${esc(id)}">✔ Mark Learned${p.st === "learned" && !p.nr ? " ✓" : ""}</button>
   <button class="btn warn sm" data-act="rev" data-id="${esc(id)}">↻ Need Revision${p.nr ? " ✓" : ""}</button>
   <button class="btn sm" data-act="bm" data-id="${esc(id)}" aria-pressed="${!!p.bm}">${p.bm ? "★ Bookmarked" : "☆ Bookmark"}</button></div>`;
}
function cardHTML(w, opt = {}) {
  if (w.ws) return pairHTML(w);
  const alt = (w.alt || []).map(a => `<div class="note"><b>${esc(a.pos)}</b> — <span class="hin">${esc(a.hi)}</span> · ${esc(a.en)}${a.ex ? `<div class="quote">${hl(a.ex, w.w)}</div>` : ""}</div>`).join("");
  return `<div class="wcard">
   <div class="row between"><div><div class="word">${esc(w.w)}</div>${w.pr ? `<span class="pron">/ ${esc(w.pr)} /</span> ` : ""}<span class="chip">${esc(w.pos)}</span></div>${sayBtn(w.w.replace(/ \(.*/, ""))}</div>
   <div style="margin-top:6px">${chips(w)}</div>
   <div class="lbl">Meaning</div><div class="hin">${esc(w.hi)}</div><div>${esc(w.en)}</div>
   ${alt ? `<div class="lbl">Other forms</div>${alt}` : ""}
   ${w.syn.length ? `<div class="lbl">Synonyms</div>${listChips(w.syn)}` : ""}
   ${w.ant.length ? `<div class="lbl">Antonyms</div>${listChips(w.ant)}` : ""}
   ${w.ex1 ? `<div class="lbl">In The Hindu style</div><div class="quote">${hl(w.ex1, w.w)}</div>` : ""}
   ${w.ex2 ? `<div class="lbl">Exam style</div><div class="quote ex">${hl(w.ex2, w.w)}</div>` : ""}
   ${w.mis.length ? `<div class="lbl">Common wrong spellings</div>${w.mis.map(m => `<span class="chip" style="text-decoration:line-through">${esc(m)}</span>`).join("")}` : ""}
   ${w.tr ? `<div class="note">💡 <b>Memory trick:</b> ${esc(w.tr)}</div>` : ""}
   ${w.how ? `<div class="note how"><b>How to use:</b> ${esc(w.how)}</div>` : ""}
   ${opt.noActions ? "" : actionsHTML(w.id)}</div>`;
}
function pairHTML(p) {
  return `<div class="wcard"><div class="row between"><div class="word">${p.ws.map(x => esc(x.w)).join(" / ")}</div></div><div style="margin-top:6px">${chips({ src: "B", d: p.d, ex: p.ex })}</div>` +
    p.ws.map(x => `<div class="note"><div class="row between"><div><b>${esc(x.w)}</b> <span class="pron">/ ${esc(x.pr || "")} /</span> <span class="chip">${esc(x.pos)}</span></div>${sayBtn(x.w)}</div>
      <div class="hin">${esc(x.hi)}</div><div>${esc(x.en)}</div><div class="quote">${hl(x.ex, x.w)}</div></div>`).join("") +
    (p.tr ? `<div class="note">💡 <b>Memory trick:</b> ${esc(p.tr)}</div>` : "") + (p.how ? `<div class="note how"><b>How &amp; Why:</b> ${esc(p.how)}</div>` : "") +
    `<div class="row" style="margin-top:10px"><button class="btn pri sm" data-act="pairquiz" data-id="${esc(p.id)}">Choose the right word — quiz</button>
     <button class="btn sm" data-act="bm" data-id="${esc(p.id)}" aria-pressed="${!!(S.prog[p.id] || {}).bm}">${(S.prog[p.id] || {}).bm ? "★ Bookmarked" : "☆ Bookmark"}</button>
     <button class="btn sm" data-act="learn" data-id="${esc(p.id)}">✔ Learned${isLearned(p.id) ? " ✓" : ""}</button></div></div>`;
}
const accHTML = w => w.ws
  ? `<details class="acc" data-id="${esc(w.id)}"><summary><span class="wt">${esc(w.ws.map(x => x.w).join(" / "))}</span><span class="hh">${esc(w.ws.map(x => x.hi.split(/[,;(]/)[0]).join(" · "))}</span></summary><div class="cardin"></div></details>`
  : `<details class="acc" data-id="${esc(w.id)}"><summary><span class="wt">${esc(w.w)}</span><span class="chip">${esc(w.pos)}</span>${isLearned(w.id) ? '<span class="st" title="learned">✓</span>' : ""}${(S.prog[w.id] || {}).bm ? '<span class="st" title="bookmarked">★</span>' : ""}<span class="hh">${esc(w.hi)}</span></summary><div class="cardin"></div></details>`;

/* ---------- shell ---------- */
const NAV = [["home", "🏠", "Home"], ["learn", "📚", "Learn"], ["quiz", "❓", "Quiz"], ["dash", "📈", "Progress"], ["more", "⚙️", "More"]];
let CUR = { name: "home", arg: "" }, QZ = null, FL = null, F = { q: "", cat: "all", diff: "all", pos: "all", stat: "all", lim: 40 };
function route() {
  clearInterval(route.tm); const h = location.hash.replace(/^#\/?/, "") || "home"; const [name, ...r] = h.split("/"); CUR = { name, arg: r.join("/") };
  if (name !== "flash") FL = null; const V = VIEWS[name] || VIEWS.home; const app = $("#app");
  const nav = { home: "home", daily: "home", flash: "learn", learn: "learn", cat: "learn", quiz: "quiz", play: "quiz", result: "quiz", dash: "dash", notebook: "dash", more: "more" }[name] || "home";
  $("#nav").innerHTML = NAV.map(n => `<a href="#/${n[0]}" ${n[0] === nav ? 'aria-current="page"' : ""}><span class="ic" aria-hidden="true">${n[1]}</span>${n[2]}</a>`).join("");
  app.innerHTML = headerHTML() + V(CUR.arg); window.scrollTo(0, 0);
  if (V.after) V.after(CUR.arg);
}
const headerHTML = () => `<header class="top"><div class="seal" aria-hidden="true">W</div><div class="ttl"><b>Word Dojo</b><span class="hi">शब्द अभ्यास · SBI / IBPS · The Hindu</span></div>
  <button class="iconbtn" data-act="theme" aria-label="Switch dark or light mode">◐</button></header>` + (storageOK ? "" : `<div class="note bad">Storage is blocked in this browser, so progress is kept only until you close the page. Use Export (More) to save it.</div>`);
const go = h => { location.hash = "#/" + h; };

/* ---------- home ---------- */
function wotd() { const r = rngFrom("wotd-" + today()); return ALL.length ? ALL[Math.floor(r() * ALL.length)] : null; }
function sotd() { const r = rngFrom("sotd-" + today()); const c = ALL.filter(w => w.ex1); return c.length ? c[Math.floor(r() * c.length)] : null; }
const VIEWS = {};
VIEWS.home = () => {
  const t = today(), d = dailySet(), sk = streaks(), rec = dayRec(), dq = dailyQuiz(), w = wotd(), s = sotd();
  const pdone = d.done.length;
  const banner = !practisedToday() ? `<div class="banner"><span>🔔 You haven't finished today's practice yet.</span><a href="#/${rec.w ? "quiz" : "daily"}">${rec.w ? "Take daily quiz" : "Start now"}</a></div>` : `<div class="note good">✅ Today's practice is complete. Streak safe!</div>`;
  return `${banner}
  <div class="card"><div class="row between"><div><div class="lbl" style="margin:0">Streak</div><div class="big">🔥 ${sk.cur} <span class="small muted">day${sk.cur === 1 ? "" : "s"}</span></div><div class="small muted">Best: ${sk.best} · Learned: ${learnedCount()}</div></div>
   <div class="small" style="text-align:right">${rec.w ? "✔" : "○"} Today's words ${pdone}/${d.ids.length}<br>${rec.q ? "✔" : "○"} Daily quiz</div></div></div>
  <div class="grid2" style="margin-bottom:14px"><a class="btn pri block" href="#/daily">📖 Today's ${d.ids.length} words</a><a class="btn block" href="#/play/daily">🎯 Daily quiz (${dq.qs.length})</a></div>
  ${w ? `<div class="card"><div class="lbl" style="margin-top:0">Word of the day · आज का शब्द</div><div class="row between"><div><div class="word">${esc(w.w)}</div>${w.pr ? `<span class="pron">/ ${esc(w.pr)} /</span> ` : ""}<span class="chip">${esc(w.pos)}</span></div>${sayBtn(w.w)}</div>
    <div class="hin">${esc(w.hi)}</div><div>${esc(w.en)}</div>${w.ex1 ? `<div class="quote">${hl(w.ex1, w.w)}</div>` : ""}<a class="btn sm" href="#/learn" data-act="open" data-id="${esc(w.id)}">Full card</a></div>` : ""}
  ${s ? `<div class="card"><div class="lbl" style="margin-top:0">Sentence of the day · आज का वाक्य</div><div class="quote" style="font-size:1.1rem">${hl(s.ex1, s.w)}</div><div class="small muted">Key word: <b>${esc(s.w)}</b> — <span class="hi">${esc(s.hi)}</span></div></div>` : ""}
  <div class="grid2"><a class="btn block" href="#/flash/due">🃏 Revise due (${revisionIds().length})</a><a class="btn block" href="#/notebook">📓 Wrong-words notebook (${Object.keys(S.wrong).length})</a></div>`;
};

/* ---------- daily words ---------- */
VIEWS.daily = () => {
  const d = dailySet();
  return `<h2>Today's words</h2><p class="muted small">${d.rev ? d.rev + " revision + " : ""}${d.ids.length - d.rev} new · ${d.done.length}/${d.ids.length} done. Mark each word Learned or Need Revision to complete.</p>
  <div class="bar" style="margin:8px 0 12px"><i style="width:${d.done.length / d.ids.length * 100}%"></i></div>
  <a class="btn pri block" href="#/flash/today" style="margin-bottom:12px">🃏 Flashcard mode</a>
  ${d.ids.map(id => accHTML(BYID[id])).join("")}
  <a class="btn block" href="#/play/daily">Then take the daily quiz →</a>`;
};

/* ---------- learn / search / category ---------- */
const WORDCATS = () => CATS.filter(c => c.id !== "cloze");
function filterItems() {
  const q = norm(F.q);
  let items = [...ALL, ...PAIRS];
  if (F.cat !== "all") items = F.cat === "how" ? items.filter(x => x.how) : items.filter(x => x.c === F.cat);
  if (F.diff !== "all") items = items.filter(x => (x.d || "M") === F.diff);
  if (F.pos !== "all") items = items.filter(x => x.ws ? x.ws.some(y => norm(y.pos).startsWith(F.pos)) : norm(x.pos).startsWith(F.pos) || (x.alt || []).some(a => norm(a.pos).startsWith(F.pos)));
  if (F.stat === "learned") items = items.filter(x => isLearned(x.id));
  if (F.stat === "unlearned") items = items.filter(x => !isLearned(x.id));
  if (F.stat === "bm") items = items.filter(x => (S.prog[x.id] || {}).bm);
  if (F.stat === "rev") items = items.filter(x => (S.prog[x.id] || {}).nr);
  if (q) items = items.filter(x => x.ws ? x.ws.some(y => norm(y.w + " " + y.hi + " " + y.en).includes(q)) : norm([x.w, x.hi, x.en, x.syn.join(" "), x.ant.join(" ")].join(" ")).includes(q));
  return items;
}
function filterBar() {
  const sel = (k, opts) => `<select data-f="${k}" aria-label="Filter by ${k}">${opts.map(o => `<option value="${o[0]}" ${F[k] === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  return `<input type="search" id="q" placeholder="Search any word or meaning (English / हिन्दी)…" value="${esc(F.q)}" aria-label="Search words">
  <div class="grid2" style="margin:8px 0">${sel("cat", [["all", "All categories"], ...WORDCATS().map(c => [c.id, c.name])])}${sel("diff", [["all", "Any difficulty"], ["E", "Easy"], ["M", "Moderate"], ["H", "Hard"]])}
  ${sel("pos", [["all", "Any part of speech"], ["noun", "Noun"], ["verb", "Verb"], ["adj", "Adjective"], ["adv", "Adverb"], ["pron", "Pronoun"], ["prep", "Preposition"], ["conj", "Conjunction"]])}${sel("stat", [["all", "Any status"], ["learned", "Learned"], ["unlearned", "Not learned"], ["bm", "Bookmarked"], ["rev", "Need revision"]])}</div>`;
}
function listHTML() {
  const items = filterItems(); const shown = items.slice(0, F.lim);
  return `<p class="muted small">${items.length} result${items.length === 1 ? "" : "s"}</p>` + shown.map(accHTML).join("") +
    (items.length > shown.length ? `<button class="btn block" data-act="more">Show more (${items.length - shown.length} left)</button>` : "") +
    (!items.length ? `<div class="note">Nothing found. Try another spelling or clear a filter.</div>` : "");
}
VIEWS.learn = () => {
  const counts = id => id === "diff" ? PAIRS.length : id === "how" ? ALL.filter(w => w.how).length : id === "cloze" ? CLOZE.length : id === "pron" ? ALL.filter(w => w.c === "pron").length : ALL.filter(w => w.c === id).length;
  const active = F.q || F.cat !== "all" || F.diff !== "all" || F.pos !== "all" || F.stat !== "all";
  return `<h2>Learn &amp; search</h2>${filterBar()}<div id="results">${active ? listHTML() : ""}</div>
  ${active ? "" : `<div class="catgrid" style="margin-top:6px">${WORDCATS().map(c => `<a class="cattile" href="#/cat/${c.id}"><b>${c.name}</b><span class="hi">${c.hi}</span><br><small>${counts(c.id)} ${c.id === "pron" ? "words + lessons" : "items"}</small></a>`).join("")}</div>
  <div class="row" style="margin-top:12px"><a class="btn sm" href="#/flash/random">🃏 Random flashcards</a><a class="btn sm" href="#/flash/bm">★ Bookmarked cards</a></div>`}`;
};
VIEWS.learn.after = () => { };
VIEWS.cat = id => {
  F = { q: "", cat: id, diff: "all", pos: "all", stat: "all", lim: 40 }; const c = CATS.find(x => x.id === id) || CATS[0];
  let top = "";
  if (id === "pron") top = LESSONS.map(l => `<details class="acc"><summary><span class="wt">${esc(l.t)}</span><span class="hh">${esc(l.hi)}</span></summary><div class="cardin">${l.pts.map(p => `<p>• ${esc(p)}</p>`).join("")}${(l.ex || []).map(e => `<div class="quote">${esc(e)}</div>`).join("")}</div></details>`).join("");
  if (id === "how") top = `<div class="note how"><b>How &amp; Why</b> — every word below shows the exact grammar pattern, preposition or collocation. After every quiz answer you also get a <i>Why?</i> explanation, and a <i>Why was I wrong?</i> note if you miss.</div>`;
  if (id === "diff") top = `<div class="note">Tap a set to see the difference, a memory trick and example sentences, then take the "choose the right word" quiz.</div>`;
  const qb = id === "pron" || id === "how" || id === "cloze" || id === "diff" ? `<a class="btn pri block" href="#/quiz" data-act="quizcat" data-id="${id}" style="margin:10px 0">❓ Practise ${esc(c.name)} questions</a>` : `<a class="btn pri block" href="#/quiz" data-act="quizcat" data-id="${id}" style="margin:10px 0">❓ Quiz this category</a><a class="btn block" href="#/flash/cat:${id}" style="margin-bottom:10px">🃏 Flashcards</a>`;
  return `<a href="#/learn" class="small">← All categories</a><h2>${c.name} <span class="hi muted">${c.hi}</span></h2>${top}${qb}${filterBar()}<div id="results">${listHTML()}</div>`;
};

/* ---------- flashcards ---------- */
function deckIds(kind) {
  const d = dailySet();
  if (kind === "today") return d.ids.slice();
  if (kind === "due") return shuffle(revisionIds().filter(id => !BYID[id].ws));
  if (kind === "bm") return Object.keys(S.prog).filter(id => S.prog[id].bm && BYID[id] && !BYID[id].ws);
  if (kind === "wrong") return Object.keys(S.wrong).filter(id => BYID[id] && !BYID[id].ws);
  if (kind.startsWith("cat:")) return shuffle(ALL.filter(w => w.c === kind.slice(4))).slice(0, 30).map(w => w.id);
  return shuffle(ALL).slice(0, 20).map(w => w.id);
}
VIEWS.flash = kind => {
  if (!FL || FL.kind !== kind) FL = { kind, ids: deckIds(kind), i: 0, flip: false, date: today(), fresh: true, ok: 0, rev: 0 };
  FL.fresh = false; return flashHTML();
};
function flashHTML() {
  const titles = { today: "Today's words", due: "Revision due", bm: "Bookmarked", wrong: "Wrong words", random: "Random words" };
  const title = titles[FL.kind] || catName(FL.kind.replace("cat:", ""));
  if (!FL.ids.length) return `<h2>${title}</h2><div class="note">No cards here yet.</div><a class="btn block" href="#/learn">Browse words</a>`;
  if (FL.i >= FL.ids.length) return `<h2>${title}</h2><div class="card"><div class="big">🎉 Deck finished</div><p>Learned: ${FL.ok} · Need revision: ${FL.rev}</p></div><div class="grid2"><button class="btn block" data-act="flrestart">Go again</button><a class="btn pri block" href="#/${FL.kind === "today" ? "play/daily" : "home"}">${FL.kind === "today" ? "Daily quiz →" : "Home"}</a></div>`;
  const w = BYID[FL.ids[FL.i]];
  const front = `<div class="w">${esc(w.w)}</div>${w.pr ? `<div class="pron">/ ${esc(w.pr)} /</div>` : ""}<div><span class="chip">${esc(w.pos)}</span></div><div style="margin-top:8px">${sayBtn(w.w)}</div><div class="tap">Tap card to flip</div>`;
  const back = `<div class="hin" style="font-size:1.6rem">${esc(w.hi)}</div><div>${esc(w.en)}</div><div class="lbl">Synonyms</div>${listChips(w.syn)}<div class="lbl">Antonyms</div>${listChips(w.ant)}${w.tr ? `<div class="note">💡 ${esc(w.tr)}</div>` : ""}<div class="tap">Tap to flip back</div>`;
  return `<div class="row between"><a href="#/learn" class="small">← Back</a><span class="muted small">${FL.i + 1} / ${FL.ids.length} · ${title}</span></div>
  <div class="bar" style="margin:8px 0"><i style="width:${FL.i / FL.ids.length * 100}%"></i></div>
  <div class="card flash" id="flashcard" tabindex="0" role="button" aria-label="Flashcard. Press Enter or Space to flip. Left arrow: need revision, right arrow: learned.">${FL.flip ? back : front}</div>
  <p class="muted small" style="text-align:center">Swipe → learned · Swipe ← need revision (or use buttons / arrow keys)</p>
  <div class="grid2"><button class="btn warn block" data-act="flrev">← Need Revision</button><button class="btn pri block" data-act="fllearn">Learned →</button></div>
  <div class="row" style="margin-top:10px"><button class="btn sm" data-act="flflip">Flip</button><button class="btn sm" data-act="flskip">Skip</button><button class="btn sm" data-act="flfull">Full card</button><button class="btn sm" data-act="bm" data-id="${esc(w.id)}" aria-pressed="${!!(S.prog[w.id] || {}).bm}">${(S.prog[w.id] || {}).bm ? "★" : "☆"}</button></div>
  <div id="fullcard"></div>`;
}
function flashRender() { $("#app").innerHTML = headerHTML() + flashHTML(); bindFlash(); }
function flashNext(kind) { if (kind === "l") { markLearned(FL.ids[FL.i]); FL.ok++; } else if (kind === "r") { markRevision(FL.ids[FL.i]); FL.rev++; } FL.i++; FL.flip = false; flashRender(); window.scrollTo(0, 0); }
function bindFlash() {
  const el = $("#flashcard"); if (!el) return; let x0 = null, moved = false;
  el.addEventListener("pointerdown", e => { x0 = e.clientX; moved = false; });
  el.addEventListener("pointerup", e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 70) { moved = true; flashNext(dx > 0 ? "l" : "r"); } else { FL.flip = !FL.flip; flashRender(); } });
  el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); FL.flip = !FL.flip; flashRender(); $("#flashcard").focus(); } else if (e.key === "ArrowRight") flashNext("l"); else if (e.key === "ArrowLeft") flashNext("r"); });
}
VIEWS.flash.after = bindFlash;

/* ---------- quiz setup ---------- */
let QS = { cats: null, diff: "all", level: "all", n: 0, timer: null };
VIEWS.quiz = () => {
  const avail = ALLCATS(); if (!QS.cats) QS.cats = new Set(avail); if (!QS.n) QS.n = S.settings.qlen; if (QS.timer == null) QS.timer = S.settings.timer;
  const dq = S.dq[today()], done = dq && dq.done;
  const pill = (act, val, label, on) => `<button class="btn" data-act="${act}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  return `<h2>Quiz</h2>
  <div class="card"><div class="row between"><div><b>Daily quiz</b> · ${CONFIG.dailyQuizLength} questions<br><span class="small muted">${done ? `Done today: ${dq.score}/${dq.qs.length}. Retakes are allowed but don't count for the streak.` : "Same set all day. Counts toward your streak (once per day)."}</span></div>
   <a class="btn pri" href="#/play/daily">${done ? "Retake" : "Start"}</a></div></div>
  <div class="card"><h3>Practice quiz — unlimited</h3>
   <div class="lbl">Questions</div><div class="pillset">${CONFIG.quizLengths.map(n => pill("qn", n, n, QS.n === n)).join("")}</div>
   <div class="lbl">Categories <button class="btn sm" data-act="qall" style="min-height:36px">All / none</button></div><div class="pillset">${CATS.filter(c => avail.includes(c.id)).map(c => pill("qc", c.id, c.name, QS.cats.has(c.id))).join("")}</div>
   <div class="lbl">Difficulty</div><div class="pillset">${[["all", "Any"], ["E", "Easy"], ["M", "Moderate"], ["H", "Hard"]].map(x => pill("qd", x[0], x[1], QS.diff === x[0])).join("")}</div>
   <div class="lbl">Exam level</div><div class="pillset">${[["all", "All"], ["C", "Clerk"], ["P", "PO"], ["M", "Mains"]].map(x => pill("ql", x[0], x[1], QS.level === x[0])).join("")}</div>
   <div class="lbl">Timer per question</div><div class="pillset">${CONFIG.timerOptions.map(t => pill("qt", t, t ? t + "s" : "Off", QS.timer === t)).join("")}</div>
   <button class="btn pri block" style="margin-top:14px" data-act="qstart">Start quiz</button></div>`;
};

/* ---------- quiz play ---------- */
function startQuiz(qs, mode, title) {
  if (!qs.length) { toast("Not enough questions for these filters. Try fewer filters."); return false; }
  QZ = { qs, i: 0, sel: null, mode, title: title || "Quiz", res: [], t: QS.timer || 0, left: 0 }; go("play/run"); return true;
}
VIEWS.play = arg => {
  if (arg === "daily") {
    const d = dailyQuiz(); QZ = { qs: d.qs, i: 0, sel: null, mode: "daily", title: "Daily quiz", res: [], t: S.settings.timer || 0, left: 0, first: !d.done }; history.replaceState(null, "", "#/play/run");
  }
  if (!QZ) { return `<div class="note">No quiz running.</div><a class="btn block" href="#/quiz">Set up a quiz</a>`; }
  return quizHTML();
};
VIEWS.play.after = () => { startTimer(); };
function quizHTML() {
  const q = QZ.qs[QZ.i], ans = QZ.sel != null;
  const opts = q.opts.map((o, i) => {
    let cls = "opt"; if (ans) { if (i === q.a) cls += " ok"; else if (i === QZ.sel) cls += " no"; }
    return `<button class="${cls}" data-act="ans" data-i="${i}" ${ans ? "disabled" : ""}><span class="k">${LETTERS[i]}</span>${esc(o)}${ans && i === q.a ? " ✓" : ans && i === QZ.sel ? " ✗" : ""}</button>`;
  }).join("");
  let fb = "";
  if (ans) {
    const ok = QZ.sel === q.a;
    fb = `<div class="note ${ok ? "good" : "bad"}"><b>${ok ? "Correct! 🎉" : QZ.sel < 0 ? "Time's up." : "Not quite."}</b> Answer: <b>${esc(q.opts[q.a])}</b></div>
     ${!ok && QZ.sel >= 0 ? `<div class="note bad"><b>Why was I wrong?</b> You chose "${esc(q.opts[QZ.sel])}". ${esc(q.notes[QZ.sel] || "It does not fit the sense or grammar of this question.")} The right choice is "${esc(q.opts[q.a])}".</div>` : ""}
     <div class="note"><b>Why is it correct?</b> ${esc(q.why)}</div>${q.how ? `<div class="note how"><b>How to use:</b> ${esc(q.how)}</div>` : ""}
     <button class="btn pri block" data-act="next">${QZ.i + 1 >= QZ.qs.length ? "See result" : "Next question →"}</button>`;
  }
  return `<div class="row between"><span class="small muted">${esc(QZ.title)} · ${QZ.i + 1}/${QZ.qs.length}</span><span class="chip">${esc(q.type)}</span></div>
  <div class="bar" style="margin:6px 0"><i style="width:${QZ.i / QZ.qs.length * 100}%"></i></div>
  ${QZ.t && !ans ? `<div class="timer" aria-hidden="true"><i id="tbar"></i></div>` : ""}
  ${q.passage ? `<div class="passage">${passHTML(q.passage)}</div>` : ""}
  <div class="qtext">${qHTML(q.q)}</div><div role="group" aria-label="Options">${opts}</div>${fb}
  <div style="margin-top:14px"><button class="btn sm" data-act="quit">Quit quiz</button></div>`;
}
function quizRender() { $("#app").innerHTML = headerHTML() + quizHTML(); startTimer(); const n = $(".note.good,.note.bad"); if (n) n.scrollIntoView({ block: "nearest" }); }
function startTimer() {
  clearInterval(route.tm); if (!QZ || !QZ.t || QZ.sel != null || CUR.name !== "play") return;
  QZ.left = QZ.t; const bar = $("#tbar"); const t0 = Date.now();
  route.tm = setInterval(() => { const e = (Date.now() - t0) / 1000; const l = QZ.t - e; if (bar) bar.style.width = Math.max(0, l / QZ.t * 100) + "%"; if (l <= 0) { clearInterval(route.tm); answer(-1); } }, 200);
}
function answer(i) {
  if (!QZ || QZ.sel != null) return; clearInterval(route.tm); const q = QZ.qs[QZ.i]; QZ.sel = i; const ok = i === q.a;
  QZ.res.push({ q, ok, sel: i }); recordAnswer(q, i); quizRender();
}
function finishQuiz() {
  const score = QZ.res.filter(r => r.ok).length; let counted = false;
  if (QZ.mode === "daily") { const d = S.dq[today()]; d.tries++; if (!d.done) { d.done = true; d.score = score; dayRec().q = true; counted = true; } }
  QZ.score = score; QZ.counted = counted; saveNow(); go("result");
}
VIEWS.result = () => {
  if (!QZ) return `<div class="note">No result to show.</div><a class="btn block" href="#/quiz">Quiz</a>`;
  const n = QZ.qs.length, sc = QZ.score, pct = Math.round(sc / n * 100), wrong = QZ.res.filter(r => !r.ok);
  return `<div class="card"><div class="lbl" style="margin-top:0">${esc(QZ.title)} — result</div><div class="big">${sc} / ${n} <span class="muted small">(${pct}%)</span></div>
   <p>${pct >= 80 ? "Excellent — exam-ready! 🏆" : pct >= 60 ? "Good work. Revise the misses below." : "Keep going — the wrong ones are saved in your notebook."}</p>
   ${QZ.mode === "daily" ? `<div class="note ${QZ.counted ? "good" : ""}">${QZ.counted ? "✅ Counted for today's streak." + (dayRec().w ? "" : " Finish today's words too to complete the day.") : "Retake — not counted for the streak."}</div>` : ""}</div>
  ${wrong.length ? `<h3>Review wrong answers</h3>` + wrong.map(r => `<div class="card flat"><div class="qtext" style="font-size:1rem">${qHTML(r.q.q)}</div><div class="small">Your answer: <b style="color:var(--bad)">${r.sel >= 0 ? esc(r.q.opts[r.sel]) : "(time up)"}</b><br>Correct: <b style="color:var(--good)">${esc(r.q.opts[r.q.a])}</b></div><div class="note">${esc(r.q.why)}</div></div>`).join("") : ""}
  <div class="grid2"><a class="btn pri block" href="#/quiz">New quiz</a><a class="btn block" href="#/home">Home</a></div>${wrong.length ? `<a class="btn block" style="margin-top:10px" href="#/notebook">📓 Wrong-words notebook</a>` : ""}`;
};

/* ---------- dashboard ---------- */
function weakWordIds() {
  const ids = new Set(Object.keys(S.wrong).filter(id => BYID[id]));
  Object.keys(S.prog).forEach(id => { const p = S.prog[id]; if (BYID[id] && p.bad > p.ok) ids.add(id); });
  return [...ids];
}
VIEWS.dash = () => {
  const sk = streaks(), T = S.totals, acc = T.a ? Math.round(T.c / T.a * 100) : 0, t = today();
  const catRows = CATS.map(c => { const s = S.stats[c.id] || { a: 0, c: 0 }; return { c, a: s.a, ok: s.c, p: s.a ? Math.round(s.c / s.a * 100) : null }; });
  const weak = catRows.filter(r => r.a >= CONFIG.weakMinAttempts && r.p < 80).sort((a, b) => a.p - b.p).slice(0, 3);
  const heat = []; for (let i = CONFIG.heatDays - 1; i >= 0; i--) { const d = addDays(t, -i), l = dayLevel(d); heat.push(`<i class="${l === 2 ? "f" : l === 1 ? "p" : ""} ${i === 0 ? "today" : ""}" title="${d}: ${["no practice", "partly done", "complete"][l]}"></i>`); }
  const lw = learnedCount(), badges = [...CONFIG.badgesStreak.map(n => [sk.best >= n, `🔥 ${n}-day streak`]), ...CONFIG.badgesWords.map(n => [lw >= n, `📘 ${n} words learned`])];
  const wk = weakWordIds();
  return `<h2>Progress</h2>
  <div class="grid3"><div class="card stat"><b>${lw}</b><span>Words learned</span></div><div class="card stat"><b>${revisionIds().length}</b><span>In revision</span></div><div class="card stat"><b>🔥${sk.cur}</b><span>Streak (best ${sk.best})</span></div>
   <div class="card stat"><b>${T.a}</b><span>Questions</span></div><div class="card stat"><b style="color:var(--good)">${T.c}</b><span>Correct</span></div><div class="card stat"><b style="color:var(--bad)">${T.a - T.c}</b><span>Wrong</span></div></div>
  <div class="card stat"><b>${acc}%</b><span>Overall accuracy</span></div>
  <div class="card"><h3>Last ${CONFIG.heatDays} days</h3><div class="heat" role="img" aria-label="Practice heat map">${heat.join("")}</div><p class="small muted">Dark = words + quiz done · light = one of the two.</p></div>
  <div class="card"><h3>Badges</h3>${badges.map(b => `<span class="badge ${b[0] ? "on" : ""}">${b[0] ? "🏅" : "🔒"} ${b[1]}</span>`).join("")}</div>
  <div class="card"><h3>Category accuracy</h3>${catRows.map(r => `<div style="margin:8px 0"><div class="row between small"><span>${r.c.name}</span><span>${r.p == null ? "—" : r.p + "% (" + r.ok + "/" + r.a + ")"}</span></div><div class="bar ${r.p != null && r.p < 60 ? "bad" : ""}"><i style="width:${r.p || 0}%"></i></div></div>`).join("")}</div>
  <div class="card"><h3>Weakest categories</h3>${weak.length ? weak.map(r => `<div class="row between"><span>${r.c.name}</span><b>${r.p}%</b></div>`).join("") : `<p class="muted">${T.a ? "No weak area yet — nice. Weak = below 80% after " + CONFIG.weakMinAttempts + "+ questions." : "Take a quiz to see your weak areas."}</p>`}
   <button class="btn pri block" data-act="weakq" ${wk.length ? "" : "disabled"} style="margin-top:8px">🎯 Practice my weak words (${wk.length})</button></div>
  <a class="btn block" href="#/notebook">📓 Wrong-words notebook (${Object.keys(S.wrong).length})</a>`;
};
VIEWS.notebook = () => {
  const keys = Object.keys(S.wrong).sort((a, b) => S.wrong[b].n - S.wrong[a].n); const wk = keys.filter(k => BYID[k]);
  return `<h2>Wrong-words notebook</h2><p class="muted small">Every word you missed. Answer it right twice in a quiz and it graduates out — or remove it yourself.</p>
  <div class="row" style="margin-bottom:10px"><button class="btn pri sm" data-act="weakq" ${wk.length ? "" : "disabled"}>🎯 Quiz these</button><a class="btn sm" href="#/flash/wrong">🃏 Flashcards</a></div>
  ${keys.length ? keys.map(k => BYID[k] ? `<div data-wrapid="${esc(k)}">${accHTML(BYID[k])}<div class="small muted" style="margin:-4px 0 8px 6px">Missed ${S.wrong[k].n}× · <button class="btn sm" data-act="unwrong" data-id="${esc(k)}" style="min-height:36px">Remove</button></div></div>` :
    S.wrongQ && S.wrongQ[k] ? `<div class="card flat"><div class="qtext" style="font-size:1rem">${qHTML(S.wrongQ[k].q)}</div>${S.wrongQ[k].passage ? `<div class="passage">${passHTML(S.wrongQ[k].passage)}</div>` : ""}<div class="small">Correct: <b style="color:var(--good)">${esc(S.wrongQ[k].opts[S.wrongQ[k].a])}</b></div><div class="note">${esc(S.wrongQ[k].why)}</div><button class="btn sm" data-act="unwrong" data-id="${esc(k)}">Remove</button></div>` : "").join("") : `<div class="note good">Nothing here — no wrong words yet. 🎉</div>`}`;
};

/* ---------- more / settings ---------- */
VIEWS.more = () => {
  const s = S.settings, ncap = ("Notification" in window) ? Notification.permission : "unsupported";
  return `<h2>Settings &amp; tools</h2>
  <div class="card"><h3>Appearance &amp; defaults</h3>
   <label for="s-theme">Theme</label><select id="s-theme" data-s="theme">${[["auto", "Match device"], ["light", "Light"], ["dark", "Dark"]].map(o => `<option value="${o[0]}" ${s.theme === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>
   <label for="s-level">Preferred exam level (for new words &amp; quizzes)</label><select id="s-level" data-s="level">${[["all", "All levels"], ["C", "Clerk"], ["P", "PO"], ["M", "Mains"]].map(o => `<option value="${o[0]}" ${s.level === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>
   <label for="s-timer">Default quiz timer</label><select id="s-timer" data-s="timer">${CONFIG.timerOptions.map(t => `<option value="${t}" ${s.timer === t ? "selected" : ""}>${t ? t + " seconds" : "Off"}</option>`).join("")}</select>
   <p class="small muted">Daily word count, quiz length and revision gaps live in the CONFIG object at the top of this file.</p></div>
  <div class="card"><h3>Daily reminder</h3>
   <label for="s-rt">Remind me at</label><input type="time" id="s-rt" value="${esc(s.remindAt)}">
   <div class="row" style="margin-top:10px"><button class="btn ${s.remindOn ? "pri" : ""}" data-act="remind" aria-pressed="${s.remindOn}">${s.remindOn ? "Reminder ON (tap to turn off)" : "Turn reminder on"}</button></div>
   <p class="small muted">Notification permission: <b>${ncap}</b>. A browser can only notify while this page is open or installed. <b>A phone alarm is the most reliable reminder</b> — set one as backup. If you haven't practised, a banner also shows on the Home screen.</p></div>
  <div class="card"><h3>Add my own word</h3><div id="addform">${addFormHTML()}</div></div>
  <div class="card"><h3>Export / import progress</h3><p class="small muted">Saves everything: progress, streaks, notebook and your own words.</p>
   <div class="row"><button class="btn pri sm" data-act="export">Download JSON</button><button class="btn sm" data-act="copyexp">Show JSON text</button></div>
   <label for="impbox">Import — paste JSON or choose a file</label><textarea id="impbox" placeholder="Paste exported JSON here"></textarea>
   <div class="row"><input type="file" id="impfile" accept="application/json,.json" style="max-width:100%"><button class="btn sm" data-act="import">Import</button></div><div id="impmsg" role="status"></div></div>
  <div class="card"><h3>Reset data</h3><p class="small muted">Deletes all progress and your own words from this device.</p><div id="resetbox"><button class="btn warn" data-act="reset1">Reset all data…</button></div></div>
  <p class="small muted" style="text-align:center">Word Dojo · ${ALL.length} words/phrases · ${PAIRS.length} confusing sets · works offline</p>`;
};
function addFormHTML() {
  const poss = ["noun", "verb", "adjective", "adverb", "pronoun", "preposition", "conjunction", "idiom", "phrasal verb", "one-word"];
  return `<label for="a-w">Word *</label><input type="text" id="a-w"><label for="a-pos">Part of speech *</label><select id="a-pos">${poss.map(p => `<option>${p}</option>`).join("")}</select>
  <label for="a-pr">Pronunciation hint</label><input type="text" id="a-pr" placeholder="ab-DIK-ate"><label for="a-hi">Hindi meaning *</label><input type="text" id="a-hi" lang="hi">
  <label for="a-en">English meaning *</label><input type="text" id="a-en"><label for="a-syn">Synonyms (comma separated)</label><input type="text" id="a-syn"><label for="a-ant">Antonyms (comma separated)</label><input type="text" id="a-ant">
  <label for="a-ex1">Example sentence (editorial style)</label><textarea id="a-ex1"></textarea><label for="a-ex2">Exam-style sentence — use ___ for the blank</label><textarea id="a-ex2"></textarea>
  <label for="a-tr">Memory trick</label><input type="text" id="a-tr"><label for="a-d">Difficulty</label><select id="a-d"><option value="E">Easy</option><option value="M" selected>Moderate</option><option value="H">Hard</option></select>
  <div id="addmsg" role="status" class="small" style="margin-top:8px"></div><button class="btn pri block" data-act="addword" style="margin-top:8px">Save word</button>`;
}
