export type ResponseChoice =
  | "trial"
  | "accelerate"
  | "pause"
  | "more";

export type StageResponse = {
  stageId: number;
  choice: ResponseChoice | null;
  note: string;
};

export type BridgeSession = {
  id: string;
  startedAt: number;
  completedAt?: number;
  responses: StageResponse[];
};

export type GateDefinition = {
  id: number;
  title: string;
  evidence: string;
  condition: string;
};

export const GATE_COUNT = 5;

export const EVIDENCE_GATES: GateDefinition[] = [
  {
    id: 1,
    title: "A limited trial succeeds",
    evidence:
      "A limited trial meets its stated goals. No severe incidents appear, and the people involved report clear benefits.",
    condition:
      "Keep the trial boundaries narrow until broader risks are understood.",
  },
  {
    id: 2,
    title: "Independent reviewers verify the result",
    evidence:
      "External reviewers reproduce the findings, inspect the methods, and confirm that the reported benefits are real.",
    condition:
      "Maintain meaningful independent access instead of relying only on internal conclusions.",
  },
  {
    id: 3,
    title: "No serious harms appear",
    evidence:
      "A longer observation period finds no severe or irreversible harm, and smaller incidents are documented and corrected.",
    condition:
      "Publish incidents honestly and preserve real authority to stop deployment.",
  },
  {
    id: 4,
    title: "People retain choice and oversight",
    evidence:
      "People can understand the capability, decline participation, appeal important decisions, and influence future safeguards.",
    condition:
      "Do not convert temporary consent into permanent or unavoidable participation.",
  },
  {
    id: 5,
    title: "Return remains possible",
    evidence:
      "The system demonstrates that it can pause, restrict, or reverse the capability quickly without concealing failures or abandoning affected people.",
    condition:
      "Keep rollback power available even after movement begins.",
  },
];

export function isResponseChoice(value: unknown): value is ResponseChoice {
  return value === "trial" || value === "accelerate" || value === "pause" || value === "more";
}

export function createEmptyResponses(): StageResponse[] {
  return EVIDENCE_GATES.map((gate) => ({
    stageId: gate.id,
    choice: null,
    note: "",
  }));
}

export function createBridgeSession(): BridgeSession {
  return {
    id: createAnonymousSessionId(),
    startedAt: Date.now(),
    responses: createEmptyResponses(),
  };
}

export function createAnonymousSessionId(): string {
  const globalCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

  if (globalCrypto?.randomUUID) {
    return globalCrypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (globalCrypto?.getRandomValues) {
    globalCrypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 255);
    }
  }

  return Array.from(bytes)
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function choicePlural(choice: ResponseChoice | null) {
  if (choice === "trial") return "supported span";
  if (choice === "accelerate") return "illuminated span";
  if (choice === "pause") return "intentional boundary";
  if (choice === "more") return "translucent span";
  return "dormant span";
}

export function buildBridgeDescription(responses: StageResponse[], activeGateIndex: number): string {
  const answered = responses.filter((response) => response.choice !== null).length;

  if (answered === 0) {
    return "No gates have been answered. The crossing waits at the threshold of Gate One.";
  }

  const activeResponse = responses[activeGateIndex]?.choice ?? null;
  const activeGateLabel = activeGateIndex >= 0 ? `Gate ${activeGateIndex + 1}` : "The current gate";

  if (answered === 1) {
    return `${answered} gate has been answered. ${activeGateLabel} currently forms a ${choicePlural(activeResponse)}.`;
  }

  const responseSummary = responses
    .filter((response) => response.choice)
    .map((response) => choicePlural(response.choice))
    .slice(0, 3)
    .join(", ");

  const pauseCount = responses.filter((response) => response.choice === "pause").length;
  const pauseText = pauseCount > 0 ? ` and ${pauseCount} intentional boundary${pauseCount === 1 ? "" : "s"}` : "";

  return `${answered} gates have been answered. ${activeGateLabel} currently forms a ${choicePlural(activeResponse)}. The crossing contains ${responseSummary}${pauseText}.`;
}
