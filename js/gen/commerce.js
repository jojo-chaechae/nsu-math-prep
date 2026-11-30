import { F, gcd, commas } from "../engine.js";

const P = "Percentages, profit and interest";
const R = "Ratio, proportion and mixtures";
const A = "Averages and ages";
const W = "Time and work";
const S = "Speed, distance and motion";

const pct = (f) => `${F(f).mixed()}%`;
const hrs = (f) => `${F(f).mixed()} hour${F(f).eq(1) ? "" : "s"}`;
const change = (f) => (f.n === 0 ? "No change" : f.n > 0 ? `${pct(f)} increase` : `${pct(f.mul(-1))} decrease`);

export default [
  {
    id: "pct-successive", topic: P, name: "Successive percentage changes",
    gen(r) {
      const ps = [r.pick([10, 20, 25, 50]), -r.pick([10, 20, 25, 40]), r.pick([0, 10, 20, 25])];
      const net = ps.reduce((f, p) => f.mul(F(100 + p, 100)), F(1)).sub(1).mul(100);
      const sum = F(ps.reduce((s, p) => s + p, 0));
      const steps = ps.filter((p) => p !== 0);
      return {
        q: `A price ${steps.map((p) => (p > 0 ? `rises ${p}%` : `falls ${-p}%`)).join(", then ")}. What is the overall change?`,
        a: change(net),
        d: [change(sum), change(sum.mul(-1)), change(net.mul(-1)), change(net.add(5)), change(net.sub(5)), change(net.add(10)), change(net.sub(10)), "No change"],
        w: steps.map((p) => F(100 + p, 100).toString()).join(" x ") + ` = ${net.add(100).div(100)}`,
      };
    },
  },
  {
    id: "pct-reverse", topic: P, name: "Reverse percentage",
    gen(r) {
      const up = r.chance(0.5), p = r.pick([5, 8, 10, 12, 15, 20, 25, 40]);
      const orig = r.int(4, 90) * 100 * (p === 8 || p === 12 ? 25 : 1);
      const now = F(orig).mul(F(100 + (up ? p : -p), 100));
      if (!now.isInt) return this.gen(r);
      const naive = now.mul(F(100 + (up ? -p : p), 100));
      return {
        q: `After a ${p}% ${up ? "increase" : "decrease"}, a price is Tk ${commas(now)}. What was it before?`,
        a: `Tk ${commas(orig)}`,
        d: [naive.isInt ? `Tk ${commas(naive)}` : `Tk ${naive.v.toFixed(2)}`, `Tk ${commas(orig + 100)}`, `Tk ${commas(orig - 100)}`, `Tk ${commas(now.n + (up ? -1 : 1) * p * 10)}`, `Tk ${commas(orig + 50)}`],
        w: `Divide by ${F(100 + (up ? p : -p), 100).v}, do not take ${p}% off the new price`,
      };
    },
  },
  {
    id: "pct-marked-price", topic: P, name: "Marked price from discount and profit",
    gen(r) {
      let C, g, d, MP;
      do { C = r.int(2, 20) * 100; g = r.pick([8, 10, 17, 20, 26, 35, 44, 50]); d = r.pick([10, 20, 25]); MP = F(C).mul(F(100 + g, 100)).div(F(100 - d, 100)); } while (!MP.isInt);
      const SP = F(C).mul(F(100 + g, 100));
      return {
        q: `A shopkeeper gives a ${d}% discount and still makes a ${g}% profit. If the cost price is Tk ${commas(C)}, what is the marked price?`,
        a: `Tk ${commas(MP.v)}`, d: [SP, F(C).mul(F(100 + g + d, 100)), SP.mul(F(100 + d, 100)).isInt ? SP.mul(F(100 + d, 100)) : MP.add(50), MP.add(100), MP.sub(50)].map((v) => `Tk ${commas(Math.round(F(v).v))}`),
        w: `Selling price ${SP} = ${(100 - d) / 100} x marked price`,
      };
    },
  },
  {
    id: "pct-same-sp", topic: P, name: "Same selling price, gain and loss",
    gen(r) {
      const p = r.pick([5, 10, 15, 20, 25, 30]);
      const loss = F(p * p, 100);
      return {
        q: `Two items are each sold for the same price, one at a ${p}% profit and the other at a ${p}% loss. What is the overall result?`,
        a: `${pct(loss)} loss`,
        d: ["No profit or loss", `${pct(loss)} gain`, `${pct(F(p, 10))} loss`, `${pct(loss.mul(2))} loss`, `${p}% loss`],
        w: `Always a loss of (p/10)^2 % = ${loss}%`,
      };
    },
  },
  {
    id: "pct-false-weight", topic: P, name: "Dishonest weight",
    gen(r) {
      const w = r.pick([800, 850, 875, 900, 920, 950, 960]);
      const g = F(1000 - w, w).mul(100);
      return {
        q: `A shopkeeper sells at cost price but uses a ${w} g weight in place of 1 kg. What is his profit percent?`,
        a: pct(g), d: [pct(F(1000 - w, 10)), pct(F(1000 - w, 1000).mul(100)), pct(g.add(1)), pct(g.sub(1)), pct(F(1000, w))],
        w: `Gains ${1000 - w} g on every ${w} g given: ${1000 - w}/${w} x 100`,
      };
    },
  },
  {
    id: "pct-compound", topic: P, name: "Compound interest",
    gen(r) {
      let Pr, rate, n, amt;
      do { Pr = r.int(1, 40) * 1000; rate = r.pick([5, 10, 20]); n = r.pick([2, 3]); amt = F(Pr).mul(F(100 + rate, 100).pow(n)); } while (!amt.isInt);
      const ci = amt.sub(Pr), si = Pr * rate * n / 100;
      return {
        q: `What is the compound interest on Tk ${commas(Pr)} at ${rate}% per annum for ${n} years, compounded annually?`,
        a: `Tk ${commas(ci)}`, d: [si, amt, ci.add(rate * 10), ci.sub(rate * 10), si + rate * 20].map((x) => `Tk ${commas(x)}`),
        w: `${Pr} x ${F(100 + rate, 100).v}^${n} - ${Pr}`,
      };
    },
  },
  {
    id: "pct-ci-si-diff", topic: P, name: "CI minus SI for 2 years",
    gen(r) {
      let Pr, rate, d;
      do { Pr = r.int(1, 30) * 1000; rate = r.pick([4, 5, 8, 10, 12, 15, 20]); d = F(Pr * rate * rate, 10000); } while (!d.isInt);
      const back = r.chance(0.5);
      return back ? {
        q: `The difference between compound and simple interest on a sum for 2 years at ${rate}% per annum is Tk ${d}. What is the sum?`,
        a: `Tk ${commas(Pr)}`, d: [Pr * 2, Pr / 2, Pr + 1000, d.n * 100 / rate, Pr * rate / 10].map((x) => `Tk ${commas(x)}`),
        w: `Difference = P(r/100)^2, so P = ${d} / ${(rate / 100) ** 2}`,
      } : {
        q: `What is the difference between compound and simple interest on Tk ${commas(Pr)} for 2 years at ${rate}% per annum?`,
        a: `Tk ${commas(d)}`, d: [d.n * 2, Pr * rate / 100, d.n + rate, d.n / 2, d.n * rate].map((x) => `Tk ${commas(x)}`),
        w: `P(r/100)^2 = ${Pr} x ${(rate / 100) ** 2}`,
      };
    },
  },
  {
    id: "ratio-share", topic: R, name: "Divide in a ratio of fractions",
    gen(r) {
      const dens = r.shuffle([2, 3, 4, 5, 6]).slice(0, 3).sort((a, b) => a - b);
      const L = dens.reduce((a, b) => a * b / gcd(a, b));
      const parts = dens.map((d) => L / d), tot = parts.reduce((a, b) => a + b);
      const total = tot * r.int(10, 80) * 10;
      const who = r.int(0, 2), names = ["A", "B", "C"];
      const a = total / tot * parts[who];
      return {
        q: `Tk ${commas(total)} is divided among A, B and C in the ratio ${dens.map((d) => `1/${d}`).join(" : ")}. What is ${names[who]}'s share?`,
        a: `Tk ${commas(a)}`,
        d: [...dens.map((d) => total / dens.reduce((s, x) => s + x) * d), ...parts.map((p) => total / tot * p)].map((x) => (Number.isInteger(x) ? `Tk ${commas(x)}` : null)).filter(Boolean).concat([a + 100, a - 100, a + total / tot * 10, total - a].map((x) => `Tk ${commas(x)}`)),
        w: `Multiply by ${L}: ${parts.join(" : ")}; ${names[who]} gets ${parts[who]}/${tot}`,
      };
    },
  },
  {
    id: "ratio-alligation", topic: R, name: "Mixing two grades (alligation)",
    gen(r) {
      let p1, p2, pm;
      do { p1 = r.int(4, 12) * 5; p2 = p1 + r.int(2, 8) * 5; pm = r.int(p1 + 1, p2 - 1); } while ((p2 - pm) === (pm - p1));
      const g = gcd(p2 - pm, pm - p1);
      const rt = (x, y) => `${x / gcd(x, y)} : ${y / gcd(x, y)}`;
      return {
        q: `In what ratio must rice at Tk ${p1}/kg be mixed with rice at Tk ${p2}/kg to get a mixture worth Tk ${pm}/kg?`,
        a: rt(p2 - pm, pm - p1),
        d: [rt(pm - p1, p2 - pm), rt(p1, p2), rt(pm, p2), rt(p2 - p1, pm - p1), "1 : 1"],
        w: `(${p2} - ${pm}) : (${pm} - ${p1}) = ${p2 - pm} : ${pm - p1}`,
        check: () => F(p1 * (p2 - pm) / g + p2 * (pm - p1) / g, (p2 - pm) / g + (pm - p1) / g).eq(pm),
      };
    },
  },
  {
    id: "ratio-partnership", topic: R, name: "Partnership with different times",
    gen(r) {
      let x, y, m, profit, aShare;
      do {
        x = r.int(2, 12) * 5000; y = r.int(2, 12) * 5000; m = r.pick([3, 4, 6, 8]);
        const a = x * 12, b = y * (12 - m), g = gcd(a, b);
        profit = (a + b) / g * r.int(1, 20) * 100;
        aShare = profit * a / (a + b);
      } while (!Number.isInteger(aShare) || x === y);
      return {
        q: `A starts a business with Tk ${commas(x)}. B joins ${m} months later with Tk ${commas(y)}. Out of a year's profit of Tk ${commas(profit)}, what is A's share?`,
        a: `Tk ${commas(aShare)}`,
        d: [profit * x / (x + y), profit - aShare, profit / 2, profit * 12 / (24 - m)].map((v) => (Number.isInteger(v) ? `Tk ${commas(v)}` : `Tk ${commas(Math.round(v))}`)).concat([`Tk ${commas(aShare + 100)}`, `Tk ${commas(aShare + 200)}`, `Tk ${commas(aShare + 50)}`]),
        w: `Capital x months: ${x} x 12 : ${y} x ${12 - m}`,
      };
    },
  },
  {
    id: "avg-add-one", topic: A, name: "New value changes the average",
    gen(r) {
      const n = r.int(4, 15), a1 = r.int(20, 70), a2 = a1 + r.nonzero(-5, 6);
      const v = (n + 1) * a2 - n * a1;
      if (v <= 0) return this.gen(r);
      return {
        q: `The average of ${n} numbers is ${a1}. When one more number is added, the average becomes ${a2}. What is the new number?`,
        a: v, d: [a2, a2 + (a2 - a1), n * a2 - (n - 1) * a1, v + n, v - n],
        w: `${n + 1} x ${a2} - ${n} x ${a1}`,
      };
    },
  },
  {
    id: "avg-misread", topic: A, name: "Correcting a misread value",
    gen(r) {
      const n = r.pick([5, 8, 10, 20, 25, 40]), avg = r.int(20, 80), right = r.int(20, 99);
      let wrong; do wrong = r.int(10, 99); while (wrong === right || (right - wrong) % n !== 0);
      const a = avg + (right - wrong) / n;
      return {
        q: `The average of ${n} numbers was found to be ${avg}, but one number, ${right}, had been copied as ${wrong}. What is the correct average?`,
        a, d: [avg - (right - wrong) / n, avg + (right - wrong), avg, a + 1, a - 1],
        w: `The total changes by ${right - wrong}; ${right - wrong}/${n} = ${(right - wrong) / n}`,
      };
    },
  },
  {
    id: "age-future-past", topic: A, name: "Age now from future and past",
    gen(r) {
      const k = r.pick([2, 3]), past = r.int(5, 15), fut = r.int(5, 15);
      // x + fut = k(x - past)
      const x = (fut + k * past) / (k - 1);
      if (!Number.isInteger(x)) return this.gen(r);
      return {
        q: `In ${fut} years a man will be ${k} times as old as he was ${past} years ago. How old is he now?`,
        a: x, d: [x + 5, x - 5, fut + past, k * past, x + fut],
        w: `x + ${fut} = ${k}(x - ${past})`,
        check: () => x + fut === k * (x - past),
      };
    },
  },
  {
    id: "work-together", topic: W, name: "Two workers together",
    gen(r) {
      const a = r.int(4, 30), b = r.int(4, 30);
      if (a === b) return this.gen(r);
      const t = F(a * b, a + b);
      return {
        q: `A can do a job in ${a} days and B in ${b} days. How long do they take working together?`,
        a: `${t.mixed()} days`,
        d: [F(a + b, 2), F(a + b), F(Math.abs(a - b) || 1), F(a * b, Math.abs(a - b) || 1), t.add(1)].map((f) => `${f.mixed()} days`),
        w: `1/${a} + 1/${b} = ${F(1, a).add(F(1, b))}, so ${t.mixed()} days`,
      };
    },
  },
  {
    id: "work-leak", topic: W, name: "Pipe with a leak",
    gen(r) {
      const f = r.int(2, 12), e = f + r.int(1, 12);
      const t = F(f * e, e - f);
      return {
        q: `A pipe fills a tank in ${f} hours. A leak can empty the full tank in ${e} hours. With the leak open, how long does the tank take to fill?`,
        a: hrs(t),
        d: [F(f * e, f + e), F(e - f), F(f + e), t.add(1), F(e * 2 - f)].map(hrs),
        w: `1/${f} - 1/${e} = ${F(1, f).sub(F(1, e))}`,
      };
    },
  },
  {
    id: "work-men-days", topic: W, name: "Men, days and hours",
    gen(r) {
      let m1, d1, h1, m2, h2, d2;
      do { m1 = r.int(4, 20); d1 = r.int(5, 24); h1 = r.int(5, 10); m2 = r.int(4, 30); h2 = r.int(5, 10); d2 = F(m1 * d1 * h1, m2 * h2); } while (!d2.isInt || m1 === m2);
      return {
        q: `${m1} workers finish a job in ${d1} days working ${h1} hours a day. How many days will ${m2} workers take working ${h2} hours a day?`,
        a: d2, d: [F(m2 * d1 * h1, m1 * h2), F(m1 * d1, m2), d2.add(2), d2.sub(1), F(m1 * d1 * h2, m2 * h1)].filter((x) => x.isInt && x.n > 0),
        w: `${m1} x ${d1} x ${h1} = ${m2} x ${h2} x d`,
      };
    },
  },
  {
    id: "speed-platform", topic: S, name: "Train crossing a platform",
    gen(r) {
      const v = r.pick([36, 45, 54, 72, 90, 108]), ms = v * 5 / 18;
      const t = r.int(10, 40), L = r.int(5, 30) * 10;
      const plat = ms * t - L;
      if (plat <= 0) return this.gen(r);
      return {
        q: `A ${L} m train running at ${v} km/h crosses a platform in ${t} seconds. How long is the platform?`,
        a: `${plat} m`, d: [ms * t, ms * t + L, v * t - L, plat + L / 2, Math.abs(plat - 50)].map((x) => `${x} m`),
        w: `${v} km/h = ${ms} m/s; ${ms} x ${t} = ${ms * t} m covers train + platform`,
      };
    },
  },
  {
    id: "speed-opposite", topic: S, name: "Trains passing in opposite directions",
    gen(r) {
      const v1 = r.pick([36, 45, 54, 72]), v2 = r.pick([18, 27, 36, 54]);
      const rel = F((v1 + v2) * 5, 18), L1 = r.int(5, 25) * 10, L2 = r.int(5, 25) * 10;
      const t = F(L1 + L2).div(rel);
      const same = v1 !== v2 ? F(L1 + L2).div(F(Math.abs(v1 - v2) * 5, 18)) : t.add(5);
      return {
        q: `Trains ${L1} m and ${L2} m long run in opposite directions at ${v1} km/h and ${v2} km/h. How long do they take to pass each other completely?`,
        a: `${t.mixed()} s`, d: [same, F(L1).div(rel), F(L1 + L2, v1 + v2), t.mul(2), t.add(2)].map((x) => `${F(x).mixed()} s`),
        w: `Relative speed ${v1 + v2} km/h = ${F((v1 + v2) * 5, 18).mixed()} m/s; distance ${L1 + L2} m`,
      };
    },
  },
  {
    id: "speed-avg-equal-dist", topic: S, name: "Average speed over equal distances",
    gen(r) {
      const u = r.int(2, 12) * 10, v = r.int(2, 12) * 10;
      if (u === v) return this.gen(r);
      const h = F(2 * u * v, u + v);
      return {
        q: `A car goes from A to B at ${u} km/h and returns at ${v} km/h. What is its average speed for the round trip?`,
        a: `${h.mixed()} km/h`, d: [F(u + v, 2), F(Math.abs(u - v)), h.add(2), h.sub(2), F(u * v, u + v)].map((x) => `${x.mixed()} km/h`),
        w: `2uv/(u + v) = 2 x ${u} x ${v} / ${u + v}`,
      };
    },
  },
  {
    id: "speed-stream", topic: S, name: "Boat and stream",
    gen(r) {
      const b = r.int(5, 20), s = r.int(1, Math.min(6, b - 1));
      const t1 = r.int(2, 6), t2 = r.int(2, 6);
      const D1 = (b + s) * t1, D2 = (b - s) * t2;
      const askStream = r.chance(0.5);
      return {
        q: `A boat goes ${D1} km downstream in ${t1} hours and ${D2} km upstream in ${t2} hours. What is the speed of ${askStream ? "the stream" : "the boat in still water"}?`,
        a: `${askStream ? s : b} km/h`, d: [askStream ? b : s, b + s, b - s, (b + s) * 2, s + 1, b + 1].map((x) => `${x} km/h`),
        w: `Downstream ${b + s}, upstream ${b - s}; ${askStream ? "stream = half the difference" : "boat = half the sum"}`,
      };
    },
  },
  {
    id: "speed-head-start", topic: S, name: "Catching up",
    gen(r) {
      const v1 = r.int(3, 12) * 5, v2 = v1 + r.pick([10, 15, 20, 30]), gap = r.pick([30, 60, 90, 120]);
      const t = F(v1 * gap, 60 * (v2 - v1));
      return {
        q: `A car leaves at ${v1} km/h. A second car leaves the same place ${gap} minutes later at ${v2} km/h along the same road. How many hours after it starts does the second car catch up?`,
        a: hrs(t), d: [t.add(F(gap, 60)), F(v2 * gap, 60 * (v2 - v1)), t.mul(2), F(gap, 60), F(v1 * gap, 60 * v2), t.add(F(1, 2)), t.mul(3)].map(hrs),
        w: `Head start ${F(v1 * gap, 60).mixed()} km closed at ${v2 - v1} km/h`,
      };
    },
  },
];
