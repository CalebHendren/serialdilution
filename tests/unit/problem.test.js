import test from "node:test";
import assert from "node:assert/strict";
import { buildConfig } from "../../js/config.js";
import { generateProblem, isCleanSeries } from "../../js/problem.js";
import { roundToSigFigs } from "../../js/format.js";

const { config } = buildConfig({});
const problems = Array.from({ length: 20000 }, () => generateProblem(config));

test("exactly one plate is countable, and it is the solution plate", () => {
  for (const p of problems) {
    const countable = p.counts.flatMap((c, i) => (c >= 30 && c <= 300 ? [i] : []));
    assert.deepEqual(countable, [p.solutionPlateIdx]);
  }
});

test("the answer follows from what the student sees", () => {
  for (const p of problems) {
    const s = p.solutionPlateIdx;
    const dilution = p.stepVolumes.slice(0, s + 1)
      .reduce((acc, v) => acc * v.transfer / (v.transfer + v.diluent), 1);
    const answer = Number((p.counts[s] / dilution / p.plateVolumes[s]).toPrecision(12));
    assert.equal(roundToSigFigs(answer, 3), roundToSigFigs(p.originalCfuPerMl, 3));
  }
});

test("cleanLogProbability is the share of clean problems", () => {
  const share = (cfg, n) =>
    Array.from({ length: n }, () => generateProblem(cfg)).filter(p => isCleanSeries(p.stepLabels)).length / n;
  const observed = problems.filter(p => isCleanSeries(p.stepLabels)).length / problems.length;
  // 0.02 is over 6 standard errors at n = 20,000.
  assert.ok(Math.abs(observed - 0.75) < 0.02, `observed ${observed}`);
  assert.equal(share(buildConfig({ cleanLogProbability: 0 }).config, 2000), 0);
  assert.equal(share(buildConfig({ cleanLogProbability: 1 }).config, 2000), 1);
});

test("a mixed pool of only clean factors still works", () => {
  const { config: c } = buildConfig({ cleanLogProbability: 0, factorPool: [{ label: "1/10", weight: 1 }] });
  assert.deepEqual(generateProblem(c).stepLabels, ["1/10", "1/10", "1/10"]);
});
