import type { BridgeSession, ResponseChoice, StageResponse } from "@/lib/evidenceGates";
import { createSeed, createSeededRandom, randomBetween } from "@/lib/seededRandom";

export type Point = { x: number; y: number };
export type BridgeViewport = "mobile" | "wide";
export type SpanState = ResponseChoice | "unanswered";

export type BridgeSupport = {
  position: Point;
  footX: number;
  height: number;
  width: number;
  opacity: number;
  temporary: boolean;
};

export type BridgeLight = {
  position: Point;
  radius: number;
  intensity: number;
  phase: number;
  travels: boolean;
};

export type BridgeParticle = {
  position: Point;
  driftX: number;
  driftY: number;
  size: number;
  opacity: number;
  phase: number;
};

export type BridgeDeckSegment = { start: Point; end: Point; opacity: number };

export type BridgeSpanGeometry = {
  stageId: number;
  start: Point;
  end: Point;
  response: SpanState;
  deckThickness: number;
  deckSegments: BridgeDeckSegment[];
  supports: BridgeSupport[];
  lights: BridgeLight[];
  noteLights: BridgeLight[];
  particles: BridgeParticle[];
  loadBearing: boolean;
  gap: { startX: number; endX: number } | null;
};

export type BridgeSceneGeometry = {
  sessionId: string;
  viewport: BridgeViewport;
  deckY: number;
  spans: BridgeSpanGeometry[];
  reachesFarShore: boolean;
  reducedMotion: boolean;
};

const SPAN_WEIGHTS = [5, 8, 8, 13, 13] as const;
const CROSSING_START = 0.135;
const CROSSING_END = 0.865;

function noteLightCount(note: string) {
  const length = note.trim().length;
  if (length === 0) return 0;
  if (length <= 40) return 1;
  if (length <= 100) return 2;
  if (length <= 200) return 3;
  return 5;
}

function createLights(
  random: () => number,
  count: number,
  startX: number,
  endX: number,
  deckY: number,
  travels: boolean,
): BridgeLight[] {
  return Array.from({ length: count }, (_, index) => ({
    position: {
      x: startX + ((index + 1) / (count + 1)) * (endX - startX),
      y: deckY - randomBetween(random, 0.005, 0.014),
    },
    radius: randomBetween(random, 0.0025, 0.0045),
    intensity: randomBetween(random, 0.48, 0.82),
    phase: random() * Math.PI * 2,
    travels,
  }));
}

function createParticles(random: () => number, count: number, startX: number, endX: number, deckY: number) {
  return Array.from({ length: count }, () => ({
    position: {
      x: randomBetween(random, startX, endX),
      y: deckY + randomBetween(random, -0.09, 0.11),
    },
    driftX: randomBetween(random, -0.004, 0.004),
    driftY: randomBetween(random, -0.005, 0.002),
    size: randomBetween(random, 0.0008, 0.0022),
    opacity: randomBetween(random, 0.12, 0.36),
    phase: random() * Math.PI * 2,
  }));
}

function createSupports(
  random: () => number,
  count: number,
  startX: number,
  endX: number,
  deckY: number,
  temporary: boolean,
): BridgeSupport[] {
  return Array.from({ length: count }, (_, index) => {
    const x = startX + ((index + 1) / (count + 1)) * (endX - startX);
    return {
      position: { x, y: deckY },
      footX: x + randomBetween(random, -0.009, 0.009),
      height: randomBetween(random, 0.15, 0.23),
      width: temporary ? 0.0022 : 0.003,
      opacity: temporary ? 0.42 : 0.58,
      temporary,
    };
  });
}

function generateSpan(
  sessionId: string,
  response: StageResponse,
  startX: number,
  endX: number,
  deckY: number,
  viewport: BridgeViewport,
): BridgeSpanGeometry {
  const state: SpanState = response.choice ?? "unanswered";
  const random = createSeededRandom(createSeed(sessionId, response.stageId, state));
  const mobileFactor = viewport === "mobile" ? 0.72 : 1;
  const base = {
    stageId: response.stageId,
    start: { x: startX, y: deckY },
    end: { x: endX, y: deckY },
    response: state,
    noteLights: createLights(
      createSeededRandom(createSeed(sessionId, response.stageId, response.note)),
      noteLightCount(response.note),
      startX,
      endX,
      deckY + 0.035,
      false,
    ),
  };

  if (state === "trial") {
    return {
      ...base,
      deckThickness: 0.012,
      deckSegments: [{ start: base.start, end: base.end, opacity: 0.86 }],
      supports: createSupports(random, Math.max(2, Math.round(4 * mobileFactor)), startX, endX, deckY, true),
      lights: createLights(random, 2, startX, endX, deckY, false),
      particles: createParticles(random, Math.round(4 * mobileFactor), startX, endX, deckY),
      loadBearing: true,
      gap: null,
    };
  }

  if (state === "accelerate") {
    return {
      ...base,
      deckThickness: 0.008,
      deckSegments: [{ start: base.start, end: base.end, opacity: 0.76 }],
      supports: createSupports(random, Math.max(1, Math.round(2 * mobileFactor)), startX, endX, deckY, false),
      lights: createLights(random, 3, startX, endX, deckY, true),
      particles: createParticles(random, Math.round(3 * mobileFactor), startX, endX, deckY),
      loadBearing: true,
      gap: null,
    };
  }

  if (state === "pause") {
    const center = (startX + endX) / 2;
    const halfGap = Math.min((endX - startX) * 0.17, 0.019);
    const gap = { startX: center - halfGap, endX: center + halfGap };
    return {
      ...base,
      deckThickness: 0.01,
      deckSegments: [
        { start: base.start, end: { x: gap.startX, y: deckY }, opacity: 0.82 },
        { start: { x: gap.endX, y: deckY }, end: base.end, opacity: 0.82 },
      ],
      supports: [
        ...createSupports(random, 1, startX, gap.startX, deckY, false),
        ...createSupports(random, 1, gap.endX, endX, deckY, false),
      ],
      lights: createLights(random, 2, gap.startX, gap.endX, deckY, false),
      particles: createParticles(random, Math.round(4 * mobileFactor), gap.startX, gap.endX, deckY),
      loadBearing: true,
      gap,
    };
  }

  if (state === "more") {
    return {
      ...base,
      deckThickness: 0.004,
      deckSegments: [{ start: base.start, end: base.end, opacity: 0.3 }],
      supports: createSupports(random, Math.max(1, Math.round(2 * mobileFactor)), startX, endX, deckY, true)
        .map((support) => ({ ...support, opacity: 0.2 })),
      lights: createLights(random, 2, startX, endX, deckY, false),
      particles: createParticles(random, Math.round(9 * mobileFactor), startX, endX, deckY),
      loadBearing: false,
      gap: null,
    };
  }

  return {
    ...base,
    deckThickness: 0.002,
    deckSegments: [{ start: base.start, end: base.end, opacity: 0.1 }],
    supports: [],
    lights: [],
    noteLights: [],
    particles: createParticles(random, Math.round(2 * mobileFactor), startX, endX, deckY),
    loadBearing: false,
    gap: null,
  };
}

export function generateBridgeGeometry(
  session: Pick<BridgeSession, "id" | "responses">,
  options: { viewport?: BridgeViewport; reducedMotion?: boolean } = {},
): BridgeSceneGeometry {
  const viewport = options.viewport ?? "wide";
  const deckY = viewport === "mobile" ? 0.49 : 0.525;
  const totalWeight = SPAN_WEIGHTS.reduce((total, weight) => total + weight, 0);
  let cursor = CROSSING_START;

  const spans = session.responses.map((response, index) => {
    const width = ((CROSSING_END - CROSSING_START) * SPAN_WEIGHTS[index]) / totalWeight;
    const startX = cursor;
    cursor += width;
    return generateSpan(session.id, response, startX, cursor, deckY, viewport);
  });

  return {
    sessionId: session.id,
    viewport,
    deckY,
    spans,
    reachesFarShore: spans.every((span) => span.loadBearing && span.gap === null),
    reducedMotion: options.reducedMotion ?? false,
  };
}

const RESPONSE_DESCRIPTIONS: Record<SpanState, string> = {
  trial: "a narrow span with closely spaced temporary supports",
  accelerate: "an open, continuous span with traveling architectural light",
  pause: "an intentional opening held by engineered terminal edges",
  more: "a translucent, non-load-bearing framework awaiting evidence",
  unanswered: "a faint alignment that remains only a possibility",
};

export function describeBridgeGeometry(geometry: BridgeSceneGeometry) {
  const considered = geometry.spans.filter((span) => span.response !== "unanswered").length;
  const sections = geometry.spans
    .map((span) => `Gate ${span.stageId} forms ${RESPONSE_DESCRIPTIONS[span.response]}.`)
    .join(" ");
  const continuity = geometry.reachesFarShore
    ? "The crossing currently forms a continuous load-bearing path to the far shore."
    : "The crossing does not currently form a continuous load-bearing path to the far shore.";

  return `${considered} of five gates have been considered. ${sections} ${continuity}`;
}
