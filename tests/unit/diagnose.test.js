import test from "node:test";
import assert from "node:assert/strict";
import { diagnose } from "../../js/diagnose.js";

// 1/10 then 1/5 then 1/100; the countable plate is from Tube 3 (1/50).
const problem = (volume) => ({
  stepFactors: [1 / 10, 1 / 5, 1 / 100],
  stepVolumes: [
    { transfer: 100, diluent: 900 }, { transfer: 100, diluent: 400 }, { transfer: 10, diluent: 990 },
  ],
  cumulative: [1, 1 / 10, 1 / 50, 1 / 5000],
  plateVolumes: [volume, volume, volume],
  solutionPlateIdx: 1,
  originalCfuPerMl: 123 * 50 / volume,
});
const hint = (volume, answer) => diagnose(problem(volume), answer, 0.02);

test("each known mistake gets its own hint", () => {
  assert.match(hint(0.5, 123 * 50), /volume plated/);
  assert.match(hint(0.5, 123 * 9 * 4 / 0.5), /transfer \+ diluent/);
  assert.match(hint(0.5, 123 * 5 / 0.5), /every/);
  assert.match(hint(0.5, 123 * 5000 / 0.5), /same tube/);
  assert.match(hint(0.5, 123 / 50 / 0.5), /reciprocal/);
  assert.match(hint(0.5, 123 * 50 * 0.5), /rather than multiplying/);
  assert.match(hint(0.5, 123 * 50 / 0.5 * 1000), /power of ten/);
});

test("a missing 0.1 mL volume is not reported as a power of ten", () => {
  assert.match(hint(0.1, 123 * 50), /volume plated/);
});

test("the volume hint is never given when 1 mL was plated", () => {
  assert.equal(hint(1, 9999999), null);
  assert.match(hint(1, 123 * 50 * 10000), /power of ten/);
});

test("an unrecognized answer gets no specific hint", () => {
  assert.equal(hint(0.5, 777), null);
});
