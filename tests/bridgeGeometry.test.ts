import { describe, expect, it } from "vitest";
import { describeBridgeGeometry, generateBridgeGeometry } from "@/lib/bridgeGeometry";
import type { BridgeSession, ResponseChoice } from "@/lib/evidenceGates";

function session(id = "session-a", choices: Array<ResponseChoice | null> = ["trial", "accelerate", "pause", "more", null], notes: string[] = []): BridgeSession {
  return { id, startedAt: 1, responses: choices.map((choice, index) => ({ stageId: index + 1, choice, note: notes[index] ?? "" })) };
}

describe("generative bridge geometry", () => {
  it("is deterministic while allowing controlled session variation", () => {
    expect(generateBridgeGeometry(session())).toEqual(generateBridgeGeometry(session()));
    const first = generateBridgeGeometry(session("first"));
    const second = generateBridgeGeometry(session("second"));
    expect(first.spans.map((span) => span.response)).toEqual(second.spans.map((span) => span.response));
    expect(first.spans[0].supports).not.toEqual(second.spans[0].supports);
  });

  it("keeps every response semantically recognizable", () => {
    const geometry = generateBridgeGeometry(session());
    expect(geometry.spans[0].supports.length).toBeGreaterThan(1);
    expect(geometry.spans[0].loadBearing).toBe(true);
    expect(geometry.spans[1].deckSegments).toHaveLength(1);
    expect(geometry.spans[1].gap).toBeNull();
    expect(geometry.spans[2].gap).not.toBeNull();
    expect(geometry.spans[2].deckSegments).toHaveLength(2);
    expect(geometry.spans[3].loadBearing).toBe(false);
    expect(geometry.spans[4].response).toBe("unanswered");
    expect(geometry.spans[4].supports).toHaveLength(0);
  });

  it("maps notes to capped condition lights", () => {
    const empty = generateBridgeGeometry(session("notes", ["trial", null, null, null, null]));
    const short = generateBridgeGeometry(session("notes", ["trial", null, null, null, null], ["Keep oversight."]));
    const long = generateBridgeGeometry(session("notes", ["trial", null, null, null, null], ["x".repeat(1000)]));
    expect(empty.spans[0].noteLights).toHaveLength(0);
    expect(short.spans[0].noteLights).toHaveLength(1);
    expect(long.spans[0].noteLights).toHaveLength(5);
  });

  it("updates one answer and retains later responses", () => {
    const before = generateBridgeGeometry(session());
    const after = generateBridgeGeometry(session("session-a", ["trial", "pause", "pause", "more", null]));
    expect(after.spans[1]).not.toEqual(before.spans[1]);
    expect(after.spans[2].response).toBe("pause");
    expect(after.spans[3].response).toBe("more");
  });

  it("stays within normalized bounds on wide and mobile viewports", () => {
    for (const viewport of ["wide", "mobile"] as const) {
      const geometry = generateBridgeGeometry(session(), { viewport });
      for (const span of geometry.spans) {
        expect(span.start.x).toBeGreaterThanOrEqual(0);
        expect(span.end.x).toBeLessThanOrEqual(1);
        expect(span.start.y).toBeGreaterThan(0);
        expect(span.start.y).toBeLessThan(1);
      }
    }
  });

  it("produces a static reduced-motion model and an accurate description", () => {
    const geometry = generateBridgeGeometry(session(), { reducedMotion: true });
    expect(geometry.reducedMotion).toBe(true);
    expect(describeBridgeGeometry(geometry)).toContain("Gate 3 forms an intentional opening");
    expect(describeBridgeGeometry(geometry)).toContain("does not currently form a continuous load-bearing path");
  });

  it("reaches the far shore only with continuous load-bearing spans", () => {
    const geometry = generateBridgeGeometry(session("all-forward", ["accelerate", "trial", "accelerate", "trial", "accelerate"]));
    expect(geometry.reachesFarShore).toBe(true);
    expect(describeBridgeGeometry(geometry)).toContain("forms a continuous load-bearing path");
  });
});
