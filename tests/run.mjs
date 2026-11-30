import { generators } from "../js/gen/index.js";
import { makeRng, mcq } from "../js/engine.js";

const N = Number(process.argv[2] || 400);
const ids = new Set();
let fails = 0;
const seen = {};
const fail = (g, seed, msg) => { fails++; const k = g.id + msg.slice(0, 18); seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 2) console.log(`FAIL ${g.id} seed=${seed}: ${msg}`); };

for (const g of generators) {
  if (ids.has(g.id)) fail(g, "-", "duplicate id");
  ids.add(g.id);
  const qs = new Set();
  for (let seed = 1; seed <= N; seed++) {
    let item, again;
    try {
      const raw = g.gen(makeRng(seed));
      item = mcq(makeRng(seed * 7919), raw);
      again = mcq(makeRng(seed * 7919), g.gen(makeRng(seed)));
      if (raw.check && !raw.check()) fail(g, seed, `check failed: ${raw.q} -> ${raw.a}`);
    } catch (e) { fail(g, seed, e.message); continue; }
    const { q, options, answer } = item;
    if (options.length !== 5) fail(g, seed, "options != 5");
    if (new Set(options).size !== 5) fail(g, seed, `duplicate options ${options}`);
    if (answer < 0 || answer > 4) fail(g, seed, "bad answer index");
    const blob = q + options.join("|") + item.w;
    if (/NaN|undefined|Infinity|null|\[object/.test(blob)) fail(g, seed, `bad text: ${q} | ${options}`);
    if (options.some((o) => /\.\d{4,}/.test(o))) fail(g, seed, `long decimal: ${q} | ${options}`);
    if (JSON.stringify(item) !== JSON.stringify(again)) fail(g, seed, "not deterministic");
    qs.add(q);
  }
  if (process.env.VARIETY && qs.size < Math.min(N, 20)) console.log(`low variety ${g.id}: ${qs.size} unique questions`);
}
console.log(`${generators.length} generators x ${N} seeds, ${fails} failures`);
process.exit(fails ? 1 : 0);
