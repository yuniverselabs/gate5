import type { ArtScene } from "../core/ArtEngine";
import { renderCanvas } from "./CanvasRenderer";
import { renderWebGL2 } from "./WebGL2Renderer";

export type RendererName = "WebGL2" | "Canvas 2D" | "Text fallback";

export function renderScene(canvas: HTMLCanvasElement, scene: ArtScene): RendererName {
  if (renderWebGL2(canvas, scene)) return "WebGL2";
  if (renderCanvas(canvas, scene)) return "Canvas 2D";
  return "Text fallback";
}
