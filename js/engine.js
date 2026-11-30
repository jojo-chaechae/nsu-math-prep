// Core helpers shared by every generator: seeded randomness, exact fractions,
// formatting, and turning an answer plus distractors into a 5-option MCQ.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    chance: (p) => next() < p,
  };
  r.nonzero = (lo, hi) => { let v; do v = r.int(lo, hi); while (v === 0); return v; };
  return r;
}

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const fact = (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
export const comb = (n, k) => { if (k < 0 || k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
export const modpow = (b, e, m) => { let r = 1n, x = BigInt(b) % BigInt(m), E = BigInt(e), M = BigInt(m); while (E > 0n) { if (E & 1n) r = (r * x) % M; x = (x * x) % M; E >>= 1n; } return Number(r); };

export class Frac {
  constructor(n, d = 1) {
    if (d === 0) throw new Error("zero denominator");
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1;
    this.n = n / g; this.d = d / g;
  }
  add(o) { o = F(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = F(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = F(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = F(o); return new Frac(this.n * o.d, this.d * o.n); }
  pow(k) { return k >= 0 ? new Frac(this.n ** k, this.d ** k) : new Frac(this.d ** -k, this.n ** -k); }
  eq(o) { o = F(o); return this.n === o.n && this.d === o.d; }
  get isInt() { return this.d === 1; }
  get v() { return this.n / this.d; }
  toString() { return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`; }
  // 11 1/9 style, for answers like percentages
  mixed() {
    if (this.d === 1 || Math.abs(this.n) < this.d) return this.toString();
    const w = Math.trunc(this.n / this.d), rem = Math.abs(this.n % this.d);
    return `${w} ${rem}/${this.d}`;
  }
}
export const F = (n, d = 1) => (n instanceof Frac ? n : new Frac(n, d));

export const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const signed = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);

// Polynomial from coefficients, highest power first: [1, -7, 11] -> "x^2 - 7x + 11"
export function poly(coefs, v = "x") {
  const deg = coefs.length - 1;
  let out = "";
  coefs.forEach((c, i) => {
    const p = deg - i;
    if (c === 0) return;
    const abs = Math.abs(c);
    const coef = abs === 1 && p > 0 ? "" : String(abs);
    const term = p === 0 ? coef : p === 1 ? `${coef}${v}` : `${coef}${v}^${p}`;
    if (!out) out = (c < 0 ? "-" : "") + term;
    else out += c < 0 ? ` - ${term}` : ` + ${term}`;
  });
  return out || "0";
}

// k√n with n square-free; returns e.g. "6√2", "4", "√5"
export function surd(k, n) {
  let out = 1, rest = n;
  for (let f = 2; f * f <= rest; f++) while (rest % (f * f) === 0) { out *= f; rest /= f * f; }
  k *= out;
  if (rest === 1) return String(k);
  return `${k === 1 ? "" : k === -1 ? "-" : k}√${rest}`;
}

export function clock(h, m) {
  // h in 1..12 (may roll over), m possibly a Frac of minutes
  const mins = F(m);
  const whole = Math.floor(mins.v);
  const frac = mins.sub(whole);
  const hh = ((h - 1 + Math.floor(whole / 60)) % 12) + 1;
  const mm = whole % 60;
  return `${hh}:${String(mm).padStart(2, "0")}${frac.n ? ` ${frac.n}/${frac.d}` : ""}`;
}

// Build the final 5-option question. `d` are candidate distractors (strings or
// numbers); duplicates, bad values and anything equal to the answer are dropped.
// If fewer than 4 survive and the answer is an integer, nearby integers fill in.
export function mcq(r, { q, a, d = [], w = "" }) {
  const ans = String(a);
  const seen = new Set([ans]);
  const opts = [];
  const bad = (s) => !s || /NaN|undefined|Infinity|null/.test(s);
  for (const x of d) {
    const s = String(x);
    if (!seen.has(s) && !bad(s)) { seen.add(s); opts.push(s); }
    if (opts.length === 4) break;
  }
  if (opts.length < 4 && /^-?\d+$/.test(ans)) {
    const v = Number(ans), span = Math.max(4, Math.ceil(Math.abs(v) * 0.25));
    for (let t = 0; opts.length < 4 && t < 400; t++) {
      const s = String(v + r.int(-span, span));
      if (!seen.has(s)) { seen.add(s); opts.push(s); }
    }
  }
  // Generic fallback: nudge one number inside the answer string ("Tk 2,100", "3/2π", "x^2 - 6x + 1 = 0").
  const nums = [...ans.matchAll(/\d[\d,]*/g)].filter((m) => !(m.index > 0 && ans[m.index - 1] === "^"));
  for (let t = 0; opts.length < 4 && nums.length && t < 400; t++) {
    const m = r.pick(nums), raw = m[0].replace(/,/g, ""), v = Number(raw);
    const z = raw.length > 1 && /0+$/.test(raw) ? Math.min(10 ** (raw.match(/0+$/)[0].length), 100) : 1;
    const span = Math.max(2, Math.ceil(v / z / 5)), nv = v + z * r.nonzero(-span, span);
    if (nv < 0 || (v > 0 && nv === 0)) continue;
    let out = String(nv);
    if (m[0].includes(",")) out = commas(nv);
    else if (raw.startsWith("0")) out = out.padStart(raw.length, "0");
    if (raw.length === 2 && raw.startsWith("0") && nv > 59) continue;
    const s = ans.slice(0, m.index) + out + ans.slice(m.index + m[0].length);
    if (!seen.has(s)) { seen.add(s); opts.push(s); }
  }
  if (opts.length < 4) throw new Error(`not enough distractors: ${q} -> ${ans} | ${opts.join(" ; ")}`);
  const all = r.shuffle([ans, ...opts]);
  return { q, options: all, answer: all.indexOf(ans), w };
}
