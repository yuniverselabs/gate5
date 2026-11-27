import { generateScene } from "@/art/systems/geometry";

// A fixed simulated study, independent of visitor sessions and private exchanges.
const actions = ["approach", "question", "listen", "withhold", "reconsider", "listen"] as const;
const shoreStudy = generateScene("public-plate", actions.map((action, sequence) => ({
  type: "visitor.action", action, sequence, simulated: true,
})));

export function Edition({ shore = false }: { shore?: boolean }) {
  const scene = shore ? shoreStudy : null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 680 170"
      preserveAspectRatio={shore ? "none" : "xMidYMid slice"}
      className="edition"
    >
      <g fill="none" stroke="currentColor" strokeWidth=".9">
        {scene
          ? scene.strokes.map((stroke, i) => (
              <polyline
                key={i}
                opacity={stroke.opacity}
                points={stroke.points
                  .map((p) => `${p.x * 680},${p.y * 170}`)
                  .join(" ")}
              />
            ))
          : Array.from({ length: 30 }, (_, i) => {
              const y = 30 + i * 2.5;
              return (
                <g key={i} opacity={0.28 + 0.65 * Math.sin((i / 32) * Math.PI)}>
                  <path
                    d={`M -20 ${y + 39} Q 95 ${y - 18} 192 ${y} T 338 ${y + i * 0.8} M 373 ${y + i * 0.8} Q 489 ${y + 32} 570 ${y - 14} T 710 ${y - 8}`}
                  />
                </g>
              );
            })}
      </g>
    </svg>
  );
}
