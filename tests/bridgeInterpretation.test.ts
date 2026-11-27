import { describe, expect, it } from "vitest";
import { buildInterpretationNarrative, interpretSession } from "@/lib/bridgeInterpretation";
import { generateDecisionBrief } from "@/lib/decisionBrief";
import type { BridgeSession, ResponseChoice } from "@/lib/evidenceGates";

function makeSession(choices: Array<ResponseChoice | null>, notes: string[] = []): BridgeSession {
  return {
    id: "interpretation-session",
    startedAt: 1,
    responses: Array.from({ length: 5 }, (_, index) => ({
      stageId: index + 1,
      choice: choices[index] ?? null,
      note: notes[index] ?? "",
    })),
  };
}

describe("bridge interpretation", () => {
  it("separates completion from willingness to move", () => {
    const paused = interpretSession(makeSession(["pause", "pause", "pause", "pause", "pause"]));
    expect(paused.completion).toBe(1);
    expect(paused.movementThreshold).toBeNull();
  });

  it("finds the earliest movement threshold", () => {
    expect(interpretSession(makeSession(["accelerate", "trial", "trial", "trial", "trial"])).movementThreshold).toBe(1);
    expect(interpretSession(makeSession(["trial", "trial", "trial", "trial", "accelerate"])).movementThreshold).toBe(5);
  });

  it.each([
    [["pause", "trial", "pause", "accelerate", "more"], "pause-investigate"],
    [["trial", "accelerate", "more", "trial", "trial"], "conditional-movement"],
    [["trial", "more", "trial", "accelerate", "trial"], "earned-movement"],
    [["trial", "more", "trial", "trial", "accelerate"], "earned-movement"],
    [["trial", "more", "more", "trial", "pause"], "controlled-trial"],
    [["trial", "trial", "trial", "more", "pause"], "controlled-trial"],
    [["trial", "more", "pause", "trial", "more"], "controlled-trial"],
    [["trial", "pause", "accelerate", "more", "trial"], "remain-cautious"],
  ] as Array<[ResponseChoice[], string]>)('interprets %j as %s', (choices, recommendation) => {
    expect(interpretSession(makeSession(choices)).recommendation).toBe(recommendation);
  });

  it("respects rule priority for overlapping patterns", () => {
    const result = interpretSession(makeSession(["accelerate", "pause", "pause", "more", "more"]));
    expect(result.recommendation).toBe("pause-investigate");
  });

  it("preserves predefined and non-empty visitor conditions", () => {
    const result = interpretSession(makeSession(["trial", null, null, null, null], [" Keep review independent. "]));
    expect(result.preservedConditions).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "gate", stageId: 1 }),
      { source: "visitor", stageId: 1, text: "Keep review independent." },
    ]));
    expect(result.preservedConditions.filter((condition) => condition.source === "visitor")).toHaveLength(1);
  });

  it("generates a public brief without internal values or integrity numbers", () => {
    const session = makeSession(["accelerate", "trial", "more", "pause", "trial"], ["Keep consent reversible."]);
    const interpretation = interpretSession(session);
    const brief = generateDecisionBrief(session, interpretation);
    expect(brief).toContain("Response: Move forward");
    expect(brief).toContain("Your condition: Keep consent reversible.");
    expect(brief).not.toContain("accelerate");
    expect(brief).not.toContain("structuralIntegrity");
    expect(brief).not.toContain(String(interpretation.structuralIntegrity));
  });

  it("recalculates the recommendation and accessible narrative after editing", () => {
    const before = makeSession(["trial", "trial", "trial", "more", "pause"]);
    const after = makeSession(["trial", "pause", "pause", "more", "pause"]);
    expect(interpretSession(before).recommendation).toBe("controlled-trial");
    expect(interpretSession(after).recommendation).toBe("pause-investigate");
    expect(buildInterpretationNarrative(after, interpretSession(after))).toContain("Pause and investigate");
  });
});
