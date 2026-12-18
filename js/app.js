import { generators, topics } from "./gen/index.js";
import { makeRng, mcq } from "./engine.js";

const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
const LETTERS = "ABCDE";

/* ---------- storage (wrapped: private windows can throw) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem("nmp:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("nmp:" + k, JSON.stringify(v)); } catch {} },
};

const settings = { topics: topics.slice(), source: "gen", weak: false, testN: 25, testPer: 90, ...store.get("settings", {}) };
settings.topics = settings.topics.filter((t) => topics.includes(t));
if (!settings.topics.length) settings.topics = topics.slice();
const saveSettings = () => store.set("settings", settings);

const stats = { topics: {}, tests: [], ...store.get("stats", {}) };
const saveStats = () => store.set("stats", stats);
function record(topic, ok, secs) {
  const s = (stats.topics[topic] ||= { seen: 0, correct: 0, secs: 0 });
  s.seen++; if (ok) s.correct++; s.secs += Math.min(secs, 600);
  saveStats();
}

/* ---------- formatting ---------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function fmt(s) {
  return esc(s)
    .replace(/\^\(([^()]*)\)/g, "<sup>$1</sup>")
    .replace(/\^(-?\d+(?:\.\d+)?|-?[a-zA-Zα-ω])/g, "<sup>$1</sup>")
    .replace(/(?<=[\d)>]) x (?=[\d(√-])/g, " × ");
}
const clock = (secs) => { secs = Math.max(0, Math.round(secs)); return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`; };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const loadingCard = (label) => `<div class="card" aria-busy="true"><p class="skl-label">${label}</p><div class="skl skl-tag"></div><div class="skl skl-q"></div><div class="skl skl-q short"></div>${'<div class="skl skl-opt"></div>'.repeat(5)}</div>`;

function toast(msg) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; t.setAttribute("role", "status");
  document.body.append(t); setTimeout(() => t.remove(), 1600);
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); } catch { prompt("Copy this link:", text); }
}

/* ---------- questions ---------- */
const byId = new Map(generators.map((g) => [g.id, g]));
let bank = null;
async function loadBank() {
  if (!bank) bank = await fetch("data/bank.json").then((r) => r.json());
  return bank;
}
const randSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646 + 1; } catch { return Math.floor(Math.random() * 2147483646) + 1; } };

function fromGen(id, seed) {
  const g = byId.get(id);
  const m = mcq(makeRng(seed ^ 0x5bd1e995), g.gen(makeRng(seed)));
  return { key: `${id}.${seed}`, gid: id, topic: g.topic, pattern: g.name, q: m.q, options: m.options, answer: m.answer, w: m.w };
}
function fromBank(b) {
  return { key: `bank.${b.id}`, gid: `bank.${b.id}`, topic: b.topic, pattern: `Bank #${b.id}, ${b.subtopic}`, q: b.question, options: b.options, answer: "abcde".indexOf(b.answer), w: b.working };
}
async function fromKey(key) {
  const i = key.lastIndexOf("."), id = key.slice(0, i), n = Number(key.slice(i + 1));
  if (id === "bank") { const b = (await loadBank()).find((x) => x.id === n); return b && fromBank(b); }
  return byId.has(id) && Number.isInteger(n) && n > 0 ? fromGen(id, n) : null;
}

function weightedPick(rng, arr, w) {
  const ws = arr.map(w), tot = ws.reduce((a, b) => a + b, 0);
  let x = rng.next() * tot;
  for (let i = 0; i < arr.length; i++) { x -= ws[i]; if (x < 0) return arr[i]; }
  return arr[arr.length - 1];
}
function weakWeight(t) {
  const s = stats.topics[t];
  if (!s || s.seen < 3) return 1.5;
  return 0.4 + 3 * (1 - s.correct / s.seen);
}

// Draw one question. `avoid` holds recent pattern / bank ids so repeats are rare.
async function draw(rng, { topicsIn, source, weak, avoid }) {
  for (let tries = 0; ; tries++) {
    const t = weak ? weightedPick(rng, topicsIn, weakWeight) : rng.pick(topicsIn);
    const src = source === "mixed" ? (rng.chance(0.5) ? "gen" : "bank") : source;
    let q;
    if (src === "bank") {
      const pool = (await loadBank()).filter((b) => b.topic === t);
      if (pool.length) q = fromBank(rng.pick(pool));
    }
    if (!q) q = fromGen(rng.pick(generators.filter((g) => g.topic === t)).id, rng.int(1, 2147483646));
    if (!avoid.has(q.gid) || tries > 12) return q;
  }
}

/* ---------- topic mask for share links ---------- */
const encTopics = (ts) => (ts.length === topics.length ? "" : topics.reduce((m, t, i) => (ts.includes(t) ? m + 2 ** i : m), 0).toString(36));
const decTopics = (s) => { const m = parseInt(s, 36); const ts = topics.filter((_, i) => Math.floor(m / 2 ** i) % 2 === 1); return ts.length ? ts : topics.slice(); };
const baseUrl = () => location.origin + location.pathname;

/* ---------- filters ---------- */
function renderFilters() {
  $("#source").value = settings.source;
  $("#weak").checked = settings.weak;
  $("#topic-list").innerHTML = topics.map((t) => `<label><input type="checkbox" value="${esc(t)}" ${settings.topics.includes(t) ? "checked" : ""}> ${esc(t)}</label>`).join("");
  updateTopicCount();
}
function updateTopicCount() {
  $("#topic-count").textContent = settings.topics.length === topics.length ? `all ${topics.length}` : `${settings.topics.length} of ${topics.length}`;
}
$("#source").addEventListener("change", (e) => { settings.source = e.target.value; saveSettings(); onFiltersChanged(); });
$("#weak").addEventListener("change", (e) => { settings.weak = e.target.checked; saveSettings(); });
$("#topic-list").addEventListener("change", () => {
  const picked = [...document.querySelectorAll("#topic-list input:checked")].map((i) => i.value);
  settings.topics = picked.length ? picked : settings.topics;
  if (!picked.length) { toast("Keep at least one topic"); renderFilters(); return; }
  saveSettings(); updateTopicCount(); onFiltersChanged();
});
$("#topic-search")?.addEventListener("input", (e) => {
  const needle = e.target.value.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll("#topic-list label").forEach((label) => {
    const match = !needle || label.textContent.toLowerCase().includes(needle);
    label.hidden = !match;
    if (match) shown++;
  });
  const none = $("#topic-none");
  if (none) none.hidden = shown > 0;
});
$("#topic-picker").addEventListener("click", (e) => {
  const b = e.target.closest("[data-topics]"); if (!b) return;
  settings.topics = b.dataset.topics === "all" ? topics.slice() : [topics[0]];
  saveSettings(); renderFilters(); onFiltersChanged();
});
function onFiltersChanged() {
  if (route === "practice" && P.q && P.chosen == null) nextPractice();
}

/* ---------- practice ---------- */
const P = { q: null, chosen: null, start: 0, secs: 0, recent: [], session: { n: 0, correct: 0, secs: 0 }, timer: 0 };

async function nextPractice(forced) {
  const q = forced || (await draw(makeRng(randSeed()), { topicsIn: settings.topics, source: settings.source, weak: settings.weak, avoid: new Set(P.recent) }));
  if (!forced && location.search.includes("q=")) history.replaceState(null, "", baseUrl() + location.hash);
  P.recent = [q.gid, ...P.recent].slice(0, 8);
  Object.assign(P, { q, chosen: null, start: performance.now(), secs: 0 });
  renderPractice();
}
function answerPractice(i) {
  if (P.chosen != null || !P.q) return;
  P.chosen = i;
  P.secs = (performance.now() - P.start) / 1000;
  const ok = i === P.q.answer;
  P.session.n++; if (ok) P.session.correct++; P.session.secs += P.secs;
  record(P.q.topic, ok, P.secs);
  renderPractice();
  $("#next")?.focus({ preventScroll: true });
}
function optionClass(q, i, chosen, reveal) {
  if (!reveal) return chosen === i ? "picked" : "";
  if (i === q.answer) return "right";
  if (i === chosen) return "wrong";
  return "faded";
}
function questionCard(q, chosen, reveal, extra = "") {
  return `<article class="card">
    <p class="tag">${esc(q.topic)} <span>· ${fmt(q.pattern)}</span></p>
    <p class="q">${fmt(q.q)}</p>
    <ol class="opts">${q.options.map((o, i) => `<li><button type="button" class="opt ${optionClass(q, i, chosen, reveal)}" data-i="${i}" ${reveal && extra !== "review" ? "disabled" : ""}><kbd>${LETTERS[i]}</kbd><span>${fmt(o)}</span></button></li>`).join("")}</ol>
    ${reveal ? `<div class="working"><p class="verdict ${chosen === q.answer ? "good" : "bad"}">${chosen === q.answer ? "Correct" : chosen == null ? `Not answered. Answer: ${LETTERS[q.answer]}` : `Answer: ${LETTERS[q.answer]}`}</p><p class="how">${fmt(q.w)}</p></div>` : ""}
    ${extra && extra !== "review" ? extra : ""}
  </article>`;
}
function renderPractice() {
  clearInterval(P.timer);
  if (!P.q) { view.innerHTML = loadingCard("Preparing your next question…"); return; }
  const done = P.chosen != null, s = P.session;
  view.innerHTML = `
    <div class="bar">
      <span class="tnum">${s.n ? `${s.correct} of ${s.n} correct this session, ${clock(s.secs / s.n)} average` : "Answer with 1 to 5 or A to E"}</span>
      <span class="tnum" id="clock">${clock(done ? P.secs : 0)}</span>
    </div>
    ${questionCard(P.q, P.chosen, done, `<div class="actions">
      ${done ? `<button type="button" class="btn primary" id="next">Next question</button>` : `<button type="button" class="btn" id="next">Skip</button>`}
      <button type="button" class="btn quiet" id="share">Copy link to this question</button>
      <span class="hint">${done ? "Enter for next" : ""}</span>
    </div>`)}`;
  if (!done) P.timer = setInterval(() => { const c = $("#clock"); if (c) c.textContent = clock((performance.now() - P.start) / 1000); }, 1000);
}
view.addEventListener("click", (e) => {
  if (route !== "practice") return;
  const opt = e.target.closest(".opt"); if (opt) return answerPractice(Number(opt.dataset.i));
  if (e.target.closest("#next")) return nextPractice();
  if (e.target.closest("#share")) return copy(`${baseUrl()}?q=${P.q.key}`, "Link copied");
});

/* ---------- test ---------- */
const T = { phase: "setup", seed: 0, n: 25, per: 90, topicsIn: null, source: "gen", qs: [], ans: [], cur: 0, endsAt: 0, usedSecs: 0, timer: 0, shared: false };

async function buildTest() {
  view.innerHTML = loadingCard("Building your test…");
  const rng = makeRng(T.seed), avoid = new Set(), qs = [];
  for (let i = 0; i < T.n; i++) { const q = await draw(rng, { topicsIn: T.topicsIn, source: T.source, weak: false, avoid }); avoid.add(q.gid); qs.push(q); }
  Object.assign(T, { qs, ans: Array(T.n).fill(null), cur: 0, phase: "run", endsAt: Date.now() + T.n * T.per * 1000 });
  renderTest(); tick();
}
function tick() {
  clearInterval(T.timer);
  T.timer = setInterval(() => {
    const left = (T.endsAt - Date.now()) / 1000, el = $("#timer");
    if (el) { el.textContent = clock(left); el.classList.toggle("low", left < 60); }
    if (left <= 0) finishTest();
  }, 500);
}
function finishTest() {
  clearInterval(T.timer);
  if (T.phase !== "run") return;
  T.usedSecs = Math.min(T.n * T.per, T.n * T.per - (T.endsAt - Date.now()) / 1000);
  T.phase = "result"; T.cur = 0;
  const score = T.qs.filter((q, i) => T.ans[i] === q.answer).length;
  T.qs.forEach((q, i) => { if (T.ans[i] != null) record(q.topic, T.ans[i] === q.answer, T.usedSecs / T.n); });
  stats.tests = [{ at: Date.now(), n: T.n, score, secs: Math.round(T.usedSecs) }, ...stats.tests].slice(0, 30);
  saveStats();
  renderTest(); window.scrollTo(0, 0);
}
function testLink() {
  const p = new URLSearchParams({ test: T.seed, n: T.n, per: T.per });
  if (T.source !== "gen") p.set("src", T.source);
  const tm = encTopics(T.topicsIn); if (tm) p.set("t", tm);
  return `${baseUrl()}?${p}`;
}
function seg(name, values, cur, unit = "") {
  return `<div class="seg" role="radiogroup">${values.map((v) => `<label><input type="radio" name="${name}" value="${v}" ${v === cur ? "checked" : ""}><span>${v}${unit}</span></label>`).join("")}</div>`;
}
function renderTest() {
  setFiltersVisible(T.phase === "setup" && !T.shared);
  if (T.phase === "setup") {
    const n = T.shared ? T.n : settings.testN, per = T.shared ? T.per : settings.testPer;
    view.innerHTML = `<div class="setup">
      <h1>${T.shared ? "Shared test" : "Timed test"}</h1>
      <p class="lede">${T.shared ? `Someone sent you this test. Everyone who opens the link gets the same ${n} questions in the same order.` : "Questions are drawn from the topics and source chosen above. Answers are hidden until you submit, and the test submits itself when time runs out."}</p>
      ${T.shared ? `<p class="lede tnum">${n} questions, ${clock(n * per)} total (${per} s per question).</p>` : `<div class="rows">
        <div class="row"><span>Questions</span>${seg("n", [10, 25, 50], n)}</div>
        <div class="row"><span>Time per question</span>${seg("per", [60, 90, 120], per, " s")}</div>
      </div>`}
      <div class="actions"><button type="button" class="btn primary" id="start">Start test</button>${T.shared ? `<button type="button" class="btn quiet" id="own">Make my own test instead</button>` : ""}</div>
    </div>`;
    return;
  }
  const q = T.qs[T.cur], res = T.phase === "result";
  const palette = `<div class="palette">${T.qs.map((x, i) => {
    const c = res ? (T.ans[i] === x.answer ? "right" : "wrong") : T.ans[i] != null ? "done" : "";
    return `<button type="button" class="${c} ${i === T.cur ? "cur" : ""}" data-go="${i}" aria-label="Question ${i + 1}">${i + 1}</button>`;
  }).join("")}</div>`;
  if (res) {
    const score = T.qs.filter((x, i) => T.ans[i] === x.answer).length;
    const by = {};
    T.qs.forEach((x, i) => { const b = (by[x.topic] ||= { n: 0, c: 0 }); b.n++; if (T.ans[i] === x.answer) b.c++; });
    const rows = Object.entries(by).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
    const pctScore = pct(score, T.n);
    const note = pctScore >= 80 ? "Strong work. Skim the review below for anything still shaky, then try a harder mix."
      : pctScore >= 50 ? "Solid progress. The topics table shows where the marks went — focus practice there next."
      : "A tough paper. Pick your weakest topic above, drill it in Practice, and retake when it clicks.";
    view.innerHTML = `<div class="result">
      <h1>Result</h1>
      <div class="score"><strong>${score} / ${T.n}</strong><span>${pctScore}%, ${clock(T.usedSecs)} used of ${clock(T.n * T.per)}, ${T.ans.filter((a) => a == null).length} unanswered</span></div>
      <p class="result-note">${note}</p>
      <div class="actions" style="margin-top:0"><button type="button" class="btn primary" id="again">New test</button><button type="button" class="btn quiet" id="link">Copy link to this test</button></div>
      <div class="section"><h2>By topic</h2><table><thead><tr><th>Topic</th><th class="num">Score</th></tr></thead><tbody>
        ${rows.map(([t, b]) => `<tr><td>${esc(t)}</td><td class="num">${b.c} / ${b.n}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="section"><h2>Review</h2>${palette}<div class="review" id="review">${questionCard(q, T.ans[T.cur], true, "review")}
        <div class="actions" style="margin-top:0"><button type="button" class="btn" id="prev" ${T.cur ? "" : "disabled"}>Previous</button><button type="button" class="btn" id="fwd" ${T.cur < T.n - 1 ? "" : "disabled"}>Next</button></div></div></div>
    </div>`;
    return;
  }
  view.innerHTML = `
    <div class="bar"><span class="tnum">Question ${T.cur + 1} of ${T.n}, ${T.ans.filter((a) => a != null).length} answered</span><span class="timer tnum" id="timer">${clock((T.endsAt - Date.now()) / 1000)}</span></div>
    ${questionCard(q, T.ans[T.cur], false, `<div class="actions">
      <button type="button" class="btn" id="prev" ${T.cur ? "" : "disabled"}>Previous</button>
      ${T.cur < T.n - 1 ? `<button type="button" class="btn primary" id="fwd">Next</button>` : `<button type="button" class="btn primary" id="submit">Submit test</button>`}
      ${T.cur < T.n - 1 ? `<button type="button" class="btn quiet" id="submit">Submit now</button>` : ""}
    </div>`)}
    ${palette}`;
}
function goTest(i) { if (i < 0 || i >= T.n) return; T.cur = i; renderTest(); }
view.addEventListener("click", (e) => {
  if (route !== "test") return;
  const t = e.target;
  if (T.phase === "setup") {
    if (t.closest("#start")) {
      if (!T.shared) Object.assign(T, { seed: randSeed(), n: settings.testN, per: settings.testPer, topicsIn: settings.topics.slice(), source: settings.source });
      return buildTest();
    }
    if (t.closest("#own")) { T.shared = false; history.replaceState(null, "", baseUrl() + "#test"); return renderTest(); }
    return;
  }
  const go = t.closest("[data-go]"); if (go) return goTest(Number(go.dataset.go));
  if (t.closest("#prev")) return goTest(T.cur - 1);
  if (t.closest("#fwd")) return goTest(T.cur + 1);
  if (T.phase === "run") {
    const opt = t.closest(".opt");
    if (opt) { const i = Number(opt.dataset.i); T.ans[T.cur] = T.ans[T.cur] === i ? null : i; return renderTest(); }
    if (t.closest("#submit")) {
      const left = T.ans.filter((a) => a == null).length;
      if (!left || confirm(`${left} question${left === 1 ? " is" : "s are"} unanswered. Submit anyway?`)) finishTest();
    }
  } else {
    if (t.closest("#again")) { T.phase = "setup"; T.shared = false; history.replaceState(null, "", baseUrl() + "#test"); return renderTest(); }
    if (t.closest("#link")) return copy(testLink(), "Test link copied");
  }
});
view.addEventListener("change", (e) => {
  if (route === "test" && T.phase === "setup" && e.target.name) {
    if (e.target.name === "n") settings.testN = Number(e.target.value);
    if (e.target.name === "per") settings.testPer = Number(e.target.value);
    saveSettings();
  }
});
addEventListener("beforeunload", (e) => { if (T.phase === "run") e.preventDefault(); });

/* ---------- progress ---------- */
function renderProgress() {
  const rows = topics.map((t) => [t, stats.topics[t]]).filter(([, s]) => s && s.seen);
  rows.sort((a, b) => a[1].correct / a[1].seen - b[1].correct / b[1].seen);
  const tot = rows.reduce((a, [, s]) => ({ seen: a.seen + s.seen, correct: a.correct + s.correct }), { seen: 0, correct: 0 });
  view.innerHTML = `<div class="progress">
    <h1>Progress</h1>
    <p class="lede">${tot.seen ? `${tot.correct} of ${tot.seen} correct overall (${pct(tot.correct, tot.seen)}%). Weakest topics first; turn on "Focus on weak topics" in Practice to see more of them.` : "Nothing answered yet. Results from Practice and Test show up here — weakest topics first, so you know what to work on."}</p>
    ${rows.length ? `<table><thead><tr><th>Topic</th><th class="num">Answered</th><th class="num">Accuracy</th><th class="num hide-sm">Avg time</th></tr></thead><tbody>
      ${rows.map(([t, s]) => { const p = pct(s.correct, s.seen); return `<tr><td>${esc(t)}</td><td class="num">${s.seen}</td><td class="num"><span class="meter" aria-hidden="true"><i class="${p < 50 ? "low" : p < 75 ? "mid" : ""}" style="width:${p}%"></i></span>${p}%</td><td class="num hide-sm">${clock(s.secs / s.seen)}</td></tr>`; }).join("")}
    </tbody></table>` : `<div class="empty-state"><p class="lede" style="margin:0">Start with a few practice questions — it takes a minute, and your weak spots will appear here automatically.</p><div class="actions"><a class="btn primary" href="#practice">Start practice</a><a class="btn" href="#test">Take a timed test</a></div></div>`}
    ${stats.tests.length ? `<div class="section"><h2>Recent tests</h2><table><thead><tr><th>Date</th><th class="num">Score</th><th class="num">Time</th></tr></thead><tbody>
      ${stats.tests.map((x) => `<tr><td>${new Date(x.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</td><td class="num">${x.score} / ${x.n} (${pct(x.score, x.n)}%)</td><td class="num">${clock(x.secs)}</td></tr>`).join("")}
    </tbody></table></div>` : ""}
    ${tot.seen || stats.tests.length ? `<div class="actions section"><button type="button" class="btn quiet" id="reset">Reset progress</button></div>` : ""}
  </div>`;
}
view.addEventListener("click", (e) => {
  if (route === "progress" && e.target.closest("#reset") && confirm("Clear all progress stored in this browser?")) {
    stats.topics = {}; stats.tests = []; saveStats(); renderProgress();
  }
});

/* ---------- question bank browser ---------- */
const B = { data: null, error: false, q: "", topic: "all", subtopic: "all", sort: "id", showAns: false, page: 1, per: 20, selected: null, chosen: null, revealed: false, pendingId: null };
const bankMatches = () => {
  const needle = B.q.trim().toLowerCase();
  const exactId = /^#(\d+)$/.exec(needle);
  let rows = (B.data || []).filter((b) =>
    (B.topic === "all" || b.topic === B.topic) &&
    (B.subtopic === "all" || b.subtopic === B.subtopic) &&
    (exactId ? b.id === Number(exactId[1]) : !needle || `${b.id} #${b.id} ${b.topic} ${b.subtopic} ${b.question} ${b.options.join(" ")} ${b.working}`.toLowerCase().includes(needle)));
  if (B.sort === "id-desc") rows.sort((a, b) => b.id - a.id);
  else if (B.sort === "topic") rows.sort((a, b) => a.topic.localeCompare(b.topic) || a.id - b.id);
  else rows.sort((a, b) => a.id - b.id);
  return rows;
};
const hl = (text, needle) => {
  const safe = esc(text);
  const n = needle.trim();
  if (n.length < 2) return safe;
  const re = new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return safe.replace(re, (m) => `<mark>${m}</mark>`);
};
const bankDetailHtml = () => {
  const b = (B.data || []).find((x) => x.id === B.selected);
  if (!b) return "";
  const q = fromBank(b);
  const actions = B.revealed
    ? `<div class="actions"><a class="btn primary" href="#practice" id="bank-practice">Practice this question</a><button type="button" class="btn quiet" id="bank-copy">Copy link</button></div>`
    : `<div class="actions"><button type="button" class="btn primary" id="bank-reveal">Show answer</button><a class="btn quiet" href="#practice" id="bank-practice">Practice this question</a><button type="button" class="btn quiet" id="bank-copy">Copy link</button></div>`;
  return `<button type="button" class="btn quiet bank-back" id="bank-back">← All results</button>${questionCard(q, B.chosen, B.revealed, actions)}`;
};
function renderBankDetail(scroll = false) {
  const el = $("#bank-detail");
  if (!el) return;
  el.innerHTML = bankDetailHtml();
  if (scroll && B.selected != null) el.scrollIntoView({ block: "start", behavior: "instant" });
}
function pagerHtml(pages) {
  if (pages <= 1) return "";
  const nums = [...new Set([1, pages, B.page - 1, B.page, B.page + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  let last = 0, out = `<button type="button" class="btn" data-page="${B.page - 1}" ${B.page === 1 ? "disabled" : ""}>Previous</button>`;
  for (const n of nums) {
    if (n - last > 1) out += `<span class="dots">…</span>`;
    out += n === B.page ? `<button type="button" class="btn primary" data-page="${n}" aria-current="page">${n}</button>` : `<button type="button" class="btn" data-page="${n}">${n}</button>`;
    last = n;
  }
  out += `<button type="button" class="btn" data-page="${B.page + 1}" ${B.page === pages ? "disabled" : ""}>Next</button>`;
  return out;
}
function renderBankResults() {
  const list = $("#bank-list"), pager = $("#bank-pager"), count = $("#bank-count");
  if (!list) return;
  const rows = bankMatches();
  const pages = Math.max(1, Math.ceil(rows.length / B.per));
  B.page = Math.min(Math.max(1, B.page), pages);
  const slice = rows.slice((B.page - 1) * B.per, B.page * B.per);
  const filtered = B.q.trim() || B.topic !== "all" || B.subtopic !== "all";
  if (count) count.textContent = `${rows.length} of ${B.data ? B.data.length : 0} questions${filtered ? " match" : ""}${pages > 1 ? ` · page ${B.page} of ${pages}` : ""}`;
  list.innerHTML = slice.length ? slice.map((b) => {
    const s = stats.topics[b.topic];
    const acc = s && s.seen >= 3 ? ` · you score ${pct(s.correct, s.seen)}% on this topic` : "";
    const ans = B.showAns ? `<span class="bank-ans">Answer ${LETTERS["abcde".indexOf(b.answer)]}</span>` : "";
    return `<button type="button" class="bank-row ${b.id === B.selected ? "sel" : ""}" data-bank-id="${b.id}">
      <span class="bank-meta"><span class="bank-id">#${b.id}</span><span>${esc(b.topic)}</span>${ans}</span>
      <span class="bank-q">${hl(b.question, B.q)}</span>
      <span class="bank-sub">${esc(b.subtopic)}${esc(acc)}</span>
    </button>`;
  }).join("") : `<div class="empty-state"><p class="lede" style="margin:0">No questions match that search.</p><div class="actions"><button type="button" class="btn" id="bank-clear">Clear search and filters</button></div></div>`;
  if (pager) pager.innerHTML = pagerHtml(pages);
}
function subtopicOptions() {
  const subs = [...new Set((B.data || []).filter((b) => B.topic === "all" || b.topic === B.topic).map((b) => b.subtopic))].sort();
  if (B.subtopic !== "all" && !subs.includes(B.subtopic)) B.subtopic = "all";
  return `<option value="all">All subtopics</option>` + subs.map((s) => `<option value="${esc(s)}" ${s === B.subtopic ? "selected" : ""}>${esc(s)}</option>`).join("");
}
async function renderBank() {
  setFiltersVisible(false);
  if (!B.data && !B.error) {
    view.innerHTML = `<div class="bank"><h1>Question bank</h1>${loadingCard("Loading the 500 bank questions…")}</div>`;
    try { B.data = await loadBank(); } catch { B.error = true; }
  }
  if (B.error || !B.data) {
    view.innerHTML = `<div class="bank"><h1>Question bank</h1><div class="bank-error"><p class="lede" style="margin:0 0 var(--s4)">The bank could not be loaded. Check your connection and try again — generated questions in Practice are unaffected.</p><button type="button" class="btn primary" id="bank-retry">Try again</button></div></div>`;
    return;
  }
  const deepLink = B.pendingId != null && B.data.some((b) => b.id === B.pendingId);
  if (deepLink) { B.selected = B.pendingId; B.chosen = null; B.revealed = false; }
  B.pendingId = null;
  const counts = topics.map((t) => [t, B.data.filter((b) => b.topic === t).length]).filter(([, n]) => n);
  view.innerHTML = `<div class="bank">
    <h1>Question bank</h1>
    <p class="lede">Browse all ${B.data.length} fixed-bank questions. Search by word or bank number (try <span class="tnum">#42</span>), narrow by topic, then open one to try it or reveal the worked answer. Opened questions can go straight into Practice.</p>
    <div class="bank-controls">
      <input id="bank-search" class="topic-search bank-search" type="search" value="${esc(B.q)}" placeholder="Search questions, topics, subtopics…" aria-label="Search questions" autocomplete="off">
      <div class="rowline">
        <label class="field"><span>Topic</span><select id="bank-topic" aria-label="Topic"><option value="all">All topics (${B.data.length})</option>${counts.map(([t, n]) => `<option value="${esc(t)}" ${t === B.topic ? "selected" : ""}>${esc(t)} (${n})</option>`).join("")}</select></label>
        <label class="field"><span>Subtopic</span><select id="bank-subtopic" aria-label="Subtopic">${subtopicOptions()}</select></label>
        <label class="field"><span>Sort</span><select id="bank-sort" aria-label="Sort"><option value="id" ${B.sort === "id" ? "selected" : ""}>Bank # ↑</option><option value="id-desc" ${B.sort === "id-desc" ? "selected" : ""}>Bank # ↓</option><option value="topic" ${B.sort === "topic" ? "selected" : ""}>Topic A–Z</option></select></label>
        <label class="check"><input type="checkbox" id="bank-showans" ${B.showAns ? "checked" : ""}> Show answers in list</label>
        <button type="button" class="link" id="bank-clear2">Reset</button>
      </div>
    </div>
    <p class="bank-count tnum" id="bank-count" aria-live="polite"></p>
    <div class="bank-list" id="bank-list"></div>
    <nav class="pager" id="bank-pager" aria-label="Bank pages"></nav>
    <div id="bank-detail"></div>
  </div>`;
  renderBankResults();
  renderBankDetail(deepLink);
}
function resetBankFilters() { Object.assign(B, { q: "", topic: "all", subtopic: "all", page: 1 }); B.selected = null; B.chosen = null; B.revealed = false; renderBank(); $("#bank-search")?.focus({ preventScroll: true }); }
view.addEventListener("input", (e) => {
  if (route !== "bank" || e.target.id !== "bank-search") return;
  B.q = e.target.value; B.page = 1; renderBankResults();
});
view.addEventListener("change", (e) => {
  if (route !== "bank") return;
  if (e.target.id === "bank-topic") { B.topic = e.target.value; B.subtopic = "all"; B.page = 1; const s = $("#bank-subtopic"); if (s) s.innerHTML = subtopicOptions(); renderBankResults(); }
  else if (e.target.id === "bank-subtopic") { B.subtopic = e.target.value; B.page = 1; renderBankResults(); }
  else if (e.target.id === "bank-sort") { B.sort = e.target.value; B.page = 1; renderBankResults(); }
  else if (e.target.id === "bank-showans") { B.showAns = e.target.checked; renderBankResults(); }
});
view.addEventListener("click", async (e) => {
  if (route !== "bank") return;
  const t = e.target;
  if (t.closest("#bank-retry")) { B.error = false; bank = null; return renderBank(); }
  if (t.closest("#bank-clear") || t.closest("#bank-clear2")) return resetBankFilters();
  const pg = t.closest("[data-page]");
  if (pg && !pg.disabled) { B.page = Number(pg.dataset.page); renderBankResults(); $("#bank-count")?.scrollIntoView({ block: "start" }); return; }
  if (t.closest("#bank-back")) { B.selected = null; B.chosen = null; B.revealed = false; history.replaceState(null, "", baseUrl() + "#bank"); renderBankResults(); renderBankDetail(); return; }
  const row = t.closest("[data-bank-id]");
  if (row) {
    B.selected = Number(row.dataset.bankId); B.chosen = null; B.revealed = false;
    history.replaceState(null, "", `${baseUrl()}#bank/${B.selected}`);
    renderBankResults(); renderBankDetail(true);
    return;
  }
  const b = (B.data || []).find((x) => x.id === B.selected);
  if (!b) return;
  const opt = t.closest(".opt");
  if (opt && !B.revealed) { const i = Number(opt.dataset.i); B.chosen = B.chosen === i ? null : i; return renderBankDetail(); }
  if (t.closest("#bank-reveal")) { B.revealed = true; return renderBankDetail(); }
  if (t.closest("#bank-copy")) return copy(`${baseUrl()}?q=bank.${b.id}`, "Link copied");
  if (t.closest("#bank-practice")) { await nextPractice(fromBank(b)); location.hash = "#practice"; return show("practice"); }
});

/* ---------- guide ---------- */
const GUIDE_TOPICS = {
  "Number system and number theory": "divisibility, primes, remainders, HCF and LCM, digit problems",
  "Clocks and calendar": "angles between hands, gaining and losing time, day-of-week arithmetic",
  "Percentages, profit and interest": "percentage change, successive discounts, profit and loss, simple and compound interest",
  "Ratio, proportion and mixtures": "proportions, partnership shares, alligation and mixing",
  "Averages and ages": "mean, weighted averages, present and past ages",
  "Time and work": "work rates, pipes and cisterns, combined effort",
  "Speed, distance and motion": "relative speed, trains, boats and streams, average speed",
  "Indices, surds and identities": "laws of exponents, simplifying radicals, rationalising denominators",
  "Algebraic manipulation and polynomials": "polynomials, remainder and factor theorems, identities",
  "Equations and word problems": "linear and simultaneous equations, word problems",
  "Quadratics": "roots, sums and products of roots, the discriminant",
  "Inequalities and absolute value": "linear and quadratic inequalities, modulus",
  "Functions and graphs": "domain and range, composition, inverse functions, graphs",
  "Exponents and logarithms": "log laws, changing base, solving log equations",
  "Sequences and series": "arithmetic and geometric progressions, sums and terms",
  "Binomial expansion": "general term, coefficients, middle term",
  "Sets and logic": "union, intersection, Venn diagrams, inclusion-exclusion",
  "Counting and probability": "permutations, combinations, basic probability",
  "Statistics": "mean, median, mode, variance and standard deviation",
  "Triangles and polygons": "angles, area, similarity, Pythagoras",
  "Circles and angles": "chords, tangents, arcs and inscribed angles",
  "Mensuration": "surface area and volume of solids",
  "Coordinate geometry and vectors": "distance, slope, lines, vector operations",
  "Trigonometry": "ratios, identities, heights and distances",
  "Applied differentiation": "derivatives, maxima and minima, rates of change",
};
function renderGuide() {
  const topicRows = Object.entries(GUIDE_TOPICS).filter(([t]) => topics.includes(t));
  const listed = new Set(topicRows.map(([t]) => t));
  const rest = topics.filter((t) => !listed.has(t));
  view.innerHTML = `<div class="guide">
    <h1>Guide</h1>
    <p class="lede">NSU Math Prep is a free practice tool for the mathematics portion of the North South University undergraduate admission test. Every question is multiple-choice with five options (A to E), and every answer includes a short worked solution.</p>

    <div class="section"><h2>How to use it</h2>
      <ul class="guide-list">
        <li><strong>Practice</strong> is for learning. Pick a topic or two, answer a question, and read the working straight away. Press 1 to 5 (or A to E) to answer, then Enter to move on. The timer shows how long you are taking, but nothing rushes you.</li>
        <li><strong>Test</strong> is for exam simulation. Choose 10, 25 or 50 questions at 60, 90 or 120 seconds each. Answers stay hidden until you submit, the test submits itself when time runs out, and you get a score, a per-topic breakdown, and a full review with solutions.</li>
        <li><strong>Bank</strong> browses all 500 fixed-bank questions. Search by wording or bank number, narrow by topic or subtopic, open a question to try it and reveal the worked answer, or send it straight into Practice.</li>
        <li><strong>Progress</strong> tracks your accuracy and average time per topic. Turn on "Focus on weak topics" in Practice to see more questions from the topics you miss most.</li>
      </ul>
    </div>

    <div class="section"><h2>Where the questions come from</h2>
      <p class="guide-p">There are two sources, chosen with <em>Questions from</em> at the top of the page:</p>
      <ul class="guide-list">
        <li><strong>Generator</strong> builds a fresh question from one of 99 patterns each time. The numbers are randomised so you never run out, and the wrong options are answers produced by common mistakes, so careless errors are visible in the choices.</li>
        <li><strong>Fixed bank</strong> holds 500 hand-checked questions. It is smaller and repeats on longer sessions, but the wording is fixed and closer to a real paper.</li>
        <li><strong>Both</strong> draws evenly from the two.</li>
      </ul>
    </div>

    <div class="section"><h2>Share links and scoring</h2>
      <ul class="guide-list">
        <li>Every generated question and every test is tied to a seed, so <em>Copy link to this question</em> and <em>Copy link to this test</em> give someone else exactly the same questions. Share links carry the topics and source that were selected when the test was made.</li>
        <li>The real exam scores only correct answers, so an unanswered question and a wrong answer cost the same. In a timed test, guess if you have narrowed the options down and move on rather than leaving blanks.</li>
        <li>Nothing is uploaded. Settings and progress live in this browser's storage; clearing site data or using another browser starts fresh.</li>
      </ul>
    </div>

    <div class="section"><h2>Topics covered</h2>
      <p class="guide-p">99 patterns across ${topics.length} topics. The filter in Practice lets you pick any subset.</p>
      <table><thead><tr><th>Topic</th><th class="hide-sm">What it covers</th></tr></thead><tbody>
        ${topicRows.concat(rest.map((t) => [t, ""])).map(([t, d]) => `<tr><td>${esc(t)}</td><td class="hide-sm">${esc(d)}</td></tr>`).join("")}
      </tbody></table>
    </div>
  </div>`;
}

/* ---------- keyboard ---------- */
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const k = e.key.toLowerCase();
  const idx = "12345".indexOf(k) >= 0 ? "12345".indexOf(k) : "abcde".indexOf(k);
  if (route === "practice") {
    if (idx >= 0 && k.length === 1) { answerPractice(idx); e.preventDefault(); }
    else if ((k === "enter" || k === "n") && P.chosen != null) { if (document.activeElement?.id !== "next") nextPractice(); }
  } else if (route === "test" && T.phase !== "setup") {
    if (T.phase === "run" && idx >= 0 && k.length === 1) { T.ans[T.cur] = idx; renderTest(); }
    else if (k === "arrowright") goTest(T.cur + 1);
    else if (k === "arrowleft") goTest(T.cur - 1);
  } else if (route === "bank" && B.selected != null && !B.revealed) {
    if (idx >= 0 && k.length === 1) { B.chosen = B.chosen === idx ? null : idx; renderBankDetail(); e.preventDefault(); }
    else if (k === "enter") { B.revealed = true; renderBankDetail(); e.preventDefault(); }
  }
});

/* ---------- routing ---------- */
let route = "practice";
function setFiltersVisible(v) { $("#filters").hidden = !v; }
function show(r) {
  const bankMatch = /^bank(?:\/(\d+))?$/.exec(r || "");
  route = bankMatch ? "bank" : ["practice", "test", "progress", "guide"].includes(r) ? r : "practice";
  if (bankMatch && bankMatch[1]) B.pendingId = Number(bankMatch[1]);
  document.querySelectorAll(".tabs a").forEach((a) => { if (a.dataset.view === route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  clearInterval(P.timer);
  if (route === "practice") { setFiltersVisible(true); P.q ? renderPractice() : nextPractice(); }
  else if (route === "test") { renderTest(); if (T.phase === "run") tick(); }
  else if (route === "bank") { renderBank(); }
  else if (route === "guide") { setFiltersVisible(false); renderGuide(); }
  else { setFiltersVisible(false); renderProgress(); }
}
addEventListener("hashchange", () => show(location.hash.slice(1)));

$("#theme").addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  store.set("theme", root.dataset.theme);
});

async function boot() {
  renderFilters();
  const p = new URLSearchParams(location.search);
  if (p.has("test")) {
    const n = Number(p.get("n")), per = Number(p.get("per")), seed = Number(p.get("test"));
    if (seed > 0 && n > 0 && n <= 100 && per > 0) {
      Object.assign(T, { shared: true, seed, n, per, source: ["gen", "bank", "mixed"].includes(p.get("src")) ? p.get("src") : "gen", topicsIn: p.get("t") ? decTopics(p.get("t")) : topics.slice() });
      return show("test");
    }
  }
  if (p.has("q")) {
    const q = await fromKey(p.get("q")).catch(() => null);
    if (q) { await nextPractice(q); return show("practice"); }
  }
  show(location.hash.slice(1));
}
boot();
