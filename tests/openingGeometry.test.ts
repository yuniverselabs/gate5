import { describe, expect, it } from "vitest";
import { createAtmosphere, OPENING_DESCRIPTION } from "@/lib/openingGeometry";

describe("opening scene geometry", () => {
  it("creates deterministic atmospheric points for the same seed", () => {
    expect(createAtmosphere(8, 55)).toEqual(createAtmosphere(8, 55));
  });

  it("keeps every point inside the upper atmosphere", () => {
    for (const point of createAtmosphere(34)) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThan(1);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(0.68);
    }
  });

  it("describes both shores and the incomplete span without relying on color", () => {
    expect(OPENING_DESCRIPTION).toMatch(/Two dark shores/i);
    expect(OPENING_DESCRIPTION).toMatch(/center remains deliberately open/i);
  });
});
