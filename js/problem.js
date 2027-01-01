/**
 * Problem generation. Builds a complete serial-dilution problem with:
 *   - 3 step dilution factors (a clean log series or a mixed one, per
 *     config.cleanLogProbability)
 *   - cumulative dilution per tube
 *   - exactly one countable plate (rejection-samples until satisfied)
 *   - realistic transfer/diluent volume pairs that exactly satisfy each factor
 */

import { config as appConfig, CLEAN_LABELS } from "./config.js";
import { pickWeighted, pickRandom, randInt } from "./utils.js";

const MAX_TRIES = 500;

/**
 * Return a problem with exactly one countable plate. Candidates that fail
 * are discarded and redrawn; the try limit guards against an instructor config that can never
 * produce a valid problem (then the last candidate is used).
 */
export function generateProblem(config = appConfig) {
  // Decide the kind once, outside the retry loop. Mixed candidates are
  // rejected more often than clean ones, so deciding again on each retry
  // would make clean problems more common than the config asks for.
  const cleanLog = Math.random() < config.cleanLogProbability;
  let p;
  for (let i = 0; i < MAX_TRIES; i++) {
    p = generateCandidate(config, cleanLog);
    if (p.valid) break;
  }
  if (!p.valid) {
    console.warn("generateProblem: no valid problem found; check config.js pools.");
  }
  delete p.valid;
  return p;
}

/** True if every step is 1/10 or 1/100. */
export function isCleanSeries(labels) {
  return labels.every(l => CLEAN_LABELS.includes(l));
}

function generateCandidate(config, cleanLog) {
  const [minCountable, maxCountable] = config.countableRange;

  const pickStep = cleanLog
    ? () => {
      const label = pickRandom(CLEAN_LABELS);
      return { label, factor: label === "1/10" ? 1 / 10 : 1 / 100 };
    }
    : () => pickWeighted(config.factorPool);
  const steps = [pickStep(), pickStep(), pickStep()];
  const stepFactors = steps.map(s => s.factor);
  const stepLabels = steps.map(s => s.label);

  // The mixed pool includes 1/10 and 1/100, so a mixed draw can come out
  // clean. Reject that unless the pool holds nothing else.
  const wrongKind = !cleanLog && isCleanSeries(stepLabels) &&
    !isCleanSeries(config.factorPool.map(f => f.label));

  const cumulative = [1];
  for (let i = 0; i < 3; i++) {
    cumulative.push(cumulative[cumulative.length - 1] * stepFactors[i]);
  }

  const countableTubeIdx = randInt(1, 3);
  const sharedVolume = pickWeighted(config.volumePool).value;
  const plateVolumes = [sharedVolume, sharedVolume, sharedVolume];
  const countableCount = randInt(minCountable, maxCountable);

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
    .map((c, i) => (c >= minCountable && c <= maxCountable) ? i : -1)
    .filter(i => i !== -1);

  const valid = !wrongKind && countablePlateIndices.length === 1 &&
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
