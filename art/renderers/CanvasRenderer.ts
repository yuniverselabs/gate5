import type { ArtScene } from "../core/ArtEngine";

const colors = { established: "#c5ae87", unresolved: "#8faeb0", relationship: "#ebd1aa", trace: "#a18b85" };

export function renderCanvas(canvas: HTMLCanvasElement, scene: ArtScene, progress = 1): boolean {
  const context = canvas.getContext("2d");
  if (!context) return false;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#111d20";
  context.fillRect(0, 0, width, height);
  context.lineCap = "round";
  scene.strokes.forEach((stroke, index) => {
    if (index / scene.strokes.length > progress) return;
    context.beginPath();
    context.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
    stroke.points.slice(1).forEach((point) => context.lineTo(point.x * width, point.y * height));
    context.strokeStyle = colors[stroke.layer];
    context.globalAlpha = stroke.opacity;
    context.lineWidth = stroke.layer === "relationship" ? 1.8 : 1.1;
    context.stroke();
  });
  context.globalAlpha = 1;
  return true;
}
