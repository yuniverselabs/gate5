import { EVIDENCE_GATES, type BridgeSession } from "@/lib/evidenceGates";
import { gateName, RECOMMENDATION_CONTENT, RESPONSE_LABELS, type SessionInterpretation } from "@/lib/bridgeInterpretation";

export const CLOSING_PRINCIPLE = "Movement should increase only as evidence, accountability, and public agency increase.";

export function generateDecisionBrief(session: Pick<BridgeSession, "responses">, interpretation: SessionInterpretation) {
  const recommendation = RECOMMENDATION_CONTENT[interpretation.recommendation];
  const threshold = interpretation.movementThreshold === null
    ? "Not reached"
    : `Gate ${gateName(interpretation.movementThreshold)}`;
  const responses = EVIDENCE_GATES.map((gate, index) => {
    const response = session.responses[index];
    const label = response?.choice ? RESPONSE_LABELS[response.choice] : "Not answered";
    const note = response?.note.trim() ? `\n   Your condition: ${response.note.trim()}` : "";
    return `${gate.id}. ${gate.title}\n   Response: ${label}\n   Condition: ${gate.condition}${note}`;
  }).join("\n\n");
  const conditions = interpretation.preservedConditions.map((condition) => `- ${condition.text}`).join("\n");

  return `THE SPAN BETWEEN\nGATE FIVE\n\nSESSION BRIEF\n\nRecommended path: ${recommendation.label}\n\nEarliest movement threshold:\n${threshold}\n\n${recommendation.description}\n\nGATE RESPONSES\n\n${responses}\n\nCONDITIONS THAT MUST REMAIN TRUE\n\n${conditions}\n\nPRINCIPLE\n\n${CLOSING_PRINCIPLE}`;
}
