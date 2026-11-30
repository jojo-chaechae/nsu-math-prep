import { F, gcd, surd } from "../engine.js";

const TP = "Triangles and polygons";
const CA = "Circles and angles";
const MN = "Mensuration";
const CV = "Coordinate geometry and vectors";
const TG = "Trigonometry";
const AD = "Applied differentiation";

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];
const HERON = [[13, 14, 15, 84], [5, 5, 6, 12], [5, 5, 8, 12], [10, 13, 13, 60], [9, 10, 17, 36], [7, 15, 20, 42], [10, 17, 21, 84], [13, 20, 21, 126], [11, 13, 20, 66], [6, 25, 29, 60], [17, 25, 28, 210]];
const triple = (r) => { const t = r.pick(TRIPLES), k = r.int(1, t[2] > 17 ? 2 : 4); return t.map((x) => x * k); };
const PI = (f) => { f = F(f); if (f.n === 0) return "0"; const top = `${f.n === 1 ? "" : f.n === -1 ? "-" : f.n}π`; return f.d === 1 ? top : `${top}/${f.d}`; };

export default [
  {
    id: "poly-regular", topic: TP, name: "Regular polygon angles",
    gen(r) {
      const n = r.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]), ext = 360 / n, int = 180 - ext;
      const kind = r.int(0, 2);
      if (kind === 0) return { q: `Each interior angle of a regular polygon is ${int}°. How many diagonals does it have?`, a: n * (n - 3) / 2, d: [n * (n - 1) / 2, n * (n - 3), n, (n - 3), n * (n - 2) / 2], w: `Exterior angle ${ext}°, so ${n} sides; n(n - 3)/2` };
      if (kind === 1) return { q: `The interior angles of a polygon add up to ${(n - 2) * 180}°. How many sides does it have?`, a: n, d: [n - 2, n + 2, n - 1, n + 1, (n - 2) * 2], w: `(n - 2) x 180 = ${(n - 2) * 180}` };
      return { q: `Each exterior angle of a regular polygon is ${ext}°. What is the sum of its interior angles?`, a: `${(n - 2) * 180}°`, d: [n * 180, (n - 1) * 180, int * (n - 1), 360 * (n - 2) / 2 + 180, (n - 3) * 180].map((x) => `${x}°`), w: `${n} sides; (${n} - 2) x 180°` };
    },
  },
  {
    id: "tri-heron", topic: TP, name: "Area from three sides",
    gen(r) {
      const [a, b, c, A] = r.pick(HERON), k = r.int(1, 3);
      const s = (a + b + c) * k / 2, area = A * k * k;
      return {
        q: `What is the area of a triangle with sides ${a * k}, ${b * k} and ${c * k}?`, a: area,
        d: [a * b * k * k / 2, area * 2, area / 2 % 1 ? area + k : area / 2, s * k, area + 6 * k],
        w: `Heron: s = ${s}; √(s(s - a)(s - b)(s - c))`,
        check: () => Math.abs(Math.sqrt(s * (s - a * k) * (s - b * k) * (s - c * k)) - area) < 1e-9,
      };
    },
  },
  {
    id: "tri-right-lengths", topic: TP, name: "Right triangle: median, altitude, radii",
    gen(r) {
      const [a, b, c] = triple(r), kind = r.int(0, 3);
      const vals = [F(c, 2), F(a * b, c), F(a + b - c, 2), F(c, 2)];
      const labs = ["the median to the hypotenuse", "the altitude to the hypotenuse", "the radius of its inscribed circle", "the radius of its circumscribed circle"];
      const ask = kind === 3 ? 3 : kind;
      const a1 = vals[ask];
      return {
        q: `A right triangle has legs ${a} and ${b}. What is ${labs[ask]}?`, a: a1.mixed(),
        d: [F(c), F(a * b, c), F(c, 2), F(a + b - c, 2), F(a * b, 2), F(a + b, 2)].filter((x) => !x.eq(a1)).map((x) => x.mixed()),
        w: ["Half the hypotenuse " + c, `ab/c = ${a * b}/${c}`, `(a + b - c)/2`, `Hypotenuse is a diameter: ${c}/2`][ask],
      };
    },
  },
  {
    id: "tri-bisector", topic: TP, name: "Angle bisector theorem",
    gen(r) {
      let b, c, a; do { b = r.int(3, 12); c = r.int(3, 12); a = r.int(Math.abs(b - c) + 1, b + c - 1); } while (b === c);
      const BD = F(a * c, b + c);
      return {
        q: `In triangle ABC, AB = ${c}, AC = ${b} and BC = ${a}. The bisector of angle A meets BC at D. What is BD?`, a: BD.mixed(),
        d: [F(a * b, b + c), F(a, 2), BD.add(1), F(a * c, b), F(c * b, a)].map((x) => x.mixed()),
        w: `BD : DC = AB : AC = ${c} : ${b}`,
      };
    },
  },
  {
    id: "tri-third-side", topic: TP, name: "Possible third sides",
    gen(r) {
      const p = r.int(3, 12), q = p + r.int(1, 10);
      return {
        q: `Two sides of a triangle are ${p} cm and ${q} cm. How many whole-number lengths are possible for the third side?`, a: 2 * p - 1,
        d: [2 * p + 1, 2 * p, q - p, q + p - 1, 2 * p - 2],
        w: `${q - p} < x < ${q + p}`,
      };
    },
  },
  {
    id: "circ-chord", topic: CA, name: "Chord, distance and radius",
    gen(r) {
      const [x, y, z] = triple(r), kind = r.int(0, 1);
      return kind === 0 ? {
        q: `A chord ${2 * y} cm long is ${x} cm from the centre of a circle. What is the radius?`, a: `${z} cm`,
        d: [`${2 * y + x} cm`, `${y + x} cm`, `${2 * z} cm`, `${surd(1, 4 * y * y + x * x)} cm`, `${y} cm`],
        w: `Half-chord ${y}, distance ${x}: √(${y}^2 + ${x}^2)`,
      } : {
        q: `A circle has radius ${z} cm. A chord is ${x} cm from the centre. How long is the chord?`, a: `${2 * y} cm`,
        d: [`${y} cm`, `${z + x} cm`, `${2 * (z - x)} cm`, `${2 * z} cm`, `${surd(2, z * z + x * x)} cm`],
        w: `Half-chord √(${z}^2 - ${x}^2) = ${y}`,
      };
    },
  },
  {
    id: "circ-chords-intersect", topic: CA, name: "Intersecting chords",
    gen(r) {
      const ap = r.int(2, 12), pb = r.int(2, 12), cp = r.int(2, 12);
      const pd = F(ap * pb, cp);
      return {
        q: `Chords AB and CD of a circle meet at P inside it. If AP = ${ap}, PB = ${pb} and CP = ${cp}, what is PD?`, a: pd.mixed(),
        d: [F(ap * cp, pb), F(pb * cp, ap), F(ap + pb - cp), pd.add(1), F(ap * pb)].map((x) => x.mixed()),
        w: `AP x PB = CP x PD`,
      };
    },
  },
  {
    id: "circ-tangent", topic: CA, name: "Tangent length from an external point",
    gen(r) {
      const [x, y, z] = triple(r), kind = r.int(0, 1);
      return kind === 0 ? {
        q: `Tangents from a point P to a circle of radius ${x} cm are each ${y} cm long. How far is P from the centre?`, a: `${z} cm`,
        d: [`${x + y} cm`, `${y - x} cm`, `${surd(1, y * y - x * x)} cm`, `${2 * x} cm`, `${z + 1} cm`].filter((s) => !s.startsWith("0")),
        w: `The radius meets the tangent at 90°: √(${x}^2 + ${y}^2)`,
      } : {
        q: `From a point P, a tangent PT = ${y} is drawn to a circle, and a line through P cuts the circle at A and B with PA = ${x}. What is PB?`, a: F(y * y, x).mixed(),
        d: [F(y + x), F(y * y, 2 * x), F(y * x), F(y * y - x * x, x), F(y * y, x).add(1)].map((v) => v.mixed()),
        w: `PT^2 = PA x PB`,
      };
    },
  },
  {
    id: "mens-cone", topic: MN, name: "Cone from radius and slant height",
    gen(r) {
      const [a, b, c] = triple(r);
      const [rad, h] = r.chance(0.5) ? [a, b] : [b, a];
      const kind = r.int(0, 1);
      const V = F(rad * rad * h, 3), S = F(rad * c);
      return kind === 0 ? {
        q: `A cone has radius ${rad} and slant height ${c}. What is its volume?`, a: PI(V),
        d: [F(rad * rad * c, 3), F(rad * rad * h), F(rad * h * c, 3), V.mul(2), F(rad * rad * h, 2)].map(PI),
        w: `Height = √(${c}^2 - ${rad}^2) = ${h}; (1/3)πr^2h`,
      } : {
        q: `A cone has radius ${rad} and height ${h}. What is its curved surface area?`, a: PI(S),
        d: [F(rad * h), F(rad * (rad + c)), F(2 * rad * c), F(rad * rad * h, 3), F(rad * (c + h))].map(PI),
        w: `Slant height ${c}; πrl`,
      };
    },
  },
  {
    id: "mens-recast", topic: MN, name: "Melt and recast",
    gen(r) {
      let R, rc, h; do { R = r.int(2, 12); rc = r.int(2, 12); h = F(4 * R ** 3, 3 * rc * rc); } while (!h.isInt || h.v > 400);
      return {
        q: `A metal sphere of radius ${R} cm is melted and recast into a cylinder of radius ${rc} cm. How tall is the cylinder?`, a: `${h} cm`,
        d: [F(R ** 3, rc * rc), F(4 * R ** 3, rc * rc), F(4 * R * R, 3 * rc), h.mul(2), h.add(3)].map((x) => `${x.mixed()} cm`),
        w: `(4/3)π x ${R}^3 = π x ${rc}^2 x h`,
      };
    },
  },
  {
    id: "mens-sector", topic: MN, name: "Arc length and sector area",
    gen(r) {
      const ang = r.pick([30, 40, 45, 60, 72, 90, 120, 135, 150, 216, 240, 270]), rad = r.int(2, 12), kind = r.int(0, 1);
      const frac = F(ang, 360);
      const val = kind === 0 ? frac.mul(2 * rad) : frac.mul(rad * rad);
      return {
        q: `A sector of a circle of radius ${rad} has angle ${ang}°. What is its ${kind === 0 ? "arc length" : "area"}?`, a: PI(val),
        d: [kind === 0 ? frac.mul(rad * rad) : frac.mul(2 * rad), kind === 0 ? frac.mul(rad) : frac.mul(rad * rad * 2), val.mul(2), val.add(1), F(ang, 180).mul(rad), val.mul(3), val.add(F(1, 2)), val.mul(4), val.div(2)].filter((x) => !x.eq(val)).map(PI),
        w: kind === 0 ? `${ang}/360 x 2π x ${rad}` : `${ang}/360 x π x ${rad}^2`,
      };
    },
  },
  {
    id: "mens-painted-cube", topic: MN, name: "Painted cube cut into unit cubes",
    gen(r) {
      const n = r.int(3, 10), k = r.int(0, 3);
      const vals = [(n - 2) ** 3, 6 * (n - 2) ** 2, 12 * (n - 2), 8];
      const lab = ["no", "exactly one", "exactly two", "exactly three"][k];
      return {
        q: `A ${n} cm cube is painted on all faces and cut into 1 cm cubes. How many small cubes have ${lab} painted face${k === 1 ? "" : "s"}?`, a: vals[k],
        d: [...vals.filter((_, i) => i !== k), n ** 3 - vals[k], 6 * n * n, 12 * n],
        w: ["Inner cube (n - 2)^3", "6 faces x (n - 2)^2", "12 edges x (n - 2)", "8 corners"][k],
        check: () => { let c = 0; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if ([x, y, z].filter((t) => t === 0 || t === n - 1).length === k) c++; return c === vals[k]; },
      };
    },
  },
  {
    id: "mens-cylinder", topic: MN, name: "Cylinder with π = 22/7",
    gen(r) {
      const rad = 7 * r.int(1, 3), h = r.int(3, 20), kind = r.int(0, 1);
      const pi = F(22, 7);
      const vol = pi.mul(rad * rad * h), tsa = pi.mul(2 * rad * (h + rad));
      return kind === 0 ? {
        q: `What is the volume of a cylinder with radius ${rad} cm and height ${h} cm? (π = 22/7)`, a: `${vol} cm³`,
        d: [pi.mul(2 * rad * h), pi.mul(rad * h * h), vol.mul(2), pi.mul(rad * rad * h).div(3), vol.add(22)].map((x) => `${x.mixed()} cm³`),
        w: `22/7 x ${rad}^2 x ${h}`,
      } : {
        q: `What is the total surface area of a closed cylinder with radius ${rad} cm and height ${h} cm? (π = 22/7)`, a: `${tsa} cm²`,
        d: [pi.mul(2 * rad * h), pi.mul(2 * rad * h + rad * rad), pi.mul(rad * (h + rad)), tsa.add(44), vol].map((x) => `${x.mixed()} cm²`),
        w: `2πr(h + r) = 2 x 22/7 x ${rad} x ${h + rad}`,
      };
    },
  },
  {
    id: "coord-shoelace", topic: CV, name: "Area of a triangle from coordinates",
    gen(r) {
      const p = () => [r.int(-6, 8), r.int(-6, 8)];
      let A, B, C, a2; do { A = p(); B = p(); C = p(); a2 = Math.abs(A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])); } while (a2 === 0);
      const area = F(a2, 2);
      const fmt = (P) => `(${P[0]}, ${P[1]})`;
      return {
        q: `What is the area of the triangle with vertices ${fmt(A)}, ${fmt(B)} and ${fmt(C)}?`, a: area.mixed(),
        d: [F(a2), area.add(1), area.sub(F(1, 2)).v > 0 ? area.sub(F(1, 2)) : area.add(2), F(Math.abs(A[0] * B[1] - B[0] * A[1] + C[0] * C[1]) || 7, 2), area.mul(F(3, 2))].map((x) => F(x).mixed()),
        w: `½|x1(y2 - y3) + x2(y3 - y1) + x3(y1 - y2)|`,
      };
    },
  },
  {
    id: "coord-perpendicular", topic: CV, name: "Perpendicular line through a point",
    gen(r) {
      let a, b; do { a = r.nonzero(-5, 5); b = r.nonzero(-5, 5); } while (gcd(a, b) !== 1);
      if (a < 0) { a = -a; b = -b; }
      const x0 = r.int(-5, 5), y0 = r.int(-5, 5), c0 = r.int(-9, 9);
      // given a x + b y + c0 = 0, perpendicular: b x - a y = b x0 - a y0
      const k = b * x0 - a * y0;
      const line = (p, q, rhs) => { if (p < 0) { p = -p; q = -q; rhs = -rhs; } return `${p === 1 ? "" : p}x ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}y = ${rhs}`; };
      return {
        q: `Which line passes through (${x0}, ${y0}) and is perpendicular to ${line(a, b, -c0)}?`, a: line(b, -a, k),
        d: [line(a, b, a * x0 + b * y0), line(b, a, b * x0 + a * y0), line(b, -a, -k), line(b, -a, k + 1), line(a, -b, a * x0 - b * y0), line(b, -a, k - 1), line(b, -a, k + 2)],
        w: `Swap the coefficients and change one sign, then substitute the point`,
      };
    },
  },
  {
    id: "coord-circle-radius", topic: CV, name: "Radius from the general circle equation",
    gen(r) {
      const [p, q, rad] = triple(r).map((v, i) => (i < 2 ? v * (r.chance(0.5) ? 1 : -1) : v));
      const h = r.int(-6, 6), k = r.int(-6, 6), R = r.int(2, 10);
      const D = -2 * h, E = -2 * k, Fc = h * h + k * k - R * R;
      const t = (c, v) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c)}${v}`);
      return {
        q: `What is the radius of the circle x^2 + y^2${t(D, "x")}${t(E, "y")}${t(Fc, "")} = 0?`, a: R,
        d: [R * R, Math.abs(Fc) || R + 2, R + 1, R - 1 || R + 3, h + k > 0 ? h + k : R + 4],
        w: `Centre (${h}, ${k}); r^2 = ${h * h} + ${k * k} - (${Fc}) = ${R * R}`,
      };
    },
  },
  {
    id: "vec-perpendicular", topic: CV, name: "Perpendicular or parallel vectors",
    gen(r) {
      const a = r.nonzero(-6, 6), b = r.nonzero(-6, 6), m = r.nonzero(-4, 4), par = r.chance(0.5);
      // (a, k) with (b, c): choose c then solve
      const c = b * m;
      const kPerp = F(-a * b, c), kPar = F(a * c, b);
      const k = par ? kPar : kPerp;
      return {
        q: `For what value of k are the vectors (${a}, k) and (${b}, ${c}) ${par ? "parallel" : "perpendicular"}?`, a: k,
        d: [par ? kPerp : kPar, k.mul(-1), F(c, b), F(b, a), k.add(1)],
        w: par ? `${a}/${b} = k/${c}` : `${a} x ${b} + k x ${c} = 0`,
      };
    },
  },
  {
    id: "trig-special", topic: TG, name: "Special-angle expressions",
    gen(r) {
      const sq = { sin: { 30: F(1, 4), 45: F(1, 2), 60: F(3, 4), 90: F(1) }, cos: { 0: F(1), 30: F(3, 4), 45: F(1, 2), 60: F(1, 4) }, tan: { 30: F(1, 3), 45: F(1), 60: F(3) } };
      const fns = ["sin", "cos", "tan"];
      const terms = [0, 1, 2].map(() => { const f = r.pick(fns), A = r.pick(Object.keys(sq[f])), c = r.pick([1, 1, 2, 3]); return { f, A, c, v: sq[f][A].mul(c) }; });
      const val = terms.reduce((s, t) => s.add(t.v), F(0));
      const txt = terms.map((t) => `${t.c === 1 ? "" : t.c}${t.f}^2 ${t.A}°`).join(" + ");
      return {
        q: `${txt} = ?`, a: val, d: [val.add(F(1, 2)), val.sub(F(1, 4)), val.add(1), val.mul(2), F(terms.length)],
        w: terms.map((t) => `${t.f}^2 ${t.A}° = ${sq[t.f][t.A]}`).join(", "),
      };
    },
  },
  {
    id: "trig-height", topic: TG, name: "Height from an angle of elevation",
    gen(r) {
      const d = r.int(2, 20) * 5, ang = r.pick([30, 45, 60]);
      const ans = { 30: `${d}/√3 m`, 45: `${d} m`, 60: `${d}√3 m` };
      const alt = { 30: `${d}√3 m`, 45: `${d}√2 m`, 60: `${d}/√3 m` };
      return {
        q: `From a point ${d} m from the foot of a tower, the angle of elevation of the top is ${ang}°. How tall is the tower?`, a: ans[ang],
        d: [alt[ang], `${d * 2} m`, `${d / 2} m`, ans[ang === 45 ? 60 : 45], `${d}√2 m`, `${d / 2}√3 m`],
        w: `height = ${d} x tan ${ang}°`,
      };
    },
  },
  {
    id: "trig-cosine-rule", topic: TG, name: "Cosine rule with 60° or 120°",
    gen(r) {
      const sets = [[3, 8, 7, 60], [5, 8, 7, 60], [3, 5, 7, 120], [7, 8, 13, 120], [5, 3, 7, 120], [8, 15, 13, 60], [5, 21, 19, 60], [7, 15, 13, 60]];
      const [b, c, a, A] = r.pick(sets), k = r.int(1, 3), askAngle = r.chance(0.5);
      return askAngle ? {
        q: `A triangle has sides ${a * k}, ${b * k} and ${c * k}. What is the angle opposite the side of length ${a * k}?`, a: `${A}°`,
        d: [180 - A, 90, 45, 30, 150].filter((x) => x !== A).map((x) => `${x}°`),
        w: `cos = (${b * k}^2 + ${c * k}^2 - ${a * k}^2)/(2 x ${b * k} x ${c * k}) = ${A === 60 ? "1/2" : "-1/2"}`,
        check: () => Math.abs((b * b + c * c - a * a) / (2 * b * c) - (A === 60 ? 0.5 : -0.5)) < 1e-12,
      } : {
        q: `In triangle ABC, AB = ${c * k}, AC = ${b * k} and angle A = ${A}°. What is BC?`, a: a * k,
        d: [surd(k, b * b + c * c), surd(k, b * b + c * c + (A === 60 ? 1 : -1) * b * c), (b + c) * k, a * k + 1, Math.abs(c - b) * k + 1].map(String),
        w: `BC^2 = ${b * k}^2 + ${c * k}^2 - 2(${b * k})(${c * k})cos ${A}°`,
      };
    },
  },
  {
    id: "diff-rectangle", topic: AD, name: "Largest rectangle",
    gen(r) {
      const P = r.int(6, 50) * 4, wall = r.chance(0.5);
      const a = wall ? P * P / 8 : P * P / 16;
      return {
        q: wall ? `A farmer has ${P} m of fencing to enclose a rectangle against a straight wall (the wall needs no fence). What is the largest area possible?` : `What is the largest area of a rectangle with perimeter ${P} m?`,
        a: `${a} m²`, d: [P * P / 16, P * P / 8, P * P / 4, P * P / 9, P * P / 12].filter((x) => x !== a).map((x) => `${Math.round(x)} m²`),
        w: wall ? `Sides x, x and ${P} - 2x: A = x(${P} - 2x) is greatest at x = ${P / 4}` : `A square of side ${P / 4}`,
      };
    },
  },
  {
    id: "diff-stationary", topic: AD, name: "Stationary values of a cubic",
    gen(r) {
      const m = r.int(1, 5), c = r.int(-10, 10), max = r.chance(0.5);
      // y = x^3 - 3m^2 x + c: max at x = -m (value 2m^3 + c), min at x = m (value -2m^3 + c)
      const val = max ? 2 * m ** 3 + c : -2 * m ** 3 + c;
      return {
        q: `What is the local ${max ? "maximum" : "minimum"} value of y = x^3 - ${3 * m * m}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}?`, a: val,
        d: [max ? -2 * m ** 3 + c : 2 * m ** 3 + c, c, m ** 3 + c, 3 * m * m + c, val + m],
        w: `dy/dx = 3x^2 - ${3 * m * m} = 0 at x = ±${m}; the ${max ? "maximum is at x = -" : "minimum is at x = "}${m}`,
      };
    },
  },
];
