// Timing of the draw animation, in ms. Pure, so it can be unit-tested.

/** Digits travelled while a wheel brakes. */
export const TRAVEL = 12;
/** Digits per second at full speed. */
export const SPEED = 26;
export const BRAKE_MS = ((2 * TRAVEL) / SPEED) * 1000;

/** From the tap on "Gerar" to the first wheel locking. */
export const FIRST_LAND_MS = 1400;
/** Between numbers of the same game. */
export const NUMBER_STAGGER_MS = 140;
/** Between the tens and the units wheel of one number. */
export const UNIT_DELAY_MS = 70;

const GAME_PAUSE_MS = 400;
const ROW_MS = NUMBER_STAGGER_MS * 5 + UNIT_DELAY_MS;
/** Ceiling for the last lock: with many games, the stagger shrinks to fit. */
const MAX_SPIN_MS = 8000;
/** Lets the last wheel settle and flash before the UI unlocks. */
const TAIL_MS = 500;

export const REDUCED_FADE_MS = 240;

/** Offset between the starts of consecutive games. */
export function gameStagger(games: number): number {
  if (games < 2) return 0;
  return Math.min(ROW_MS + GAME_PAUSE_MS, (MAX_SPIN_MS - FIRST_LAND_MS - ROW_MS) / (games - 1));
}

/**
 * When the first wheel locks, counted from the moment the numbers arrive.
 * Time already spent waiting is discounted, but a full brake always fits.
 */
export function firstLand(waitedMs: number): number {
  return Math.max(FIRST_LAND_MS - waitedMs, BRAKE_MS);
}

/** From the numbers' arrival until the UI unlocks. */
export function spinDuration(games: number, first: number, reducedMotion: boolean): number {
  if (reducedMotion) return REDUCED_FADE_MS + 20;
  return first + gameStagger(games) * (games - 1) + ROW_MS + TAIL_MS;
}
