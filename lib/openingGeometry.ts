export type Point = { x: number; y: number; radius: number; opacity: number; phase: number };

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createAtmosphere(count = 34, seed = 1321): Point[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random() * 0.68,
    radius: 0.35 + random() * 1.15,
    opacity: 0.08 + random() * 0.28,
    phase: random() * Math.PI * 2,
  }));
}

export const OPENING_DESCRIPTION =
  "Two dark shores face one another across a wide atmospheric distance. A pale bridge begins from each side, but the center remains deliberately open.";
