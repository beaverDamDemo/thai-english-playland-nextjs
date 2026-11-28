'use client';

/** Window event the achievement popup listens for; `detail` is an array of achievement ids. */
export const ACHIEVEMENTS_EARNED_EVENT = 'playland-achievements-earned';

/** Announces newly earned achievements from an API response body (ignores anything else). */
export function announceAchievements(body: unknown): void {
  if (typeof window === 'undefined' || typeof body !== 'object' || body === null) return;
  const ids = (body as { newAchievements?: unknown }).newAchievements;
  if (!Array.isArray(ids)) return;
  const valid = ids.filter((id): id is string => typeof id === 'string');
  if (valid.length === 0) return;
  window.dispatchEvent(new CustomEvent<string[]>(ACHIEVEMENTS_EARNED_EVENT, { detail: valid }));
}

/** Reads a fetch response's JSON and announces any new achievements in it. */
export async function announceAchievementsFrom(response: Response): Promise<void> {
  try {
    announceAchievements(await response.json());
  } catch {
    // No JSON body: nothing to announce.
  }
}
