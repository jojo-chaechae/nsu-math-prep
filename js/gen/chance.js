import { F, comb, fact, commas } from "../engine.js";

const SL = "Sets and logic";
const CP = "Counting and probability";
const ST = "Statistics";

const WORDS = ["BANANA", "LETTER", "BALLOON", "COMMITTEE", "PEPPER", "SUCCESS", "ASSESS", "PARALLEL", "MAMMAL", "TATTOO", "ADDRESS", "BOOKKEEPER", "STATISTICS", "ENGINEERING", "MATHEMATICS", "DHAKA", "BANGLADESH"];

export default [
  {
    id: "set-two", topic: SL, name: "Two-set Venn: neither",
    gen(r) {
      const both = r.int(3, 20), a = both + r.int(5, 30), b = both + r.int(5, 30), none = r.int(0, 15);
      const tot = a + b - both + none;
      return {
        q: `In a group of ${tot}, ${a} like tea, ${b} like coffee and ${both} like both. How many like neither?`, a: none,
        d: [tot - a - b > 0 ? tot - a - b : none + both, none + both, tot - (a + b - both) + 2, Math.abs(tot - a - b + 2 * both), none + 1],
        w: `${tot} - (${a} + ${b} - ${both})`,
      };
    },
  },
  {
    id: "set-three", topic: SL, name: "Three-set Venn: none of them",
    gen(r) {
      const g = r.int(1, 6), ab = g + r.int(2, 10), bc = g + r.int(2, 10), ca = g + r.int(2, 10);
      const A = ab + ca - g + r.int(3, 20), B = ab + bc - g + r.int(3, 20), C = bc + ca - g + r.int(3, 20);
      const union = A + B + C - ab - bc - ca + g, none = r.int(0, 12), tot = union + none;
      return {
        q: `Of ${tot} students, ${A} study Physics, ${B} Chemistry and ${C} Biology; ${ab} study Physics and Chemistry, ${bc} Chemistry and Biology, ${ca} Biology and Physics, and ${g} study all three. How many study none of them?`,
        a: none, d: [none + g, Math.max(0, none - g) === none ? none + 2 : Math.max(0, none - g), tot - (A + B + C - ab - bc - ca), none + 2 * g, none + 1],
        w: `Union = ${A} + ${B} + ${C} - ${ab} - ${bc} - ${ca} + ${g} = ${union}`,
      };
    },
  },
  {
    id: "count-word", topic: CP, name: "Arrangements of a word",
    gen(r) {
      const w = r.pick(WORDS);
      const counts = {}; for (const ch of w) counts[ch] = (counts[ch] || 0) + 1;
      const reps = Object.values(counts).filter((c) => c > 1);
      const a = reps.reduce((v, c) => v / fact(c), fact(w.length));
      return {
        q: `In how many distinct ways can the letters of ${w} be arranged?`, a: commas(a),
        d: [fact(w.length), a * 2, reps.length ? a * fact(reps[0]) / 2 : a + 1, fact(w.length - 1), reps.reduce((v, c) => v / c, fact(w.length))].map((x) => commas(Math.round(x))),
        w: `${w.length}! / (${reps.map((c) => `${c}!`).join(" x ") || "1"})`,
      };
    },
  },
  {
    id: "count-committee", topic: CP, name: "Committee with at least k women",
    gen(r) {
      const men = r.int(4, 8), women = r.int(3, 6), size = r.int(3, Math.min(6, men + women - 2)), k = r.int(1, Math.min(3, women, size));
      let a = 0; for (let w = k; w <= Math.min(women, size); w++) a += comb(women, w) * comb(men, size - w);
      return {
        q: `A committee of ${size} is chosen from ${men} men and ${women} women. In how many ways can it include at least ${k} ${k === 1 ? "woman" : "women"}?`, a,
        d: [comb(men + women, size), comb(women, k) * comb(men, size - k), comb(women, k) * comb(men + women - k, size - k), a - comb(women, k) * comb(men, size - k), comb(men + women, size) - a],
        w: `Add the cases with ${k} to ${Math.min(women, size)} women, or subtract the cases with fewer from C(${men + women}, ${size}) = ${comb(men + women, size)}`,
      };
    },
  },
  {
    id: "count-together", topic: CP, name: "Two people together / apart in a row",
    gen(r) {
      const n = r.int(5, 8), apart = r.chance(0.5);
      const tog = 2 * fact(n - 1);
      const a = apart ? fact(n) - tog : tog;
      return {
        q: `In how many ways can ${n} people sit in a row if two particular people must ${apart ? "not " : ""}sit together?`, a: commas(a),
        d: [fact(n), fact(n - 1), apart ? tog : fact(n) - tog, fact(n) - fact(n - 1), 2 * fact(n - 2)].map(commas),
        w: apart ? `${n}! - 2 x ${n - 1}!` : `Treat the pair as one: ${n - 1}! x 2`,
      };
    },
  },
  {
    id: "count-circular", topic: CP, name: "Round table and necklace",
    gen(r) {
      const n = r.int(5, 9), neck = r.chance(0.4);
      const a = neck ? fact(n - 1) / 2 : fact(n - 1);
      return {
        q: neck ? `How many different necklaces can be made from ${n} different beads?` : `In how many ways can ${n} people sit around a round table?`,
        a: commas(a), d: [fact(n), fact(n - 1) / (neck ? 1 : 2), fact(n) / 2, fact(n - 2), neck ? fact(n - 1) * 2 : fact(n - 1) * n / 2].map(commas),
        w: neck ? `(${n} - 1)!/2: rotations and flips are the same necklace` : `(${n} - 1)!: fix one person`,
      };
    },
  },
  {
    id: "prob-dice-sum", topic: CP, name: "Two dice: sum",
    gen(r) {
      const kind = r.pick(["eq", "ge", "le"]), s = kind === "eq" ? r.int(3, 11) : kind === "ge" ? r.int(8, 11) : r.int(3, 6);
      let c = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (kind === "eq" ? x + y === s : kind === "ge" ? x + y >= s : x + y <= s) c++;
      const p = F(c, 36);
      const txt = kind === "eq" ? `is ${s}` : kind === "ge" ? `is at least ${s}` : `is at most ${s}`;
      return {
        q: `Two fair dice are rolled. What is the probability that the sum ${txt}?`, a: p,
        d: [F(c + 1, 36), F(Math.max(1, c - 1), 36), F(c, 21), F(1, 6), F(c, 12), F(c + 2, 36)].filter((x) => x.v <= 1),
        w: `${c} of the 36 equally likely outcomes`,
      };
    },
  },
  {
    id: "prob-at-least-one", topic: CP, name: "At least one success",
    gen(r) {
      const die = r.chance(0.5), n = r.int(2, 5);
      const q = die ? F(5, 6) : F(1, 2);
      const a = F(1).sub(q.pow(n));
      return {
        q: die ? `A die is rolled ${n} times. What is the probability of at least one six?` : `A coin is tossed ${n} times. What is the probability of at least one head?`,
        a, d: [q.pow(n), F(n, die ? 6 : 2).v <= 1 ? F(n, die ? 6 : 2) : F(1, 2), F(1).sub(q.pow(n - 1)), F(1, die ? 6 : 2).pow(n), F(1).sub(q.pow(n + 1))],
        w: `1 - (${q})^${n}`,
      };
    },
  },
  {
    id: "prob-two-draws", topic: CP, name: "Two draws without replacement",
    gen(r) {
      const red = r.int(2, 8), blue = r.int(2, 8), n = red + blue, same = r.chance(0.5);
      const both = F(red * (red - 1), n * (n - 1));
      const a = same ? both.add(F(blue * (blue - 1), n * (n - 1))) : both;
      return {
        q: `A bag has ${red} red and ${blue} blue balls. Two are drawn without replacement. What is the probability that ${same ? "they are the same colour" : "both are red"}?`,
        a, d: [F(red * red, n * n), F(red, n), same ? both : a.add(F(1, n)), F(red * (red - 1), n * n), F(1).sub(a)].filter((x) => x.v < 1 && x.v > 0),
        w: same ? `${red}/${n} x ${red - 1}/${n - 1} + ${blue}/${n} x ${blue - 1}/${n - 1}` : `${red}/${n} x ${red - 1}/${n - 1}`,
      };
    },
  },
  {
    id: "prob-binomial", topic: CP, name: "Exactly k heads",
    gen(r) {
      const n = r.int(3, 7), k = r.int(1, n - 1);
      const a = F(comb(n, k), 2 ** n);
      return {
        q: `A fair coin is tossed ${n} times. What is the probability of exactly ${k} heads?`, a,
        d: [F(1, 2 ** n), F(k, n), F(comb(n, k), 2 ** (n - 1)).v <= 1 ? F(comb(n, k), 2 ** (n - 1)) : F(1, 2), F(comb(n, k) + 1, 2 ** n), F(1, 2)],
        w: `C(${n}, ${k}) / 2^${n}`,
      };
    },
  },
  {
    id: "stat-median", topic: ST, name: "Median of a list",
    gen(r) {
      const n = r.int(6, 9), xs = Array.from({ length: n }, () => r.int(1, 40));
      const s = xs.slice().sort((a, b) => a - b);
      const med = n % 2 ? F(s[(n - 1) / 2]) : F(s[n / 2 - 1] + s[n / 2], 2);
      const mean = F(xs.reduce((a, b) => a + b), n);
      return {
        q: `What is the median of ${xs.join(", ")}?`, a: med,
        d: [mean, F(xs[Math.floor(n / 2)]), F(s[Math.floor(n / 2)]).eq(med) ? med.add(1) : F(s[Math.floor(n / 2)]), med.add(F(1, 2)), F(s[n - 1] + s[0], 2)],
        w: `Sorted: ${s.join(", ")}`,
      };
    },
  },
  {
    id: "stat-mean-change", topic: ST, name: "Mean after changing a value",
    gen(r) {
      const n = r.int(4, 12), m = r.int(10, 60), from = r.int(5, 50), to = from + n * r.nonzero(-3, 4);
      if (to < 0) return this.gen(r);
      const a = m + (to - from) / n, mt = F(m * n + to, n);
      return {
        q: `The mean of ${n} numbers is ${m}. One number is changed from ${from} to ${to}. What is the new mean?`, a,
        d: [m + (to - from), m, m - (to - from) / n, a + 1, mt.isInt ? mt.v : a - 1, a + 2],
        w: `The total changes by ${to - from}`,
      };
    },
  },
  {
    id: "stat-variance", topic: ST, name: "Variance of a small data set",
    gen(r) {
      const c = r.int(3, 20), k = r.int(1, 4);
      const xs = r.shuffle([c - 2 * k, c - k, c, c + k, c + 2 * k].slice(0, 5));
      const v = F(xs.reduce((s, x) => s + (x - c) ** 2, 0), 5);
      return {
        q: `What is the variance of ${xs.join(", ")} (treat them as the whole population)?`, a: v,
        d: [F(xs.reduce((s, x) => s + (x - c) ** 2, 0), 4), F(Math.round(Math.sqrt(v.v) * 100), 100), v.mul(2), F(xs.reduce((s, x) => s + Math.abs(x - c), 0), 5), v.add(1)],
        w: `Mean ${c}; squared deviations add to ${xs.reduce((s, x) => s + (x - c) ** 2, 0)}; divide by 5`,
      };
    },
  },
];
