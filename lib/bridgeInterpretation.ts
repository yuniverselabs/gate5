import { EVIDENCE_GATES, GATE_COUNT, type BridgeSession, type ResponseChoice } from "@/lib/evidenceGates";

export type Recommendation =
  | "pause-investigate"
  | "conditional-movement"
  | "earned-movement"
  | "controlled-trial"
  | "remain-cautious";

export type PreservedCondition = {
  stageId: number;
  source: "gate" | "visitor";
  text: string;
};

export type SessionInterpretation = {
  completion: number;
  structuralIntegrity: number;
  movementThreshold: number | null;
  recommendation: Recommendation;
  preservedConditions: PreservedCondition[];
  summary: string;
};

export const RESPONSE_LABELS: Record<ResponseChoice, string> = {
  trial: "Stay in trial",
  accelerate: "Move forward",
  pause: "Pause here",
  more: "More evidence",
};

export const RECOMMENDATION_CONTENT: Record<Recommendation, { label: string; description: string }> = {
  "pause-investigate": {
    label: "Pause and investigate",
    description: "Multiple gates remain closed. The crossing should pause while the unresolved risks are examined and the conditions for reconsideration remain visible.",
  },
  "conditional-movement": {
    label: "Conditional movement",
    description: "Movement became acceptable before all later safeguards were demonstrated. Continued movement therefore depends on the remaining conditions being preserved and independently verified.",
  },
  "earned-movement": {
    label: "Earned movement",
    description: "Movement became acceptable only after later safeguards were established. Continued movement remains dependent on those protections remaining intact.",
  },
  "controlled-trial": {
    label: "Continue controlled trial",
    description: "The evidence supports continued learning under constrained conditions, but the crossing has not yet earned broad movement.",
  },
  "remain-cautious": {
    label: "Remain cautious",
    description: "The evidence produced a mixed threshold. Continued observation and clearly preserved safeguards remain appropriate before the crossing expands.",
  },
};

function recommendationFor(choices: Array<ResponseChoice | null>, movementThreshold: number | null): Recommendation {
  const count = (choice: ResponseChoice) => choices.filter((value) => value === choice).length;
  if (count("pause") >= 2) return "pause-investigate";
  if (movementThreshold !== null && movementThreshold <= 3 && count("pause") === 0) return "conditional-movement";
  if (movementThreshold !== null && movementThreshold >= 4) return "earned-movement";
  if (count("more") >= 2 || count("trial") >= 3) return "controlled-trial";
  return "remain-cautious";
}

export function interpretSession(session: Pick<BridgeSession, "responses">): SessionInterpretation {
  const answered = session.responses.filter((response) => response.choice !== null);
  const completion = answered.length / GATE_COUNT;
  const movementIndex = session.responses.findIndex((response) => response.choice === "accelerate");
  const movementThreshold = movementIndex === -1 ? null : movementIndex + 1;
  const preservedConditions: PreservedCondition[] = [];

  for (const response of answered) {
    const gate = EVIDENCE_GATES.find((candidate) => candidate.id === response.stageId);
    if (gate) preservedConditions.push({ stageId: response.stageId, source: "gate", text: gate.condition });
    if (response.note.trim()) preservedConditions.push({ stageId: response.stageId, source: "visitor", text: response.note.trim() });
  }

  const articulatedGates = new Set(
    preservedConditions.filter((condition) => condition.source === "visitor").map((condition) => condition.stageId),
  ).size;
  // Coherence reflects consideration and articulated safeguards, never willingness to advance.
  const structuralIntegrity = Math.min(1, completion * 0.85 + (articulatedGates / GATE_COUNT) * 0.15);
  const recommendation = recommendationFor(session.responses.map((response) => response.choice), movementThreshold);
  const content = RECOMMENDATION_CONTENT[recommendation];

  return {
    completion,
    structuralIntegrity,
    movementThreshold,
    recommendation,
    preservedConditions,
    summary: content.description,
  };
}

export function gateName(stageId: number) {
  return ["One", "Two", "Three", "Four", "Five"][stageId - 1] ?? String(stageId);
}

export function buildInterpretationNarrative(session: Pick<BridgeSession, "responses">, interpretation: SessionInterpretation) {
  const counts = session.responses.reduce<Record<string, number>>((result, response) => {
    const key = response.choice ?? "unanswered";
    result[key] = (result[key] ?? 0) + 1;
    return result;
  }, {});
  const structures = [
    counts.trial ? `${counts.trial} supported trial span${counts.trial === 1 ? "" : "s"}` : "",
    counts.accelerate ? `${counts.accelerate} forward span${counts.accelerate === 1 ? "" : "s"}` : "",
    counts.more ? `${counts.more} unresolved evidence structure${counts.more === 1 ? "" : "s"}` : "",
    counts.pause ? `${counts.pause} intentional boundar${counts.pause === 1 ? "y" : "ies"}` : "",
  ].filter(Boolean).join(", ");
  const threshold = interpretation.movementThreshold === null ? "not reached" : `Gate ${gateName(interpretation.movementThreshold)}`;
  return `All five gates have been considered. The crossing contains ${structures}. The recommended path is ${RECOMMENDATION_CONTENT[interpretation.recommendation].label}. The earliest movement threshold was ${threshold}.`;
}
