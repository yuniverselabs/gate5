// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateScene } from "@/art/systems/geometry";
import { renderCanvas } from "@/art/renderers/CanvasRenderer";

afterEach(() => vi.restoreAllMocks());

describe("The Other Shore Canvas renderer", () => {
  it("draws the normalized scene and reports unsupported Canvas", () => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 500;
    const context = {
      clearRect: vi.fn(), fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
      fillStyle: "", strokeStyle: "", lineCap: "", globalAlpha: 1, lineWidth: 1,
    };
    const getContext = vi.spyOn(canvas, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const scene = generateScene("smoke", [{ type: "visitor.action", action: "listen", sequence: 0, simulated: true }]);
    expect(renderCanvas(canvas, scene)).toBe(true);
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 800, 500);
    expect(context.stroke).toHaveBeenCalledTimes(scene.strokes.length);
    getContext.mockReturnValue(null);
    expect(renderCanvas(canvas, scene)).toBe(false);
  });
});
