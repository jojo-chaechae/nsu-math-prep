import { F, gcd, comb, poly, surd, signed } from "../engine.js";

const IS = "Indices, surds and identities";
const AM = "Algebraic manipulation and polynomials";
const EQ = "Equations and word problems";
const QD = "Quadratics";
const IN = "Inequalities and absolute value";
const FG = "Functions and graphs";
const LG = "Exponents and logarithms";
const SQ = "Sequences and series";
const BN = "Binomial expansion";

const evalPoly = (c, x) => c.reduce((s, k) => s * x + k, 0);
const mulPoly = (p, q) => { const o = Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { o[i + j] += a * b; })); return o; };

const ord = (n) => n + ([, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");

export default [
  {
    id: "surd-reciprocal-power", topic: IS, name: "x = a + √b, find x^n + 1/x^n",
    gen(r) {
      // a^2 - b = 1 makes 1/x = a - √b, so x + 1/x = 2a
      const a = r.int(2, 7), b = a * a - 1, n = r.pick([2, 3, 4]);
      const s = 2 * a, S = { 1: s, 2: s * s - 2, 3: s ** 3 - 3 * s, 4: (s * s - 2) ** 2 - 2 };
      const xs = `${a} + ${surd(1, b)}`;
      return {
        q: `If x = ${xs}, then x^${n} + 1/x^${n} = ?`, a: S[n],
        d: [s ** n, S[n] + 2, S[n] - 2, 2 * a ** n, S[n - 1] * s],
        w: `1/x = ${a} - ${surd(1, b)}, so x + 1/x = ${s}; build up with (x + 1/x)^2 - 2 and (x + 1/x)^3 - 3(x + 1/x)`,
        check: () => Math.abs((a + Math.sqrt(b)) ** n + (a + Math.sqrt(b)) ** -n - S[n]) < 1e-6 * S[n],
      };
    },
  },
  {
    id: "surd-sqrt-pair", topic: IS, name: "x = √p + √q with p - q = 1",
    gen(r) {
      const q = r.int(2, 10), p = q + 1, n = r.pick([2, 4]);
      const val = n === 2 ? 4 * p - 2 : (4 * p - 2) ** 2 - 2;
      return {
        q: `If x = √${p} + √${q}, then x^${n} + 1/x^${n} = ?`, a: val,
        d: [n === 2 ? 4 * p : val + 2, n === 2 ? 2 * (p + q) : (4 * p) ** 2, val - 2, val + 4, 2 * p + 2 * q + 2],
        w: `1/x = √${p} - √${q}, so x + 1/x = 2√${p} and x^2 + 1/x^2 = 4 x ${p} - 2${n === 4 ? "; square again and subtract 2" : ""}`,
        check: () => { const x = Math.sqrt(p) + Math.sqrt(q); return Math.abs(x ** n + x ** -n - val) < 1e-6 * val; },
      };
    },
  },
  {
    id: "surd-denest", topic: IS, name: "Square root of a + 2√b",
    gen(r) {
      let x, y; do { x = r.int(2, 12); y = r.int(1, 11); } while (x <= y || Math.sqrt(x * y) % 1 === 0);
      const rt = (k) => (Math.sqrt(k) % 1 === 0 ? String(Math.sqrt(k)) : `√${k}`);
      return {
        q: `√(${x + y} + 2√${x * y}) = ?`, a: `${rt(x)} + ${rt(y)}`,
        d: [`${rt(x)} - ${rt(y)}`, `${rt(x + y)} + ${rt(x * y)}`, `${rt(x * y)} + 1`, `${rt(x + 1)} + ${rt(y + 1)}`, `${rt(2 * x)} + ${rt(y)}`],
        w: `Find two numbers with sum ${x + y} and product ${x * y}: ${x} and ${y}`,
        check: () => Math.abs(Math.sqrt(x + y + 2 * Math.sqrt(x * y)) - Math.sqrt(x) - Math.sqrt(y)) < 1e-9,
      };
    },
  },
  {
    id: "idx-fractional", topic: IS, name: "Fractional and negative indices",
    gen(r) {
      const pick = () => { const c = r.pick([2, 3, 4, 5]); const k = r.pick([2, 3]); let m; do m = r.nonzero(-3, 3); while (gcd(m, k) !== 1); return { base: c ** k, num: m, den: k, val: F(c).pow(m) }; };
      const A = pick(), B = pick();
      const val = A.val.mul(B.val);
      const e = (t) => `${t.base}^(${t.num}/${t.den})`;
      return {
        q: `${e(A)} x ${e(B)} = ?`, a: val,
        d: [A.val.div(B.val), A.val.add(B.val), val.mul(2), F(1).div(val), A.val.mul(B.val.pow(-1).pow(-1)).add(1)],
        w: `${e(A)} = ${A.val} and ${e(B)} = ${B.val}`,
      };
    },
  },
  {
    id: "id-symmetric", topic: IS, name: "Symmetric expressions from x + y and xy",
    gen(r) {
      let x, y; do { x = r.int(-6, 9); y = r.int(-6, 9); } while (x === y || x + y === 0 || x * y === 0);
      const s = x + y, p = x * y, kind = r.int(0, 2);
      const [label, val, wrong] = [
        ["x^2 + y^2", s * s - 2 * p, [s * s + 2 * p, s * s - p, s * s]],
        ["x^3 + y^3", s ** 3 - 3 * p * s, [s ** 3 - 3 * p, s ** 3, s ** 3 + 3 * p * s]],
        ["(x - y)^2", s * s - 4 * p, [s * s - 2 * p, s * s + 4 * p, s * s]],
      ][kind];
      return {
        q: `If x + y = ${s} and xy = ${p}, then ${label} = ?`, a: val, d: [...wrong, val + 2, val - 2],
        w: kind === 0 ? "(x + y)^2 - 2xy" : kind === 1 ? "(x + y)^3 - 3xy(x + y)" : "(x + y)^2 - 4xy",
        check: () => val === [x * x + y * y, x ** 3 + y ** 3, (x - y) ** 2][kind],
      };
    },
  },
  {
    id: "poly-remainder", topic: AM, name: "Remainder theorem",
    gen(r) {
      const c = [r.nonzero(-3, 3), r.int(-6, 6), r.int(-9, 9), r.int(-9, 9)], k = r.nonzero(-4, 4);
      const a = evalPoly(c, k);
      return {
        q: `What is the remainder when ${poly(c)} is divided by x ${k > 0 ? "-" : "+"} ${Math.abs(k)}?`, a,
        d: [evalPoly(c, -k), c[3], a + k, a - k, evalPoly(c, k + 1)],
        w: `Remainder = p(${k})`,
      };
    },
  },
  {
    id: "poly-factor-k", topic: AM, name: "Factor theorem: find k",
    gen(r) {
      const c = r.nonzero(-4, 4), u = r.int(-5, 5), v = r.nonzero(-6, 6);
      const p = mulPoly([1, c], [1, u, v]); // x^3 + kx^2 + ...
      const k = p[1];
      const rest = poly([p[2], p[3]]);
      const shown = `x^3 + kx^2${rest === "0" ? "" : rest.startsWith("-") ? ` - ${rest.slice(1)}` : ` + ${rest}`}`;
      return {
        q: `x ${c > 0 ? "+" : "-"} ${Math.abs(c)} is a factor of ${shown}. What is k?`, a: k,
        d: [-k, k + 1, k - 1, k + c, u],
        w: `Substitute x = ${-c} and set the result to 0`,
        check: () => evalPoly(p, -c) === 0,
      };
    },
  },
  {
    id: "poly-coefficient", topic: AM, name: "Coefficient in a product",
    gen(r) {
      const f = [[r.int(1, 3), r.nonzero(-5, 5)], [1, r.nonzero(-5, 5)], [1, r.nonzero(-5, 5)]];
      const p = f.reduce((acc, q) => mulPoly(acc, q));
      const which = r.pick([1, 2]);
      const lab = which === 1 ? "x^2" : "x";
      const a = p[which];
      return {
        q: `What is the coefficient of ${lab} in ${f.map(([m, b]) => `(${poly([m, b])})`).join("")}?`, a,
        d: [-a, p[which === 1 ? 2 : 1], a + 1, a - 1, p[3]],
        w: `Expand: ${poly(p)}`,
      };
    },
  },
  {
    id: "eq-three-sums", topic: EQ, name: "Pairwise sums of three unknowns",
    gen(r) {
      const x = r.int(1, 15), y = r.int(1, 15), z = r.int(1, 15);
      const who = r.pick(["x", "y", "z"]);
      const a = { x, y, z }[who];
      return {
        q: `If x + y = ${x + y}, y + z = ${y + z} and z + x = ${z + x}, what is ${who}?`, a,
        d: [x + y + z, a + 1, a - 1, (x + y + z) - a, Math.abs(x - y) + 1],
        w: `Adding all three: x + y + z = ${x + y + z}; subtract the sum without ${who}`,
      };
    },
  },
  {
    id: "eq-digits", topic: EQ, name: "Two-digit number puzzle",
    gen(r) {
      let t, u; do { t = r.int(1, 8); u = r.int(1, 9); } while (u <= t);
      const n = 10 * t + u, diff = 9 * (u - t);
      return {
        q: `The digits of a two-digit number add up to ${t + u}. Reversing the digits increases the number by ${diff}. What is the number?`, a: n,
        d: [10 * u + t, n + 9, n - 9, 10 * (t + 1) + (u - 1), (t + u) * 4],
        w: `Reversing adds 9(units - tens), so units - tens = ${u - t}`,
      };
    },
  },
  {
    id: "eq-marks", topic: EQ, name: "Marks with negative marking",
    gen(r) {
      const n = r.pick([40, 50, 60, 100]), plus = r.pick([1, 2, 4]), minus = r.pick([F(1, 4), F(1, 2), F(1)]);
      const c = r.int(Math.floor(n * 0.4), n - 2), w = n - c;
      const score = F(c * plus).sub(minus.mul(w));
      return {
        q: `A test has ${n} questions: +${plus} for each correct answer and -${minus} for each wrong one. A student answers every question and scores ${score}. How many were correct?`,
        a: c, d: [c + 2, c - 2, score.isInt ? Math.round(score.v / plus) : c + 4, w, c + 5],
        w: `${plus}c - ${minus}(${n} - c) = ${score}`,
      };
    },
  },
  {
    id: "quad-equal-roots", topic: QD, name: "Equal roots: find k",
    gen(r) {
      const c = r.int(2, 9), kind = r.int(0, 1);
      return kind === 0 ? {
        q: `For what values of k does x^2 + kx + ${c * c} = 0 have equal roots?`, a: `k = ±${2 * c}`,
        d: [`k = ${2 * c} only`, `k = ±${c}`, `k = ±${c * c}`, `k = ±${4 * c}`, `k = ±${2 * c * c}`],
        w: `Discriminant k^2 - 4 x ${c * c} = 0`,
      } : {
        q: `For what value of k does x^2 - ${2 * c}x + k = 0 have equal roots?`, a: c * c,
        d: [2 * c, c, 4 * c * c, c * c + 1, -c * c],
        w: `Discriminant ${4 * c * c} - 4k = 0`,
      };
    },
  },
  {
    id: "quad-root-functions", topic: QD, name: "Expressions in α and β",
    gen(r) {
      const a = r.pick([1, 1, 1, 2, 3]), b = r.int(-9, 9), c = r.nonzero(-9, 9);
      const s = F(-b, a), p = F(c, a), kind = r.int(0, 3);
      const opts = [
        ["α^2 + β^2", s.mul(s).sub(p.mul(2)), [s.mul(s).add(p.mul(2)), s.mul(s), s.mul(s).sub(p)]],
        ["(α - β)^2", s.mul(s).sub(p.mul(4)), [s.mul(s).sub(p.mul(2)), s.mul(s).add(p.mul(4)), s.mul(s)]],
        ["1/α + 1/β", s.div(p), [p.div(s.n ? s : F(1)), s.mul(p), F(1).div(p)]],
        ["α^3 + β^3", s.pow(3).sub(p.mul(s).mul(3)), [s.pow(3), s.pow(3).sub(p.mul(3)), s.pow(3).add(p.mul(s).mul(3))]],
      ];
      if (kind === 2 && s.n === 0) return this.gen(r);
      const [lab, val, wrong] = opts[kind];
      return {
        q: `If α and β are the roots of ${poly([a, b, c])} = 0, then ${lab} = ?`, a: val,
        d: [...wrong, val.add(1), val.sub(1), val.mul(-1)],
        w: `α + β = ${s}, αβ = ${p}`,
      };
    },
  },
  {
    id: "quad-transform-roots", topic: QD, name: "Equation with transformed roots",
    gen(r) {
      let s, p; do { s = r.int(-7, 7); p = r.nonzero(-8, 8); } while (s === 0);
      const kind = r.int(0, 2), h = r.nonzero(-3, 3);
      const base = `${poly([1, -s, p])} = 0`;
      let lab, co, wrongs;
      if (kind === 0) { lab = `each ${h > 0 ? h + " more" : -h + " less"} than`; co = [1, -(s + 2 * h), p + h * s + h * h]; wrongs = [[1, -(s + h), p + h], [1, -(s - 2 * h), p - h * s + h * h], [1, -(s + 2 * h), p + h * h]]; }
      else if (kind === 1) { lab = "the reciprocals of"; co = [p, -s, 1]; wrongs = [[1, s, p], [p, s, 1], [1, -p, s]]; }
      else { lab = "the squares of"; co = [1, -(s * s - 2 * p), p * p]; wrongs = [[1, -(s * s), p * p], [1, -(s * s + 2 * p), p * p], [1, -(s * s - 2 * p), 2 * p]]; }
      if (kind === 1 && Math.abs(p) === 1) return this.gen(r);
      const fmt = (c) => `${poly(c)} = 0`;
      return {
        q: `Which equation has roots that are ${lab} the roots of ${base}?`, a: fmt(co),
        d: [...wrongs.map(fmt), fmt([co[0], co[1], -co[2] || 1]), fmt([co[0], -co[1] || 1, co[2]])],
        w: kind === 0 ? `Replace x with x ${h > 0 ? "-" : "+"} ${Math.abs(h)}` : kind === 1 ? "Reverse the order of the coefficients" : `New sum (α + β)^2 - 2αβ = ${s * s - 2 * p}, new product (αβ)^2 = ${p * p}`,
      };
    },
  },
  {
    id: "quad-no-real-count", topic: QD, name: "Integer k with no real roots",
    gen(r) {
      const c = r.int(2, 8);
      return {
        q: `How many integer values of k make x^2 + kx + ${c * c} = 0 have no real roots?`, a: 4 * c - 1,
        d: [4 * c + 1, 4 * c, 2 * c - 1, 2 * c + 1, 4 * c - 2],
        w: `k^2 < ${4 * c * c} means -${2 * c} < k < ${2 * c}`,
      };
    },
  },
  {
    id: "quad-root-multiple", topic: QD, name: "One root a multiple of the other",
    gen(r) {
      const m = r.pick([2, 3, 4]), root = r.nonzero(-5, 5);
      const s = root * (1 + m), c = m * root * root;
      return {
        q: `One root of x^2 ${signed(-s)}x + c = 0 is ${m} times the other. What is c?`.replace("+ -", "- "), a: c,
        d: [s, c * 2, m * root, -c, c + m],
        w: `Roots r and ${m}r with ${1 + m}r = ${s}, so r = ${root}`,
      };
    },
  },
  {
    id: "quad-common-root", topic: QD, name: "Common root of two quadratics",
    gen(r) {
      let r1, r2, s; do { r1 = r.int(1, 6); r2 = r.int(1, 6); s = r.int(4, 12); } while (r1 === r2 || s * r1 - r1 * r1 === s * r2 - r2 * r2);
      const k1 = s * r1 - r1 * r1, k2 = s * r2 - r2 * r2;
      return {
        q: `${poly([1, -(r1 + r2), r1 * r2])} = 0 and x^2 - ${s}x + k = 0 have a common root. What is the sum of the possible values of k?`,
        a: k1 + k2, d: [k1, k2, k1 * k2 % 100, k1 + k2 + s, Math.abs(k1 - k2)],
        w: `The common root is ${r1} or ${r2}: k = ${s}r - r^2 gives ${k1} or ${k2}`,
      };
    },
  },
  {
    id: "ineq-abs-count", topic: IN, name: "Integers satisfying |x - a| ≤ b",
    gen(r) {
      const a = r.int(-6, 9), b = r.int(2, 9), strict = r.chance(0.5);
      const cnt = strict ? 2 * b - 1 : 2 * b + 1;
      return {
        q: `How many integers x satisfy |x ${a >= 0 ? "-" : "+"} ${Math.abs(a)}| ${strict ? "<" : "≤"} ${b}?`, a: cnt,
        d: [strict ? 2 * b + 1 : 2 * b - 1, 2 * b, b, cnt + 2, b + Math.abs(a)],
        w: `${a - b} ${strict ? "<" : "≤"} x ${strict ? "<" : "≤"} ${a + b}`,
      };
    },
  },
  {
    id: "ineq-double", topic: IN, name: "Integers in a double inequality",
    gen(r) {
      const m = r.pick([2, 3, 5]), q = r.int(-5, 5), lo = r.int(-10, 5), hi = lo + r.int(6, 20);
      let cnt = 0; for (let x = -100; x <= 100; x++) if (lo < m * x + q && m * x + q <= hi) cnt++;
      return {
        q: `How many integers x satisfy ${lo} < ${m}x ${q >= 0 ? "+" : "-"} ${Math.abs(q)} ≤ ${hi}?`, a: cnt,
        d: [cnt + 1, cnt - 1 >= 0 ? cnt - 1 : cnt + 3, hi - lo, cnt + 2, Math.floor((hi - lo) / 2)],
        w: `${F(lo - q, m)} < x ≤ ${F(hi - q, m)}`,
      };
    },
  },
  {
    id: "fn-composite", topic: FG, name: "Composite functions",
    gen(r) {
      const p = r.nonzero(-4, 4), q = r.int(-5, 5), c = r.int(-4, 4), k = r.int(-3, 3);
      const f = (x) => p * x + q, g = (x) => x * x + c;
      const a = f(g(k)) - g(f(k));
      return {
        q: `If f(x) = ${poly([p, q])} and g(x) = ${poly([1, 0, c])}, then f(g(${k})) - g(f(${k})) = ?`, a,
        d: [-a, f(g(k)) + g(f(k)), f(g(k)), g(f(k)), a + p],
        w: `f(g(${k})) = f(${g(k)}) = ${f(g(k))}; g(f(${k})) = g(${f(k)}) = ${g(f(k))}`,
      };
    },
  },
  {
    id: "fn-inverse-value", topic: FG, name: "Solve f(x) = k for a rational function",
    gen(r) {
      let a, b, c, k; do { a = r.nonzero(-4, 5); b = r.int(-6, 6); c = r.nonzero(-4, 4); k = r.nonzero(-6, 7); } while (k === a || a * c + b === 0);
      const x = F(-k * c - b, a - k);
      if (x.eq(c)) return this.gen(r);
      return {
        q: `If f(x) = (${poly([a, b])})/(x ${c > 0 ? "-" : "+"} ${Math.abs(c)}), for what x is f(x) = ${k}?`, a: `x = ${x}`,
        d: [F(k * c - b, a - k), F(-k * c + b, a - k), a + k ? F(-k * c - b, a + k) : x.add(2), x.mul(-1), x.add(1), x.sub(2), x.add(3), x.sub(1)].map((v) => `x = ${v}`),
        w: `${poly([a, b])} = ${k}(x ${c > 0 ? "-" : "+"} ${Math.abs(c)})`,
        check: () => F(a).mul(x).add(b).div(x.sub(c)).eq(k),
      };
    },
  },
  {
    id: "fn-linear-from-points", topic: FG, name: "Linear function from two values",
    gen(r) {
      const m = r.nonzero(-5, 6), c = r.int(-9, 9), x1 = r.int(-3, 2), x2 = x1 + r.int(1, 4), x3 = r.int(5, 12);
      const f = (x) => m * x + c;
      return {
        q: `f(x) = ax + b, with f(${x1}) = ${f(x1)} and f(${x2}) = ${f(x2)}. What is f(${x3})?`, a: f(x3),
        d: [f(x3) + m, f(x3) - m, m * x3, f(x3) + c, f(x2) * x3 / x2 | 0],
        w: `a = ${m}, b = ${c}`,
      };
    },
  },
  {
    id: "log-base-power", topic: LG, name: "Logarithm with related bases",
    gen(r) {
      const c = r.pick([2, 3, 5]), i = r.int(2, 3), j = r.int(1, 7);
      if (j % i === 0) return this.gen(r);
      const val = F(j, i);
      return {
        q: `log base ${c ** i} of ${c ** j} = ?`, a: val,
        d: [F(i, j), F(j), F(j * i), F(j, i + 1), F(c ** j, c ** i)].filter((x) => !x.eq(val)),
        w: `${c ** i} = ${c}^${i} and ${c ** j} = ${c}^${j}, so the answer is ${j}/${i}`,
      };
    },
  },
  {
    id: "log-digits", topic: LG, name: "Number of digits of a power",
    gen(r) {
      const [b, lg, ex] = r.pick([[2, 0.301, Math.LOG10E * Math.log(2)], [3, 0.4771, Math.LOG10E * Math.log(3)]]), n = r.int(20, 200);
      if (Math.floor(n * lg) !== Math.floor(n * ex)) return this.gen(r);
      const a = Math.floor(n * lg) + 1;
      return {
        q: `Given log ${b} = ${lg}, how many digits does ${b}^${n} have?`, a,
        d: [a - 1, a + 1, n, Math.round(n * lg), a + 2],
        w: `log(${b}^${n}) = ${(n * lg).toFixed(3)}; digits = whole part + 1`,
        check: () => (BigInt(b) ** BigInt(n)).toString().length === a,
      };
    },
  },
  {
    id: "seq-ap-terms", topic: SQ, name: "Arithmetic progression from two terms",
    gen(r) {
      const a1 = r.int(-10, 15), d = r.nonzero(-6, 7), m = r.int(2, 5), n = m + r.int(2, 6), k = r.int(10, 30);
      const t = (i) => a1 + (i - 1) * d;
      const askSum = r.chance(0.5);
      const S = k * (2 * a1 + (k - 1) * d) / 2;
      return {
        q: `In an arithmetic progression the ${ord(m)} term is ${t(m)} and the ${ord(n)} term is ${t(n)}. What is ${askSum ? `the sum of the first ${k} terms` : `the ${ord(k)} term`}?`,
        a: askSum ? S : t(k), d: askSum ? [S + k * d, S - k * d, k * t(k), S + d, k * (a1 + t(k))] : [t(k) + d, t(k) - d, a1 + k * d, t(k + 1) + d, k * d],
        w: `d = (${t(n)} - ${t(m)})/${n - m} = ${d}, first term ${a1}`,
      };
    },
  },
  {
    id: "seq-gp-terms", topic: SQ, name: "Geometric progression from two terms",
    gen(r) {
      const a1 = r.nonzero(-4, 5), q = r.pick([2, 3, -2, -3]), m = r.int(2, 3), n = m + r.pick([2, 3]);
      const t = (i) => a1 * q ** (i - 1);
      const k = r.int(5, 7);
      const S = a1 * (q ** k - 1) / (q - 1), alt = a1 * (q ** k + 1) / (q + 1);
      return {
        q: `In a geometric progression, the ${ord(m)} term is ${t(m)} and the ${ord(n)} term is ${t(n)}. What is the sum of its first ${k} terms?`, a: S,
        d: [a1 * (q ** (k + 1) - 1) / (q - 1), Number.isInteger(alt) ? alt : S - a1, -S, t(k), S + t(k)],
        w: `r^${n - m} = ${t(n) / t(m)}, so r = ${q} and a = ${a1}`,
      };
    },
  },
  {
    id: "seq-multiples-sum", topic: SQ, name: "Sum of multiples in a range",
    gen(r) {
      const k = r.int(3, 13), digits = r.pick([2, 3]);
      const lo = 10 ** (digits - 1), hi = 10 ** digits - 1;
      const first = Math.ceil(lo / k) * k, last = Math.floor(hi / k) * k, n = (last - first) / k + 1;
      const S = n * (first + last) / 2;
      return {
        q: `What is the sum of all ${digits}-digit multiples of ${k}?`, a: commas(S),
        d: [S + first, S - last, (n + 1) * (first + last) / 2, n * (lo + hi) / 2, S + k].map((x) => commas(Math.round(x))),
        w: `${first} to ${last}: ${n} terms, average ${(first + last) / 2}`,
      };
    },
  },
  {
    id: "bin-coefficient", topic: BN, name: "Coefficient in (a + bx)^n",
    gen(r) {
      const n = r.int(4, 7), a = r.pick([1, 1, 2, 3]), b = r.pick([1, 2, 3, -1, -2]), k = r.int(2, n - 1);
      const c = comb(n, k) * a ** (n - k) * b ** k;
      return {
        q: `What is the coefficient of x^${k} in (${a} ${b > 0 ? "+" : "-"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x)^${n}?`.replace("(1 ", "(1 "), a: c,
        d: [comb(n, k), comb(n, k) * b ** k, -c, comb(n, k - 1) * a ** (n - k + 1) * b ** (k - 1), comb(n, k) * a ** k * b ** (n - k)],
        w: `C(${n}, ${k}) x ${a}^${n - k} x (${b})^${k}`,
      };
    },
  },
  {
    id: "bin-independent", topic: BN, name: "Term independent of x",
    gen(r) {
      const [i, j] = r.pick([[1, 1], [2, 1], [1, 2]]);
      let n; do n = r.int(3, 9); while ((i * n) % (i + j) !== 0);
      const k = (i * n) / (i + j); // power of the 1/x^j term
      const p = r.pick([1, 2]), q = r.pick([1, -1, 2]);
      const val = comb(n, k) * p ** (n - k) * q ** k;
      const term = (c, pw, inv) => `${c === 1 ? "" : c === -1 ? "-" : c}${inv ? `/x${pw === 1 ? "" : `^${pw}`}` : `x${pw === 1 ? "" : `^${pw}`}`}`;
      const second = q < 0 ? ` - ${term(-q, j, true)}` : ` + ${term(q, j, true)}`;
      const expr = `(${term(p, i, false)}${second.replace("+ /", "+ 1/").replace("- /", "- 1/")})^${n}`;
      return {
        q: `What is the term independent of x in ${expr}?`, a: val,
        d: [comb(n, k), -val, comb(n, k + 1) * p ** (n - k - 1) * q ** (k + 1), val * 2, comb(n, n - k) * p ** k * q ** (n - k)],
        w: `Power of x is ${i}(${n} - r) - ${j}r = 0, so r = ${k}`,
      };
    },
  },
];

function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
