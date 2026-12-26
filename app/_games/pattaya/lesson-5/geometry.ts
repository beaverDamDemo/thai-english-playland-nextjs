// Shared layout of the tank arena, used by the game logic (page.tsx) and the
// scenery (scenery.tsx). X values are % of arena WIDTH, Y values % of arena HEIGHT.

export const MIN_DIST = 800; // metres
export const MAX_DIST = 1800; // metres

export const HORIZON_PCT = 46; // where the sea meets the sky
export const SHORE_PCT = 50; // where the beach meets the sea; land is below
export const GROUND_PCT = 68; // where the tracks of a tank at DIST_REF sit

// Tank apparent width at reference distance (% of arena width)
const TANK_W_REF = 20; // % at 800 m: big enough to see and hit on a phone
const SCENERY_W_REF = 11; // bushes and bunkers stay smaller, so the tank stands out
const DIST_REF = 800;

/** Apparent tank width (% of arena width): halves when the distance doubles. */
export function tankWidthPct(dist: number): number {
  return (TANK_W_REF * DIST_REF) / dist;
}

/**
 * Where something on the ground at `dist` metres touches it (% of arena height).
 * On flat ground further things sit closer to the horizon, by the same
 * 1/distance law as their size: 800 m → GROUND_PCT, 1800 m → ~56%.
 */
export function groundPct(dist: number): number {
  return HORIZON_PCT + ((GROUND_PCT - HORIZON_PCT) * DIST_REF) / dist;
}

/** Same perspective for the things standing on the field. */
export function sceneryWidthPct(dist: number): number {
  return (SCENERY_W_REF * DIST_REF) / dist;
}
