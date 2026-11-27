import { describe, expect, it } from "vitest";
import { generateScene } from "@/art/systems/geometry";
import type { ArtEvent, ShoreAction } from "@/art/core/ArtEngine";

const history = (actions: ShoreAction[]): ArtEvent[] => actions.map((action, sequence) => ({ type: "visitor.action", action, sequence, simulated: true }));

describe("The Other Shore event geometry", () => {
  it("reproduces the same scene from seed and event history", () => {
    const events = history(["approach", "question", "listen"]);
    expect(generateScene("test", events)).toEqual(generateScene("test", events));
    expect(generateScene("other", events).strokes).not.toEqual(generateScene("test", events).strokes);
  });

  it("gives each interaction a visible geometric consequence", () => {
    const base = generateScene("test", []);
    for (const action of ["approach", "question", "listen", "withhold", "reconsider"] as const) {
      const scene = generateScene("test", history([action]));
      expect(scene).not.toEqual(base);
      expect(scene.strokes.some((stroke) => stroke.layer === "relationship" || stroke.layer === "trace")).toBe(true);
    }
    expect(generateScene("test", history(["withhold"])).gaps[1].x).toBeGreaterThan(base.gaps[1].x);
    expect(generateScene("test", history(["approach"])).gaps[1].x).toBeLessThan(base.gaps[1].x);
  });

  it("rejects invalid or non-simulated input", () => {
    expect(() => generateScene("test", [{ ...history(["listen"])[0], simulated: false } as unknown as ArtEvent])).toThrow();
    expect(() => generateScene("test", [{ ...history(["listen"])[0], sequence: 2 }])).toThrow();
    expect(() => generateScene("test", [{ ...history(["question"])[0], question: "x".repeat(281) }])).toThrow();
  });

  it("uses question text as deterministic geometry input", () => {
    const first = [{ ...history(["question"])[0], question: "What remains unknown?" }];
    const second = [{ ...history(["question"])[0], question: "Can we return?" }];
    expect(generateScene("test", first).strokes).not.toEqual(generateScene("test", second).strokes);
  });
});
