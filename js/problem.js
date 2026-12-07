/**
 * Problem generation. Builds a complete serial-dilution problem with:
 *   - 3 step dilution factors (clean log series 75% of the time, mixed otherwise)
 *   - cumulative dilution per tube
 *   - exactly one countable plate (rejection-samples until satisfied)
 *   - realistic transfer/diluent volume pairs that exactly satisfy each factor
 */

import { config, MIN_COUNTABLE, MAX_COUNTABLE } from "./config.js";
import { pickWeighted, pickRandom, randInt } from "./utils.js";

const MAX_TRIES = 500;

/**
 * Return a problem with exactly one countable plate. Candidates that fail
 * are discarded. With the default config almost every candidate passes;
 * the try limit only guards against an instructor config that can never
 * produce a valid problem (then the last candidate is used).
 */
export function generateProblem() {
  let p;
  for (let i = 0; i < MAX_TRIES; i++) {
    p = generateCandidate();
    if (p.valid) break;
  }
  if (!p.valid) {
    console.warn("generateProblem: no valid problem found; check config.js pools.");
  }
  delete p.valid;
  return p;
}

function generateCandidate() {
  const cleanLog = Math.random() < config.cleanLogProbability;
  const stepFactors = [];
  const stepLabels = [];

  if (cleanLog) {
    for (let i = 0; i < 3; i++) {
      if (Math.random() < 0.5) {
        stepFactors.push(1 / 10);
        stepLabels.push("1/10");
      } else {
        stepFactors.push(1 / 100);
        stepLabels.push("1/100");
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const pick = pickWeighted(config.factorPool);
      stepFactors.push(pick.factor);
      stepLabels.push(pick.label);
    }
  }

  const cumulative = [1];
  for (let i = 0; i < 3; i++) {
    cumulative.push(cumulative[cumulative.length - 1] * stepFactors[i]);
  }

  const countableTubeIdx = randInt(1, 3);
  const sharedVolume = pickWeighted(config.volumePool).value;
  const plateVolumes = [sharedVolume, sharedVolume, sharedVolume];
  const countableCount = randInt(MIN_COUNTABLE, MAX_COUNTABLE);

  // Derive the answer from the integer colony count on the countable
  // plate. Do NOT round it here: the counts below are computed from this
  // value, and the student computes the answer from those counts. A
  // value rounded first can give a count that leads back to a different
  // 3-sig-fig answer (e.g. 19,700 in feedback vs 19,800 in the solution).
  // toPrecision(12) only removes float noise.
  const cVol = plateVolumes[countableTubeIdx - 1];
  const originalCfuPerMl = parseFloat(
    (countableCount / (cumulative[countableTubeIdx] * cVol)).toPrecision(12),
  );

  const computeCount = (tubeIdx, vol) =>
    originalCfuPerMl * cumulative[tubeIdx] * vol;

  let counts = [
    computeCount(1, plateVolumes[0]),
    computeCount(2, plateVolumes[1]),
    computeCount(3, plateVolumes[2]),
  ];
  counts = counts.map(c => Math.round(c));

  const countablePlateIndices = counts
    .map((c, i) => (c >= MIN_COUNTABLE && c <= MAX_COUNTABLE) ? i : -1)
    .filter(i => i !== -1);

  const valid = countablePlateIndices.length === 1 &&
    countablePlateIndices[0] === countableTubeIdx - 1;

  const stepUnit = pickWeighted(config.unitPool).value;
  const stepVolumes = stepLabels.map(lbl => {
    const pool = config.stepVolumes[stepUnit][lbl];
    const [transfer, diluent] = pickRandom(pool);
    return { transfer, diluent, unit: stepUnit };
  });

  const solutionPlateIdx = countableTubeIdx - 1;

  return {
    stepFactors,
    stepLabels,
    stepVolumes,
    cumulative,
    plateVolumes,
    counts,
    solutionPlateIdx,
    originalCfuPerMl,
    valid,
  };
}
