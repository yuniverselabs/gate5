import type { ArtScene } from "../core/ArtEngine";

const colors = {
  established: "#c5ae87",
  unresolved: "#8faeb0",
  relationship: "#ebd1aa",
  flow: "#718f8b",
  growth: "#adc29d",
  orbital: "#829da0",
  fragment: "#c9ad83",
  trace: "#a18b85",
  light: "#f0d9ad",
};

export function renderCanvas(
  canvas: HTMLCanvasElement,
  scene: ArtScene,
  progress = 1,
  phase = 0,
): boolean {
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
    const drift =
      stroke.layer === "flow" || stroke.layer === "light"
        ? Math.sin(phase + index * 0.7) * 0.003
        : 0;
    context.moveTo(
      stroke.points[0].x * width,
      (stroke.points[0].y + drift) * height,
    );
    stroke.points
      .slice(1)
      .forEach((point) =>
        context.lineTo(point.x * width, (point.y + drift) * height),
      );
    context.strokeStyle = colors[stroke.layer];
    context.globalAlpha = stroke.opacity;
    context.lineWidth =
      stroke.layer === "relationship" || stroke.layer === "light"
        ? 1.8
        : stroke.layer === "fragment"
          ? 1.35
          : 1.05;
    context.stroke();
  });
  context.globalAlpha = 1;
  return true;
}
