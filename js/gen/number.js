import { gcd, lcm, modpow, fact } from "../engine.js";

const T = "Number system and number theory";

const legendre = (n, p) => { let c = 0; for (let q = p; q <= n; q *= p) c += Math.floor(n / q); return c; };

export default [
  {
    id: "num-divisor-count", topic: T, name: "Number of divisors",
    gen(r) {
      let n, e;
      do { e = [r.int(0, 4), r.int(0, 3), r.int(0, 2), r.int(0, 1)]; n = 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * 7 ** e[3]; } while (n < 30 || n > 6000 || e.filter(Boolean).length < 2);
      const a = e.reduce((p, x) => p * (x + 1), 1);
      return {
        q: `How many positive divisors does ${n} have?`, a,
        d: [e.reduce((p, x) => p * (x || 1), 1), e.reduce((s, x) => s + x + 1, 0), a - 2, a + 2, a * 2],
        w: `${n} = ${[2, 3, 5, 7].map((p, i) => (e[i] ? `${p}^${e[i]}` : "")).filter(Boolean).join(" x ")}; multiply (exponent + 1) for each prime`,
        check: () => { let c = 0; for (let k = 1; k <= n; k++) if (n % k === 0) c++; return c === a; },
      };
    },
  },
  {
    id: "num-trailing-zeros", topic: T, name: "Trailing zeros of n!",
    gen(r) {
      const n = r.int(26, 160);
      const a = legendre(n, 5);
      return {
        q: `How many zeros are there at the end of ${n}! ?`, a,
        d: [Math.floor(n / 5), Math.floor(n / 10), a + 1, a - 1, legendre(n, 2)],
        w: `Count factors of 5: ${[5, 25, 125].filter((q) => q <= n).map((q) => `⌊${n}/${q}⌋`).join(" + ")}`,
        check: () => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; let z = 0; while (f % 10n === 0n) { f /= 10n; z++; } return z === a; },
      };
    },
  },
  {
    id: "num-prime-power-factorial", topic: T, name: "Highest power of a prime dividing n!",
    gen(r) {
      const p = r.pick([2, 3, 7]), n = r.int(15, 60);
      const a = legendre(n, p);
      return {
        q: `What is the highest power of ${p} that divides ${n}! exactly?`, a: `${p}^${a}`,
        d: [Math.floor(n / p), a + 1, a - 1, Math.floor(n / p) + Math.floor(n / (p * p)) + 1, a + 2].map((k) => `${p}^${k}`),
        w: `Legendre: ${[p, p * p, p ** 3, p ** 4, p ** 5].filter((q) => q <= n).map((q) => `⌊${n}/${q}⌋`).join(" + ")} = ${a}`,
        check: () => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; let c = 0; while (f % BigInt(p) === 0n) { f /= BigInt(p); c++; } return c === a; },
      };
    },
  },
  {
    id: "num-unit-digit", topic: T, name: "Unit digit of a power",
    gen(r) {
      const b = r.pick([2, 3, 4, 7, 8, 9, 12, 13, 17, 23, 27]), e = r.int(21, 2030);
      const a = modpow(b, e, 10);
      const cyc = [1, 2, 3, 4].map((k) => modpow(b, k, 10));
      return {
        q: `What is the unit digit of ${b}^${e}?`, a,
        d: [...cyc, 0, 1, 5, 9],
        w: `Unit digits cycle ${cyc.join(", ")}; ${e} leaves remainder ${e % 4} on division by 4`,
        check: () => Number(BigInt(b) ** BigInt(e) % 10n) === a,
      };
    },
  },
  {
    id: "num-power-remainder", topic: T, name: "Remainder of a large power",
    gen(r) {
      let m, b;
      do { m = r.pick([5, 7, 9, 11, 13]); b = r.int(2, 12); } while (gcd(b, m) !== 1 || b % m === 1);
      const e = r.int(40, 400);
      const a = modpow(b, e, m);
      return {
        q: `What is the remainder when ${b}^${e} is divided by ${m}?`, a,
        d: Array.from({ length: m }, (_, i) => i).filter((x) => x !== a).sort(() => r.next() - 0.5),
        w: `Find the first power of ${b} that leaves remainder 1 when divided by ${m}, then reduce ${e}`,
        check: () => Number(BigInt(b) ** BigInt(e) % BigInt(m)) === a,
      };
    },
  },
  {
    id: "num-bells", topic: T, name: "Events coinciding (LCM)",
    gen(r) {
      let xs, L;
      do { xs = r.shuffle([6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30, 36, 40, 45]).slice(0, 3).sort((a, b) => a - b); L = xs.reduce(lcm); } while (L > 600 || L < 60);
      const h = r.int(7, 11);
      const t = (mins) => { const tot = h * 60 + mins; const hh = Math.floor(tot / 60), mm = tot % 60; return `${((hh - 1) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "pm" : "am"}`; };
      const wrong = [xs[0] * xs[1], xs.reduce((s, x) => s + x, 0), L / 2, L + xs[0], lcm(xs[0], xs[1])].filter((x) => x !== L && x < 720);
      return {
        q: `Three bells ring at intervals of ${xs.join(", ")} minutes. They ring together at ${t(0)}. When do they next ring together?`,
        a: t(L), d: wrong.map(t),
        w: `LCM(${xs.join(", ")}) = ${L} minutes`,
      };
    },
  },
  {
    id: "num-hcf-lcm-product", topic: T, name: "HCF x LCM = product",
    gen(r) {
      let h, p, q;
      do { h = r.int(3, 15); p = r.int(2, 11); q = r.int(2, 13); } while (p === q || gcd(p, q) !== 1);
      const A = h * p, B = h * q, L = h * p * q;
      return {
        q: `The HCF of two numbers is ${h} and their LCM is ${L}. One number is ${A}. What is the other?`, a: B,
        d: [L / h, L / A + h, B + h, B - h, h * q * 2],
        w: `HCF x LCM = product: ${h} x ${L} / ${A}`,
        check: () => gcd(A, B) === h && lcm(A, B) === L,
      };
    },
  },
  {
    id: "num-binary", topic: T, name: "Binary to decimal",
    gen(r) {
      const n = r.int(33, 127);
      const s = n.toString(2);
      return {
        q: `Convert the binary number ${s} to base 10.`, a: n,
        d: [n + 1, n - 1, parseInt(s.split("").reverse().join(""), 2), n + 2, n * 2],
        w: s.split("").map((c, i) => (c === "1" ? 2 ** (s.length - 1 - i) : 0)).filter(Boolean).join(" + "),
      };
    },
  },
  {
    id: "num-same-remainder", topic: T, name: "Largest divisor leaving the same remainder",
    gen(r) {
      const d = r.int(6, 40), rem = r.int(1, d - 1);
      const ks = r.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort((a, b) => a - b);
      const ns = ks.map((k) => rem + d * k);
      const a = gcd(ns[1] - ns[0], ns[2] - ns[1]);
      return {
        q: `What is the largest number that divides ${ns.join(", ")} leaving the same remainder each time?`, a,
        d: [gcd(gcd(ns[0], ns[1]), ns[2]), a % 2 ? a * 3 : a / 2, a * 2, ns[1] - ns[0], d === a ? d + 1 : d],
        w: `HCF of the differences ${ns[1] - ns[0]} and ${ns[2] - ns[1]}`,
        check: () => { let best = 0; for (let x = 2; x <= ns[2]; x++) if (ns[0] % x === ns[1] % x && ns[1] % x === ns[2] % x) best = x; return best === a; },
      };
    },
  },
  {
    id: "num-crt", topic: T, name: "Smallest number with given remainders",
    gen(r) {
      let m1, m2;
      do { m1 = r.int(3, 9); m2 = r.int(4, 13); } while (m1 === m2 || gcd(m1, m2) !== 1);
      const r1 = r.int(1, m1 - 1), r2 = r.int(1, m2 - 1);
      let a = 1; while (!(a % m1 === r1 && a % m2 === r2)) a++;
      return {
        q: `What is the smallest positive number that leaves a remainder of ${r1} when divided by ${m1} and ${r2} when divided by ${m2}?`, a,
        d: [a + m1 * m2, m1 * m2 - a > 0 ? m1 * m2 - a : a + m1, r1 + m1, r2 + m2, a + m1],
        w: `List numbers that leave ${r2} on division by ${m2} until one also leaves ${r1} on division by ${m1}`,
      };
    },
  },
  {
    id: "num-factorial-sum-mod", topic: T, name: "Remainder of a factorial sum",
    gen(r) {
      const m = r.pick([6, 8, 9, 12, 24]);
      const N = r.int(20, 100);
      let a = 0; for (let k = 1; k <= N; k++) a = (a + (fact(Math.min(k, 18)) % m)) % m;
      return {
        q: `What is the remainder when 1! + 2! + 3! + ... + ${N}! is divided by ${m}?`, a,
        d: Array.from({ length: m }, (_, i) => i).filter((x) => x !== a),
        w: `From some k! onward every term is a multiple of ${m}; add the early terms only`,
        check: () => { let s = 0n, f = 1n; for (let k = 1n; k <= BigInt(N); k++) { f *= k; s += f; } return Number(s % BigInt(m)) === a; },
      };
    },
  },
  {
    id: "num-clock-coincide", topic: "Clocks and calendar", name: "When clock hands meet",
    gen(r) {
      const h = r.int(1, 10);
      const show = (num) => { const w = Math.floor(num / 11), rem = num - 11 * w; return `${h}:${String(w).padStart(2, "0")}${rem ? ` ${rem}/11` : ""}`; };
      return {
        q: `At what time between ${h} and ${h + 1} o'clock are the hands of a clock exactly together?`, a: show(60 * h),
        d: [`${h}:${String(5 * h).padStart(2, "0")}`, show(60 * h - 11), show(60 * h + 11), show(30 * h), `${h}:${String(5 * h + 1).padStart(2, "0")}`],
        w: `The minute hand gains 5.5° a minute and must make up ${30 * h}°: ${30 * h}/5.5 = ${60 * h}/11 minutes`,
      };
    },
  },
  {
    id: "num-clock-angle", topic: "Clocks and calendar", name: "Angle between clock hands",
    gen(r) {
      const H = r.int(1, 12), M = r.int(1, 59);
      let ang = Math.abs(30 * H - 5.5 * M); if (ang > 180) ang = 360 - ang;
      const f = (x) => `${x}°`;
      const naive = Math.abs(30 * H - 6 * M), other = 360 - ang;
      return {
        q: `What is the angle between the hands of a clock at ${H}:${String(M).padStart(2, "0")}?`, a: f(ang),
        d: [naive > 180 ? 360 - naive : naive, other, ang + 30, Math.abs(ang - 30), ang + 15, ang + 5.5].map(f),
        w: `|30 x ${H} - 5.5 x ${M}| = ${Math.abs(30 * H - 5.5 * M)}${Math.abs(30 * H - 5.5 * M) > 180 ? `; take 360 minus it` : ""}`,
      };
    },
  },
  {
    id: "num-day-of-week", topic: "Clocks and calendar", name: "Day of the week after n days",
    gen(r) {
      const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      const s = r.int(0, 6), n = r.int(30, 1000);
      const a = days[(s + n) % 7];
      return {
        q: `Today is ${days[s]}. What day of the week will it be ${n} days from today?`, a,
        d: [1, 2, 3, 4, 5, 6].map((k) => days[(s + n + k) % 7]),
        w: `${n} = 7 x ${Math.floor(n / 7)} + ${n % 7}; move ${n % 7} days on`,
      };
    },
  },
];
