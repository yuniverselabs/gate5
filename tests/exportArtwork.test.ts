import { describe, expect, it } from "vitest";
import { createArtworkExportPlan, EXPORT_HEIGHT, EXPORT_WIDTH } from "@/lib/exportArtwork";
import type { BridgeSession, ResponseChoice } from "@/lib/evidenceGates";

function session(choices: ResponseChoice[] = ["trial", "accelerate", "pause", "more", "trial"], notes: string[] = []): BridgeSession {
  return { id: "a83f-secret-session-id", startedAt: 1, completedAt: Date.UTC(2026, 8, 28), responses: choices.map((choice, index) => ({ stageId: index + 1, choice, note: notes[index] ?? "" })) };
}

describe("artwork export plan", () => {
  it("uses high-resolution current bridge geometry", () => {
    const current = session();
    const plan = createArtworkExportPlan(current);
    expect([plan.width, plan.height]).toEqual([EXPORT_WIDTH, EXPORT_HEIGHT]);
    expect(plan.geometry.sessionId).toBe(current.id);
    expect(plan.geometry.spans.map((span) => span.response)).toEqual(current.responses.map((response) => response.choice));
  });

  it("excludes visitor words by default and requires explicit opt-in", () => {
    const current = session(undefined, ["Keep my exact words private."]);
    expect(createArtworkExportPlan(current).visitorConditions).toEqual([]);
    expect(createArtworkExportPlan(current, true).visitorConditions).toEqual(["Keep my exact words private."]);
  });

  it("caps long notes safely and omits an empty note section", () => {
    const long = createArtworkExportPlan(session(undefined, ["x".repeat(1000)]), true);
    expect(long.visitorConditions[0]).toHaveLength(180);
    expect(long.visitorConditions[0]).toMatch(/…$/);
    expect(createArtworkExportPlan(session(undefined, ["   "]), true).visitorConditions).toEqual([]);
  });

  it("uses public labels and a filename with no personal text or full identifier", () => {
    const plan = createArtworkExportPlan(session(undefined, ["Personal phrase"]), true);
    expect(plan.responseLabels).toContain("Move forward");
    expect(plan.responseLabels).not.toContain("accelerate");
    expect(plan.filename).toBe("the-span-between-gate-five-2026-09-28.png");
    expect(plan.filename).not.toContain("Personal");
    expect(plan.filename).not.toContain("a83f-secret-session-id");
  });

  it("reflects edited answers without motion-dependent geometry", () => {
    const before = createArtworkExportPlan(session());
    const edited = session(["pause", "accelerate", "pause", "more", "trial"]);
    const after = createArtworkExportPlan(edited);
    expect(before.geometry.spans[0].response).toBe("trial");
    expect(after.geometry.spans[0].response).toBe("pause");
    expect(after.geometry.reducedMotion).toBe(true);
  });
});
