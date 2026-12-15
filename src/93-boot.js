/* ============================================================
   ENGINE — events, settings tools, boot
   ============================================================ */
function applyTheme() { document.documentElement.setAttribute("data-theme", S.settings.theme); }
function refreshList() { const r = $("#results"); if (r) r.innerHTML = listHTML(); }
function qOf(ids, title, mode) { const qs = genQuiz({ n: Math.min(20, Math.max(10, ids.length * 2)), cats: [], ids: ids.concat(ids) }); return qs; }

document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, id = b.dataset.id, v = b.dataset.v;
  const rerenderCard = () => {
    const host = b.closest(".cardin"); if (host) { host.innerHTML = cardHTML(BYID[host.parentNode.dataset.id]); }
    else if (b.closest("#fullcard")) { $("#fullcard").innerHTML = cardHTML(BYID[FL.ids[FL.i]]); }
    else route();
  };
  switch (a) {
    case "say": speak(b.dataset.t); break;
    case "theme": S.settings.theme = ({ auto: "dark", dark: "light", light: "auto" })[S.settings.theme]; applyTheme(); save(); toast("Theme: " + S.settings.theme); break;
    case "learn": markLearned(id); toast("Marked learned ✓ — next review in " + CONFIG.srsIntervals[Math.min((S.prog[id].lvl || 1) - 1, CONFIG.srsIntervals.length - 1)] + " day(s)"); if (CUR.name === "daily") route(); else rerenderCard(); break;
    case "rev": markRevision(id); toast("Added to revision — back in " + CONFIG.needRevisionDays + " day"); if (CUR.name === "daily") route(); else rerenderCard(); break;
    case "bm": { const on = toggleBm(id); toast(on ? "Bookmarked ★" : "Bookmark removed"); if (CUR.name === "flash") flashRender(); else rerenderCard(); break; }
    case "open": F.q = BYID[id].w; F.cat = "all"; F.diff = F.pos = F.stat = "all"; break;
    case "more": F.lim += 40; refreshList(); break;
    case "pairquiz": { const p = BYID[id]; const qs = p.q.map((_, i) => genPairQ(p, i, Math.random)).filter(Boolean); startQuiz(qs, "pair", "Pair quiz"); break; }
    /* flashcards */
    case "fllearn": flashNext("l"); break; case "flrev": flashNext("r"); break; case "flskip": flashNext("s"); break;
    case "flflip": FL.flip = !FL.flip; flashRender(); break;
    case "flfull": { const f = $("#fullcard"); f.innerHTML = f.innerHTML ? "" : `<div class="card" style="margin-top:12px">${cardHTML(BYID[FL.ids[FL.i]])}</div>`; break; }
    case "flrestart": FL.ids = deckIds(FL.kind); FL.i = 0; FL.ok = FL.rev = 0; flashRender(); break;
    /* quiz setup */
    case "qn": QS.n = +v; S.settings.qlen = QS.n; save(); route(); break;
    case "qc": QS.cats.has(v) ? QS.cats.delete(v) : QS.cats.add(v); route(); break;
    case "qall": QS.cats = QS.cats.size ? new Set() : new Set(ALLCATS()); route(); break;
    case "qd": QS.diff = v; route(); break; case "ql": QS.level = v; route(); break; case "qt": QS.timer = +v; route(); break;
    case "quizcat": QS.cats = new Set([id]); break;
    case "qstart": { if (!QS.cats.size) { toast("Pick at least one category"); break; } const qs = genQuiz({ n: QS.n, cats: [...QS.cats], diff: QS.diff, level: QS.level }); startQuiz(qs, "practice", "Practice quiz"); break; }
    case "weakq": { const ids = weakWordIds(); const qs = genQuiz({ n: 15, cats: [], ids: ids.concat(ids) }); QS.timer = 0; startQuiz(qs, "weak", "Weak words"); break; }
    case "ans": answer(+b.dataset.i); break;
    case "next": QZ.sel = null; QZ.i++; if (QZ.i >= QZ.qs.length) finishQuiz(); else { quizRender(); window.scrollTo(0, 0); } break;
    case "quit": clearInterval(route.tm); QZ = null; go("quiz"); break;
    case "unwrong": delete S.wrong[id]; if (S.wrongQ) delete S.wrongQ[id]; save(); route(); break;
    /* settings */
    case "remind": toggleReminder(); break;
    case "addword": addWord(); break;
    case "export": exportData(); break;
    case "copyexp": { const t = $("#impbox"); t.value = JSON.stringify(S, null, 1); t.select(); toast("Copy this text and keep it safe"); break; }
    case "import": importData(); break;
    case "reset1": $("#resetbox").innerHTML = `<div class="note bad"><b>Delete everything?</b> This removes progress, streaks, notebook and your own words. It cannot be undone.</div><div class="row"><button class="btn danger" data-act="reset2">Yes, delete all</button><button class="btn" data-act="reset0">Cancel</button></div>`; break;
    case "reset0": $("#resetbox").innerHTML = `<button class="btn warn" data-act="reset1">Reset all data…</button>`; break;
    case "reset2": sDel(CONFIG.storageKey); S = freshState(); buildIndex(); FL = QZ = null; toast("All data reset"); route(); break;
  }
});
/* search + filters + settings inputs */
document.addEventListener("input", e => {
  if (e.target.id === "q") { F.q = e.target.value; F.lim = 40; if (CUR.name === "learn" && !$("#results").innerHTML && F.q) { route(); const q = $("#q"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } else refreshList(); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.f) { F[t.dataset.f] = t.value; F.lim = 40; if (CUR.name === "learn") { route(); } else refreshList(); }
  if (t.dataset.s) { const k = t.dataset.s; S.settings[k] = k === "timer" ? +t.value : t.value; if (k === "timer") QS.timer = S.settings.timer; applyTheme(); save(); }
  if (t.id === "s-rt") { S.settings.remindAt = t.value || CONFIG.reminderDefault; save(); }
  if (t.id === "impfile" && t.files[0]) { const r = new FileReader(); r.onload = () => { $("#impbox").value = r.result; }; r.readAsText(t.files[0]); }
});
/* lazy-fill accordions */
document.addEventListener("toggle", e => {
  const d = e.target; if (d.tagName !== "DETAILS" || !d.dataset.id || !d.open) return; const c = $(".cardin", d);
  if (c && !c.innerHTML) c.innerHTML = cardHTML(BYID[d.dataset.id]);
}, true);
window.addEventListener("hashchange", route);

/* ---------- reminder ---------- */
function toggleReminder() {
  const s = S.settings;
  if (s.remindOn) { s.remindOn = false; save(); route(); return; }
  s.remindOn = true; save();
  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().then(() => route()); else route();
  toast("Reminder on. A phone alarm is still the most reliable backup.");
}
function checkReminder() {
  const s = S.settings; if (!s.remindOn || practisedToday()) return; const n = new Date();
  if (pad(n.getHours()) + ":" + pad(n.getMinutes()) >= s.remindAt && s.lastNotif !== today()) {
    s.lastNotif = today(); save();
    if ("Notification" in window && Notification.permission === "granted") { try { new Notification("Word Dojo", { body: "Today's words and daily quiz are waiting. Keep your streak alive! 🔥" }); } catch (e) { } }
    toast("🔔 Time for today's Word Dojo practice");
  }
}

/* ---------- add / export / import ---------- */
function addWord() {
  const g = id => $("#" + id).value.trim(), m = $("#addmsg");
  const w = g("a-w"), hi = g("a-hi"), en = g("a-en"), pos = $("#a-pos").value;
  if (!w || !hi || !en) { m.textContent = "Please fill word, Hindi meaning and English meaning."; m.style.color = "var(--bad)"; return; }
  if (ALL.some(x => norm(x.w) === norm(w) && norm(x.pos) === norm(pos))) { m.textContent = "That word with this part of speech already exists."; m.style.color = "var(--bad)"; return; }
  const c = POS_DEFAULT_CAT[pos] || (pos === "idiom" ? "idiom" : pos === "phrasal verb" ? "phrasal" : pos === "one-word" ? "ows" : "noun");
  const o = { w, pos, pr: g("a-pr"), hi, en, syn: g("a-syn"), ant: g("a-ant"), ex1: g("a-ex1"), ex2: g("a-ex2"), tr: g("a-tr"), d: $("#a-d").value, c, id: "u_" + slug(w) + "_" + Date.now().toString(36), src: "B", ex: "CPM", custom: true };
  S.custom.push(o); save(); buildIndex(); m.textContent = `Saved "${w}" in ${catName(c)} ✓`; m.style.color = "var(--good)";
  $$("#addform input[type=text], #addform textarea").forEach(x => x.value = "");
}
function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }); const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "word-dojo-progress-" + today() + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Progress file downloaded");
}
function importData() {
  const m = $("#impmsg"), raw = $("#impbox").value.trim();
  try {
    const o = JSON.parse(raw); if (!o || typeof o !== "object" || !o.prog || !o.settings) throw new Error("This does not look like a Word Dojo export.");
    S = Object.assign(freshState(), o); S.settings = Object.assign(freshState().settings, o.settings); saveNow(); buildIndex(); applyTheme();
    m.className = "note good"; m.textContent = "Imported ✓ — progress restored.";
  } catch (err) { m.className = "note bad"; m.textContent = "Import failed: " + err.message; }
}

/* ---------- boot ---------- */
load(); buildIndex(); applyTheme();
if ("speechSynthesis" in window) { try { speechSynthesis.getVoices(); } catch (e) { } }
route(); setInterval(checkReminder, 30000); setTimeout(checkReminder, 1500);
if (S.settings.timer != null) QS.timer = S.settings.timer;
