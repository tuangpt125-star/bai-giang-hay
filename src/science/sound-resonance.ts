// Teaching model: a rigid piston closes one end; a separate speaker excites the open end.
export const MAX_CM = 66;
export const MIN_CM = 2;
export const SPEED = 343;
export const END_CORRECTION_CM = 1.2;
export const F_ERROR_HZ = 1;
export const SCALE_ERROR_CM = .05;
export const peakLengthCm = (f: number, n: number) => (2 * n - 1) * SPEED * 100 / (4 * f) - END_CORRECTION_CM;

export function relativeSound(f: number, cm: number) {
  const phase = 2 * Math.PI * f * (cm + END_CORRECTION_CM) / (SPEED * 100);
  const detuning = Math.cos(phase);
  return .08 + .92 / (1 + (detuning / .10) ** 2);
}
export function nearPeak(f: number, cm: number, n: number) {
  return Math.abs(peakLengthCm(f, n) - cm) <= .8;
}
export type Reading = { l1: number; l2: number };

export function summarize(f: number, trials: readonly Reading[]) {
  if (trials.length !== 3) return undefined;
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const l1 = mean(trials.map(t => t.l1));
  const l2 = mean(trials.map(t => t.l2));
  const u1 = mean(trials.map(t => Math.abs(l1 - t.l1))) + SCALE_ERROR_CM;
  const u2 = mean(trials.map(t => Math.abs(l2 - t.l2))) + SCALE_ERROR_CM;
  const dCm = l2 - l1;
  if (dCm <= 0) return undefined;
  const v = 2 * (dCm / 100) * f;
  const u = v * ((u1 + u2) / dCm + F_ERROR_HZ / f);
  return { l1, l2, u1, u2, dCm, wavelength: 2 * dCm, v, u };
}
