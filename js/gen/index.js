import number from "./number.js";
import commerce from "./commerce.js";
import algebra from "./algebra.js";
import chance from "./chance.js";
import geometry from "./geometry.js";

export const generators = [...number, ...commerce, ...algebra, ...chance, ...geometry];
export const topics = [...new Set(generators.map((g) => g.topic))];
