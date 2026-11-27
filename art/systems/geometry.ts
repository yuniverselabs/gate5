import { hashSeed, seededRandom, validateEvents, type ArtEvent, type ArtScene, type Point, type Stroke } from "../core/ArtEngine";

const point = (x: number, y: number): Point => ({ x: +x.toFixed(4), y: +y.toFixed(4) });

/** Constrained branching: growth begins at the two shores and bends within each field. */
function emergence(seed: number, side: -1 | 1, reach: number): Stroke[] {
  const random = seededRandom(seed);
  const strokes: Stroke[] = [];
  const layer = side === -1 ? "established" : "unresolved";
  const x0 = side === -1 ? 0.045 : 0.955;
  const direction = -side;
  for (let origin = 0; origin < 3; origin++) {
    const centerY = 0.24 + origin * 0.25;
    const trunkX = x0 + direction * (0.09 + random() * 0.035);
    strokes.push({ layer, opacity: 0.78, points: [point(x0, centerY), point(trunkX, centerY)] });
    for (let branch = 0; branch < 7; branch++) {
      const offset = (branch - 3) * 0.028;
      const length = (0.11 + random() * 0.15) * reach;
      const bend = (random() - 0.5) * 0.075;
      strokes.push({
        layer, opacity: 0.3 + random() * 0.55,
        points: [point(trunkX, centerY), point(trunkX + direction * length * 0.45, centerY + offset * 0.48 + bend), point(trunkX + direction * length, centerY + offset + bend)],
      });
    }
  }
  return strokes;
}

/** Tension changes the separation and curvature without assigning a moral value. */
function tension(events: readonly ArtEvent[]) {
  const count = (action: ArtEvent["action"]) => events.filter((event) => event.action === action).length;
  return {
    gap: Math.max(0.12, Math.min(0.38, 0.32 - count("approach") * 0.045 + count("withhold") * 0.035)),
    curvature: 0.025 + count("question") * 0.025 + count("withhold") * 0.014,
  };
}

/** Resonance creates a separate middle geometry; neither shore owns its branches. */
function resonance(seed: number, events: readonly ArtEvent[], curvature: number): Stroke[] {
  const random = seededRandom(seed ^ 0x9e3779b9);
  const strokes: Stroke[] = [];
  events.forEach((event, index) => {
    const y = 0.25 + (index % 7) * 0.078;
    const spread = 0.035 + random() * 0.06 + (event.question ? (hashSeed(event.question) % 17) / 1000 : 0);
    const direction = event.action === "withhold" ? -1 : 1;
    strokes.push({
      layer: event.action === "reconsider" ? "trace" : "relationship",
      opacity: event.action === "reconsider" ? 0.25 : 0.48 + random() * 0.36,
      points: [point(0.5 - spread, y + curvature * direction), point(0.5, y - curvature * direction), point(0.5 + spread, y + curvature * direction)],
    });
    if (event.action === "listen" || event.action === "question") {
      strokes.push({ layer: "relationship", opacity: 0.35, points: [point(0.5, y - curvature * direction), point(0.5 + (random() - 0.5) * 0.12, y - 0.08)] });
    }
  });
  return strokes;
}

export function generateScene(seed: string, events: readonly ArtEvent[]): ArtScene {
  if (!validateEvents(events)) throw new Error("Invalid art event history");
  const state = tension(events);
  const h = hashSeed(seed);
  const reach = 1 - state.gap * 0.7;
  const strokes = [...emergence(h, -1, reach), ...emergence(h ^ 0x7f4a7c15, 1, reach), ...resonance(h, events, state.curvature)];
  const gaps = [point(0.5 - state.gap / 2, 0.5), point(0.5 + state.gap / 2, 0.5)];
  return { strokes, gaps, seed, eventCount: events.length };
}
