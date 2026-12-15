/* ============================================================
   ENGINE — quiz generation (auto distractors, never duplicated)
   ============================================================ */
const POS4 = ["Noun", "Verb", "Adjective", "Adverb"];
const LETTERS = ["A", "B", "C", "D"];
const whyOf = w => `"${w.w}" (${w.pos}) = ${w.en} — ${w.hi}.` + (w.tr ? ` Trick: ${w.tr}` : "");
const howOf = w => w.how || "";

/* core builder: correct option + pool of {t,n} distractors -> question with 4 distinct options */
function buildQ(o, rng) {
  const seen = new Set([norm(o.correct.t)]); (o.forbid || []).forEach(x => seen.add(norm(x)));
  const d = [];
  for (const x of o.pool) { const k = norm(x.t); if (k && !seen.has(k)) { seen.add(k); d.push(x); if (d.length === 3) break; } }
  if (d.length < 3) return null;
  const opts = shuffle([{ ...o.correct, ok: true }, ...d], rng);
  return {
    type: o.type, cat: o.cat, wid: o.wid || "", q: o.q, passage: o.passage || "", opts: opts.map(x => x.t), notes: opts.map(x => x.n || ""),
    a: opts.findIndex(x => x.ok), why: o.why || "", how: o.how || ""
  };
}
/* pool of other words suited to w (same category for fixed-type cats, else same part of speech) */
function poolFor(w, rng) {
  const fixed = ["idiom", "ows", "phrasal", "spell", "how"].includes(w.c);
  let p = ALL.filter(x => x.id !== w.id && (fixed ? x.c === w.c : posKey(x) === posKey(w) && !["idiom", "ows", "phrasal", "spell", "how"].includes(x.c)));
  if (p.length < 8) p = ALL.filter(x => x.id !== w.id && posKey(x) === posKey(w));
  if (p.length < 8) p = ALL.filter(x => x.id !== w.id);
  return shuffle(p, rng);
}
const pick = (a, rng) => a[Math.floor(rng() * a.length)];

const GEN = {
  meaningEH(w, rng) {
    return buildQ({ type: "Meaning (English → Hindi)", cat: w.c, wid: w.id, q: `What is the Hindi meaning of "${w.w}"?`, correct: { t: w.hi },
      pool: poolFor(w, rng).map(x => ({ t: x.hi, n: `"${x.hi}" is the meaning of "${x.w}", not "${w.w}".` })), why: whyOf(w), how: howOf(w) }, rng);
  },
  meaningHE(w, rng) {
    return buildQ({ type: "Meaning (Hindi → English)", cat: w.c, wid: w.id, q: `Which English word means "${w.hi}"?`, correct: { t: w.w },
      pool: poolFor(w, rng).map(x => ({ t: x.w, n: `"${x.w}" means ${x.en} (${x.hi}).` })), why: whyOf(w), how: howOf(w) }, rng);
  },
  syn(w, rng) {
    if (w.syn.length < 1) return null;
    const bad = new Set([...w.syn, ...w.ant, w.w].map(norm));
    return buildQ({ type: "Synonym", cat: w.c, wid: w.id, q: `Choose the word closest in meaning to "${w.w}".`, correct: { t: pick(w.syn, rng) },
      pool: poolFor(w, rng).filter(x => !bad.has(norm(x.w)) && !x.syn.some(s => w.syn.map(norm).includes(norm(s)))).map(x => ({ t: x.w, n: `"${x.w}" means ${x.en}; it is not similar to "${w.w}".` })),
      why: `"${w.w}" means ${w.en}. Its synonyms: ${w.syn.join(", ")}.`, how: howOf(w) }, rng);
  },
  ant(w, rng) {
    if (w.ant.length < 1) return null;
    const bad = new Set([...w.syn, ...w.ant, w.w].map(norm));
    return buildQ({ type: "Antonym", cat: w.c, wid: w.id, q: `Choose the word OPPOSITE in meaning to "${w.w}".`, correct: { t: pick(w.ant, rng) },
      pool: poolFor(w, rng).filter(x => !bad.has(norm(x.w)) && !x.ant.some(s => w.ant.map(norm).includes(norm(s)))).map(x => ({ t: x.w, n: `"${x.w}" means ${x.en}; it is not the opposite of "${w.w}".` })),
      why: `"${w.w}" means ${w.en}. Its opposites: ${w.ant.join(", ")}.`, how: howOf(w) }, rng);
  },
  fill(w, rng) {
    if (!w.ex2 || !w.ex2.includes("___")) return null;
    return buildQ({ type: "Fill in the blank", cat: w.c, wid: w.id, q: "Fill in the blank:\n" + w.ex2, correct: { t: w.w },
      pool: poolFor(w, rng).map(x => ({ t: x.w, n: `"${x.w}" means ${x.en} — it does not fit the sense of this sentence.` })),
      why: `"${w.w}" fits because it means ${w.en}. Full sentence: ${w.ex2.replace("___", w.w)}`, how: howOf(w) }, rng);
  },
  odd(w, rng) {
    if (w.syn.length < 2 || w.ant.length < 1) return null;
    const grp = shuffle([w.w, ...w.syn], rng).slice(0, 3); const odd = pick(w.ant, rng);
    return buildQ({ type: "Odd one out", cat: w.c, wid: w.id, q: "Which word does NOT belong with the others?", correct: { t: odd },
      pool: grp.map(t => ({ t, n: `"${t}" is close in meaning to "${w.w}" (${w.en}).` })),
      why: `${grp.join(", ")} are all similar in meaning (${w.en}). "${odd}" is the opposite, so it is the odd one out.`, how: howOf(w) }, rng);
  },
  ident(w, rng) {
    const p = posKey(w); const nice = { noun: "Noun", verb: "Verb", adjective: "Adjective", adverb: "Adverb" }[p];
    if (!nice || !w.ex1) return null; const re = new RegExp("\\b" + w.w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
    if (!re.test(w.ex1)) return null;
    const q = "Identify the part of speech of the marked word:\n" + w.ex1.replace(re, m => "‹" + m + "›");
    const o = shuffle(POS4, rng); const a = o.indexOf(nice);
    return { type: "Part of speech", cat: w.c, wid: w.id, q, passage: "", opts: o, notes: o.map(x => x === nice ? "" : `Here "${w.w}" is not used as a ${x.toLowerCase()}.`), a,
      why: `In this sentence "${w.w}" is a${/^[aeiou]/i.test(nice) ? "n" : ""} ${nice.toLowerCase()}: ${w.en}.`, how: howOf(w) };
  },
  ows(w, rng) {
    return buildQ({ type: "One-word substitution", cat: w.c, wid: w.id, q: `One word for:\n"${w.en}"`, correct: { t: w.w },
      pool: poolFor(w, rng).map(x => ({ t: x.w, n: `"${x.w}" means ${x.en}.` })), why: `${w.w} = ${w.en} (${w.hi}).`, how: howOf(w) }, rng);
  },
  idiom(w, rng) {
    return buildQ({ type: w.c === "idiom" ? "Idiom meaning" : "Phrasal verb meaning", cat: w.c, wid: w.id, q: `What does "${w.w}" mean?`, correct: { t: w.en },
      pool: poolFor(w, rng).map(x => ({ t: x.en, n: `That is the meaning of "${x.w}".` })), why: `"${w.w}" = ${w.en} (${w.hi}).` + (w.ex2 ? ` Example: ${w.ex2.replace("___", w.w)}` : ""), how: howOf(w) }, rng);
  },
  spell(w, rng) {
    if (w.mis.length < 3) return null;
    return buildQ({ type: "Spelling", cat: w.c, wid: w.id, q: `Which is the correct spelling? (meaning: ${w.en})`, correct: { t: w.w },
      pool: w.mis.map(m => ({ t: m, n: `"${m}" is a common misspelling.` })), why: `Correct spelling: ${w.w}. ${w.tr || ""}`, how: howOf(w) }, rng);
  }
};
const TYPES_BY_CAT = {
  noun: ["meaningEH", "meaningHE", "syn", "ant", "fill", "odd"], verb: ["meaningEH", "meaningHE", "syn", "ant", "fill", "odd"],
  adj: ["meaningEH", "meaningHE", "syn", "ant", "fill", "odd", "ident"], adv: ["meaningEH", "meaningHE", "syn", "ant", "fill", "odd", "ident"],
  hindu: ["meaningEH", "meaningHE", "syn", "ant", "fill", "odd"], pron: ["meaningEH", "meaningHE"],
  idiom: ["idiom", "idiom", "fill"], how: ["idiom", "fill"], phrasal: ["idiom", "fill"], ows: ["ows", "meaningEH"], spell: ["spell", "meaningHE"]
};
function genWord(w, rng, only) {
  const types = shuffle(only ? [only] : (TYPES_BY_CAT[w.c] || ["meaningEH"]), rng);
  for (const t of types) { const q = GEN[t](w, rng); if (q) return q; }
  return null;
}
function genPairQ(p, qi, rng) {
  const [s, a, why] = p.q[qi]; const set = p.ws.map(x => x.w);
  const NOD = new Set(["since", "beside", "accept", "lay", "rise", "later", "farther", "quiet", "lose"]);
  const others = shuffle(PAIRS.filter(x => x !== p && !NOD.has(x.ws[0].w)).flatMap(x => x.ws), rng);
  return buildQ({ type: "Confusing words", cat: "diff", wid: p.id, q: "Choose the right word:\n" + s, correct: { t: set[a], n: "" },
    pool: [...p.ws.filter((_, i) => i !== a).map(x => ({ t: x.w, n: `"${x.w}" (${x.pos}) means ${x.en} — it does not fit this sentence.` })),
      ...others.map(x => ({ t: x.w, n: `"${x.w}" means ${x.en} — wrong sense here.` }))], why, how: p.how || "" }, rng);
}
function genQbank(q, rng) {
  const idx = shuffle(q.o.map((t, i) => i), rng); const opts = idx.map(i => q.o[i]);
  return { type: q.c === "pron" ? "Pronoun usage" : "How & Why", cat: q.c, wid: "", key: "qb_" + hashStr(q.q), q: q.q, passage: "", opts, notes: opts.map(() => ""), a: idx.indexOf(q.a), why: q.why, how: q.how };
}
function genCloze(c, bi, rng) {
  const txt = c.text.replace(/\{(\d+)\}/g, (m, n) => +n === bi ? "_____ (" + (bi + 1) + ")" : "<b>" + c.b[+n].a + "</b>");
  const b = c.b[bi];
  const q = buildQ({ type: "Cloze passage", cat: "cloze", q: `Choose the word for blank (${bi + 1}).`, passage: txt, correct: { t: b.a }, pool: b.d.map(t => ({ t, n: "" })), why: b.why, how: "" }, rng);
  if (q) q.key = "cz_" + hashStr(c.text) + bi; return q;
}

/* build candidate lists per category, then round-robin so every chosen category is represented */
function candidates(cat, f) {
  const okf = x => (f.diff === "all" || (x.d || "M") === f.diff) && (f.level === "all" || (x.ex || "CPM").includes(f.level));
  if (cat === "diff") return PAIRS.filter(okf).flatMap(p => p.q.map((_, i) => ({ k: "pair", p, i })));
  if (cat === "how" || cat === "pron") return [...QBANK.filter(q => q.c === cat).map(q => ({ k: "qb", q })), ...ALL.filter(w => w.c === cat).map(w => ({ k: "w", w }))];
  if (cat === "cloze") return CLOZE.flatMap(c => c.b.map((_, i) => ({ k: "cz", c, i })));
  return ALL.filter(w => w.c === cat && okf(w)).map(w => ({ k: "w", w }));
}
function genQuiz({ n, cats, diff = "all", level = "all", rng = Math.random, ids = null }) {
  const f = { diff, level }; const out = []; const used = new Set();
  let lists;
  if (ids) lists = [shuffle(ids.map(id => BYID[id]).filter(Boolean).map(w => w.ws ? { k: "pairw", p: w } : { k: "w", w }), rng)];
  else lists = cats.map(c => shuffle(candidates(c, f), rng)).filter(l => l.length);
  let guard = 0;
  while (out.length < n && lists.some(l => l.length) && guard++ < 5000) {
    for (const l of lists) {
      if (out.length >= n) break;
      const it = l.pop(); if (!it) continue; let q = null;
      if (it.k === "w") { if (used.has(it.w.id)) continue; q = genWord(it.w, rng); if (q) used.add(it.w.id); }
      else if (it.k === "pair") q = genPairQ(it.p, it.i, rng);
      else if (it.k === "pairw") q = genPairQ(it.p, Math.floor(rng() * it.p.q.length), rng);
      else if (it.k === "qb") q = genQbank(it.q, rng);
      else if (it.k === "cz") q = genCloze(it.c, it.i, rng);
      if (q) out.push(q);
    }
  }
  return out;
}
const ALLCATS = () => CATS.map(c => c.id).filter(id => candidates(id, { diff: "all", level: "all" }).length);

/* daily quiz: fixed per date, mixes all categories, stored so it never changes */
function dailyQuiz() {
  const t = today(); let d = S.dq[t];
  if (d && d.qs && d.qs.length) return d;
  const rng = rngFrom("quiz-" + t);
  const qs = genQuiz({ n: CONFIG.dailyQuizLength, cats: shuffle(ALLCATS(), rng), rng });
  d = S.dq[t] = { qs, done: false, score: 0, tries: 0 }; save(); return d;
}

/* record an answer in stats / wrong notebook */
function recordAnswer(q, sel) {
  const ok = sel === q.a; const st = S.stats[q.cat] || (S.stats[q.cat] = { a: 0, c: 0 });
  st.a++; S.totals.a++; if (ok) { st.c++; S.totals.c++; }
  if (q.wid && BYID[q.wid]) { const p = pr(q.wid); p.seen++; ok ? p.ok++ : p.bad++; }
  S.wrongQ = S.wrongQ || {};
  const key = q.wid || q.key;
  if (key) {
    if (ok) { const w = S.wrong[key]; if (w) { w.ok++; if (w.ok >= 2) { delete S.wrong[key]; delete S.wrongQ[key]; } } }
    else { const w = S.wrong[key] || (S.wrong[key] = { n: 0, ok: 0 }); w.n++; w.ok = 0; if (!q.wid) S.wrongQ[key] = q; }
  }
  save(); return ok;
}
