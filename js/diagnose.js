/**
 * Recognizes common wrong answers so the feedback can point at the
 * likely slip without giving the answer away.
 */

import { roundToSigFigs } from "./format.js";

/** Same rule for grading and for matching known mistakes. */
export function matches(value, target, tolerance) {
  const t = roundToSigFigs(target, 3);
  return Math.abs(roundToSigFigs(value, 3) - t) / t <= tolerance;
}

/**
 * Return a hint for a wrong `answer`, or null if it fits no known mistake.
 * Specific mistakes come before the general "power of ten" one: leaving
 * out a 0.1 mL plated volume, for example, is also exactly ten-fold.
 */
export function diagnose(problem, answer, tolerance) {
  const { originalCfuPerMl: target, solutionPlateIdx: s, stepFactors, stepVolumes, cumulative, plateVolumes } = problem;
  const volume = plateVolumes[s];
  const dilution = cumulative[s + 1];
  // What the student gets by using `d` in place of the right total dilution.
  const withDilution = (d) => target * dilution / d;

  const ratioDilution = stepVolumes
    .slice(0, s + 1)
    .reduce((acc, v) => acc * v.transfer / v.diluent, 1);
  const otherTubes = [1, 2, 3].filter(t => t !== s + 1);

  const mistakes = [
    [[target * volume],
      "Check that you divided by the <em>volume plated</em>."],
    [[withDilution(ratioDilution)],
      "Check your dilution factors: divide the transfer volume by the <em>total</em> volume (transfer + diluent), not by the diluent alone."],
    [[withDilution(stepFactors[s])],
      "Check your total dilution: it is the product of <em>every</em> step up to that tube, not just the last one."],
    [otherTubes.map(t => withDilution(cumulative[t])),
      "Check that your total dilution belongs to the same tube as the plate you counted."],
    [[target * dilution * dilution],
      "Check the direction of your dilution: multiply by the <em>reciprocal</em> of the total dilution. The original sample is more concentrated than the dilutions."],
    [[target * volume * volume],
      "Check what you did with the volume plated: divide by it rather than multiplying."],
  ];

  for (const [values, hint] of mistakes) {
    // A "mistake" that lands on the right answer (1 mL plated) is not one.
    if (values.some(v => !matches(v, target, tolerance) && matches(answer, v, tolerance))) {
      return hint;
    }
  }

  const power = Math.round(Math.log10(answer / target));
  if (power !== 0 && matches(answer, target * 10 ** power, tolerance)) {
    return "You are off by a power of ten. Recheck your zeros or your exponent.";
  }
  return null;
}
