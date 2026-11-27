import {
  hashSeed,
  seededRandom,
  validateEvents,
  type ArtEvent,
  type ArtQuality,
  type ArtScene,
  type Point,
  type ShoreAction,
  type Stroke,
  type ThirdStructureParameters,
} from "../core/ArtEngine";

export const ART_VERSION = "other-shore-v2";
const fibonacci = [1, 1, 2, 3, 5, 8, 13] as const;
const qualityDensity: Record<ArtQuality, number> = {
  low: 0.48,
  balanced: 0.76,
  high: 1,
};
const point = (x: number, y: number): Point => ({
  x: +x.toFixed(4),
  y: +y.toFixed(4),
});
const count = (events: readonly ArtEvent[], action: ShoreAction) =>
  events.filter((event) => event.action === action).length;

export function thirdStructureParameters(
  events: readonly ArtEvent[],
): ThirdStructureParameters {
  const total = Math.max(1, events.length);
  return {
    affinity: Math.min(1, count(events, "approach") / total + 0.18),
    uncertainty: Math.min(
      1,
      count(events, "question") / total +
        count(events, "withhold") * 0.08 +
        0.22,
    ),
    tension: Math.min(
      1,
      count(events, "withhold") / total +
        count(events, "question") * 0.06 +
        0.16,
    ),
    reciprocity: Math.min(
      1,
      (count(events, "listen") + count(events, "approach")) / total,
    ),
    revisionDepth: Math.min(
      1,
      count(events, "reconsider") / Math.max(1, total / 2),
    ),
  };
}

function emergence(
  seed: number,
  side: -1 | 1,
  reach: number,
  density: number,
): Stroke[] {
  const random = seededRandom(seed);
  const strokes: Stroke[] = [];
  const x0 = side === -1 ? 0.045 : 0.955;
  const direction = -side;
  const origins = Math.max(2, Math.round(5 * density));
  const branches = Math.max(3, Math.round(10 * density));
  for (let origin = 0; origin < origins; origin++) {
    const centerY = 0.16 + (origin / Math.max(1, origins - 1)) * 0.68;
    const trunkX = x0 + direction * (0.08 + random() * 0.045);
    strokes.push({
      layer: side === -1 ? "established" : "unresolved",
      opacity: 0.76,
      points: [point(x0, centerY), point(trunkX, centerY)],
    });
    for (let branch = 0; branch < branches; branch++) {
      const offset = (branch - (branches - 1) / 2) * 0.018;
      const length = (0.1 + random() * 0.17) * reach;
      const bend = (random() - 0.5) * 0.065;
      strokes.push({
        layer: "growth",
        opacity: 0.24 + random() * 0.52,
        points: [
          point(trunkX, centerY),
          point(
            trunkX + direction * length * 0.45,
            centerY + offset * 0.5 + bend,
          ),
          point(trunkX + direction * length, centerY + offset + bend),
        ],
      });
    }
  }
  return strokes;
}

function flowField(
  seed: number,
  parameters: ThirdStructureParameters,
  density: number,
): Stroke[] {
  const random = seededRandom(seed ^ 0x41c64e6d);
  const strokes: Stroke[] = [];
  const trajectories = Math.max(5, Math.round(18 * density));
  for (let i = 0; i < trajectories; i++) {
    const side = i % 2 ? -1 : 1;
    const startX = side === -1 ? 0.08 : 0.92;
    const y = 0.1 + random() * 0.8;
    const reach = 0.19 + parameters.affinity * 0.14 + random() * 0.08;
    const points: Point[] = [];
    for (let step = 0; step < 6; step++) {
      const progress = step / 5;
      const curl =
        Math.sin((progress * 2 + y) * Math.PI) *
        (0.025 + parameters.tension * 0.035);
      points.push(
        point(
          startX - side * reach * progress,
          y + curl + (random() - 0.5) * 0.015,
        ),
      );
    }
    strokes.push({ layer: "flow", opacity: 0.12 + random() * 0.2, points });
  }
  return strokes;
}

function thirdStructure(
  seed: number,
  events: readonly ArtEvent[],
  parameters: ThirdStructureParameters,
): Stroke[] {
  const random = seededRandom(seed ^ 0x9e3779b9);
  const strokes: Stroke[] = [];
  const cells = Math.max(3, Math.min(13, events.length * 2 + 3));
  for (let i = 0; i < cells; i++) {
    const y = 0.2 + (i / Math.max(1, cells - 1)) * 0.6;
    const open = 0.025 + parameters.uncertainty * 0.07 + random() * 0.018;
    const pull = 0.035 + parameters.reciprocity * 0.055;
    strokes.push({
      layer: "relationship",
      opacity: 0.38 + parameters.reciprocity * 0.42,
      points: [
        point(0.5 - open - pull, y + parameters.tension * 0.025),
        point(0.5 - open, y - 0.035),
        point(0.5, y + 0.018),
        point(0.5 + open, y - 0.035),
        point(0.5 + open + pull, y + parameters.tension * 0.025),
      ],
    });
    if (i % 2 === 0)
      strokes.push({
        layer: "light",
        opacity: 0.25 + parameters.affinity * 0.45,
        points: [
          point(0.5 - open, y - 0.035),
          point(0.5, y + 0.018),
          point(0.5 + open, y - 0.035),
        ],
      });
  }
  events.forEach((event, index) => {
    if (event.action === "reconsider") {
      const y = 0.23 + (index % 7) * 0.085;
      strokes.push({
        layer: "trace",
        opacity: 0.12 + parameters.revisionDepth * 0.22,
        points: [point(0.36, y), point(0.5, y - 0.06), point(0.64, y)],
      });
    }
  });
  return strokes;
}

function orbitals(
  seed: number,
  parameters: ThirdStructureParameters,
  density: number,
): Stroke[] {
  const random = seededRandom(seed ^ 0x7f4a7c15);
  const strokes: Stroke[] = [];
  const count = Math.max(2, Math.round(7 * density));
  for (let ring = 0; ring < count; ring++) {
    const radiusX = 0.07 + ring * 0.018;
    const radiusY = 0.1 + ring * 0.026 + parameters.uncertainty * 0.04;
    const start = -Math.PI * (0.84 - random() * 0.18);
    const end = Math.PI * (0.65 + random() * 0.17);
    const points: Point[] = [];
    for (let step = 0; step < 18; step++) {
      const angle = start + (end - start) * (step / 17);
      points.push(
        point(0.5 + Math.cos(angle) * radiusX, 0.5 + Math.sin(angle) * radiusY),
      );
    }
    strokes.push({ layer: "orbital", opacity: 0.1 + ring * 0.025, points });
  }
  return strokes;
}

function fragments(seed: number, density: number): Stroke[] {
  const random = seededRandom(seed ^ 0x85ebca6b);
  const amount = Math.max(4, Math.round(13 * density));
  return Array.from({ length: amount }, (_, index) => {
    const ratio = fibonacci[index % fibonacci.length] / 233;
    const x = 0.24 + random() * 0.52;
    const y = 0.12 + random() * 0.76;
    const angle = random() * Math.PI;
    return {
      layer: "fragment" as const,
      opacity: 0.14 + random() * 0.24,
      points: [
        point(x, y),
        point(x + Math.cos(angle) * ratio, y + Math.sin(angle) * ratio),
      ],
    };
  });
}

function compositionPass(strokes: Stroke[], quality: ArtQuality): Stroke[] {
  const limit = quality === "high" ? 240 : quality === "balanced" ? 170 : 95;
  const centerLimit = quality === "low" ? 34 : 58;
  let centerCount = 0;
  return strokes
    .filter((stroke) => {
      const center = stroke.points.some(
        (item) => item.x > 0.38 && item.x < 0.62,
      );
      if (
        center &&
        ++centerCount > centerLimit &&
        stroke.layer !== "relationship" &&
        stroke.layer !== "light"
      )
        return false;
      return true;
    })
    .slice(0, limit);
}

export function generateScene(
  seed: string,
  events: readonly ArtEvent[],
  options: { quality?: ArtQuality; artVersion?: string } = {},
): ArtScene {
  if (!validateEvents(events)) throw new Error("Invalid art event history");
  const quality = options.quality ?? "balanced";
  const artVersion = options.artVersion ?? ART_VERSION;
  if (artVersion !== ART_VERSION) throw new Error("Unsupported art version");
  const density = qualityDensity[quality];
  const parameters = thirdStructureParameters(events);
  const eventHash = hashSeed(JSON.stringify(events))
    .toString(16)
    .padStart(8, "0");
  const combinedSeed = `${seed}:${eventHash}:${artVersion}`;
  const hashed = hashSeed(combinedSeed);
  const gap = Math.max(
    0.12,
    Math.min(
      0.36,
      0.31 - parameters.affinity * 0.12 + parameters.tension * 0.09,
    ),
  );
  const strokes = compositionPass(
    [
      ...flowField(hashed, parameters, density),
      ...emergence(hashed, -1, 1 - gap * 0.65, density),
      ...emergence(hashed ^ 0x7f4a7c15, 1, 1 - gap * 0.65, density),
      ...orbitals(hashed, parameters, density),
      ...thirdStructure(hashed, events, parameters),
      ...fragments(hashed, density),
    ],
    quality,
  );
  return {
    strokes,
    gaps: [point(0.5 - gap / 2, 0.5), point(0.5 + gap / 2, 0.5)],
    seed: combinedSeed,
    eventCount: events.length,
    artVersion,
    eventHash,
    quality,
    parameters,
  };
}

export function renderGalleryFrame(
  seed: string,
  events: readonly ArtEvent[],
  artVersion = ART_VERSION,
): ArtScene {
  return generateScene(seed, events, { quality: "balanced", artVersion });
}
