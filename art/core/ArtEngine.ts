export type ShoreAction =
  "approach" | "question" | "listen" | "withhold" | "reconsider";
export type ArtEvent = Readonly<{
  type: "visitor.action";
  action: ShoreAction;
  sequence: number;
  simulated: true;
  question?: string;
}>;
export type Point = Readonly<{ x: number; y: number }>;
export type ArtLayer =
  | "established"
  | "unresolved"
  | "relationship"
  | "flow"
  | "growth"
  | "orbital"
  | "fragment"
  | "trace"
  | "light";
export type Stroke = Readonly<{
  points: Point[];
  layer: ArtLayer;
  opacity: number;
}>;
export type ArtQuality = "high" | "balanced" | "low";
export type ThirdStructureParameters = Readonly<{
  affinity: number;
  uncertainty: number;
  tension: number;
  reciprocity: number;
  revisionDepth: number;
}>;
export type ArtScene = Readonly<{
  strokes: Stroke[];
  gaps: Point[];
  seed: string;
  eventCount: number;
  artVersion: string;
  eventHash: string;
  quality: ArtQuality;
  parameters: ThirdStructureParameters;
}>;

export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++)
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function validateEvents(events: readonly ArtEvent[]): boolean {
  return events.every(
    (event, index) =>
      event.type === "visitor.action" &&
      event.simulated === true &&
      event.sequence === index &&
      ["approach", "question", "listen", "withhold", "reconsider"].includes(
        event.action,
      ) &&
      (event.question === undefined ||
        (event.action === "question" &&
          typeof event.question === "string" &&
          event.question.length <= 280)),
  );
}
