# NSU Math Prep

Practice questions for the math section of the North South University undergraduate admission test.

The site generates multiple-choice questions from 99 question patterns across 25 topics. Every number is randomised, so the supply is unlimited, and the wrong options are the answers you get from common mistakes. A fixed bank of 500 hand-checked questions is included as well.

Live site: https://jojo-chaechae.github.io/nsu-math-prep/

## Features

- Practice mode: instant marking, worked solution, a per-question timer, and keyboard answers (1 to 5 or A to E, Enter for the next question).
- Timed tests of 10, 25 or 50 questions at 60, 90 or 120 seconds each, with a per-topic breakdown and full review afterwards.
- Share links. A question or a whole test is fixed by a seed, so a copied link gives someone else exactly the same questions.
- Topic filter, and a "focus on weak topics" option that weights practice towards the topics you miss most.
- Question bank browser: search all 500 fixed-bank questions by wording or bank number, filter by topic/subtopic, open one to reveal the worked answer, or send it into Practice.
- Progress per topic (accuracy and average time) stored in your browser's localStorage. Nothing is sent anywhere.

## Topics

Number theory, clocks and calendars, percentages and interest, ratio and mixtures, averages and ages, time and work, speed and distance, indices and surds, polynomials, equations, quadratics and the discriminant, inequalities, functions, logarithms, sequences, binomial expansion, sets, counting and probability, statistics, triangles and polygons, circles, mensuration, coordinate geometry and vectors, trigonometry, and applied differentiation.

## Running locally

It is a static site with no build step. ES modules need to be served over HTTP, so:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests

```bash
node tests/run.mjs 2000
```

Runs every generator over 2000 seeds and checks that each question has five distinct options, a valid answer, no NaN or long decimals, and is reproducible from its seed. Generators that define a `check()` are also verified by brute force.

## Adding a pattern

Generators live in `js/gen/`. Each one is an object:

```js
{
  id: "num-divisor-count",            // stable; used in share links
  topic: "Number system and number theory",
  name: "Number of divisors",
  gen(r) {                            // r: seeded RNG from js/engine.js
    return { q, a, d: [...distractors], w: "working", check: () => true };
  },
}
```

`mcq()` in `js/engine.js` deduplicates the distractors, fills any gaps, and shuffles five options. Run the tests after adding one.

## Deploying

Push to GitHub and enable Pages (Settings, Pages, deploy from the `main` branch, root folder).

## License

MIT
