// One rule for every Starter game, so a learner can never get stuck: after this many
// wrong taps on the same question, the right answer starts to shine (hint.module.css).
export const MISSES_BEFORE_HINT = 2;

/** Status line shown while the right answer shines. */
export const HINT_TEXT = 'Tap the one that is shining. · แตะอันที่มีแสง';

/** Whether to show the hint after `misses` wrong taps. */
export function showsHint(misses: number): boolean {
  return misses >= MISSES_BEFORE_HINT;
}
