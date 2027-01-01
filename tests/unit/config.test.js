import test from "node:test";
import assert from "node:assert/strict";
import userConfig from "../../config.js";
import { buildConfig, DEFAULTS } from "../../js/config.js";
import { generateProblem } from "../../js/problem.js";

const generateMany = (cfg, n = 500) => Array.from({ length: n }, () => generateProblem(cfg));

test("the shipped config.js has no mistakes", () => {
  // Made-up volume pairs are a supported fallback, not a mistake.
  const { warnings } = buildConfig(userConfig);
  assert.deepEqual(warnings.filter(w => !w.includes("has no usable pair")), []);
});

test("an empty or missing config gives the defaults without warnings", () => {
  for (const user of [undefined, null, {}]) {
    const { config: c, warnings } = buildConfig(user);
    assert.deepEqual(warnings, []);
    assert.equal(c.attemptsAllowed, 3);
    assert.deepEqual(c.stepVolumes, DEFAULTS.stepVolumes);
  }
});

test("an explicit undefined falls back to the default", () => {
  assert.equal(buildConfig({ attemptsAllowed: undefined }).config.attemptsAllowed, 3);
});

test("unusable values are replaced and reported", () => {
  const bad = {
    attemptsAllowed: 0, toleranceFraction: -1, countableRange: [300, 30],
    cleanLogProbability: 2, defaultColorMode: "blue", showExactCounts: "yes",
    factorPool: [], volumePool: [{ value: -1, weight: 1 }], unitPool: "µL",
  };
  const { config: c, warnings } = buildConfig(bad);
  for (const key of Object.keys(bad)) {
    assert.ok(warnings.some(w => w.startsWith(key)), `no warning for ${key}`);
  }
  assert.equal(c.attemptsAllowed, 3);
  assert.deepEqual(c.countableRange, [30, 300]);
  generateMany(c);
});

test("defining step volumes for one unit keeps the other unit", () => {
  const { config: c } = buildConfig({ stepVolumes: { "µL": { "1/10": [[20, 180]] } } });
  assert.deepEqual(c.stepVolumes["µL"]["1/10"], [[20, 180]]);
  assert.deepEqual(c.stepVolumes["mL"], DEFAULTS.stepVolumes["mL"]);
  generateMany(c);
});

test("a factor without volume pairs gets correct ones", () => {
  const { config: c, warnings } = buildConfig({
    cleanLogProbability: 0,
    factorPool: [{ label: "1/4", weight: 1 }, { label: "1/1000", weight: 1 }],
  });
  assert.deepEqual(c.stepVolumes["µL"]["1/4"], [[100, 300]]);
  assert.deepEqual(c.stepVolumes["mL"]["1/4"], [[1, 3]]);
  assert.deepEqual(c.stepVolumes["µL"]["1/1000"], [[10, 9990]]);
  assert.equal(warnings.length, 4);
  for (const p of generateMany(c)) {
    p.stepVolumes.forEach((v, i) =>
      assert.ok(Math.abs(v.transfer / (v.transfer + v.diluent) - p.stepFactors[i]) < 1e-9));
  }
});

test("the label wins over a factor that disagrees with it", () => {
  const { config: c, warnings } = buildConfig({ factorPool: [{ factor: 1 / 4, label: "1/5", weight: 1 }] });
  assert.equal(c.factorPool[0].factor, 1 / 5);
  assert.equal(warnings.length, 1);
});

test("volume pairs that don't make the labeled dilution are dropped", () => {
  const { config: c } = buildConfig({ stepVolumes: { mL: { "1/10": [[1, 10], [1, 9]] } } });
  assert.deepEqual(c.stepVolumes["mL"]["1/10"], [[1, 9]]);
});

test("unit spellings are normalized", () => {
  const { config: c } = buildConfig({ unitPool: [{ value: "uL", weight: 1 }, { value: "\u03bcL", weight: 1 }] });
  assert.deepEqual(c.unitPool.map(u => u.value), ["µL", "µL"]);
});
