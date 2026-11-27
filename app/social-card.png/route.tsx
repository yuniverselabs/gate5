import { ImageResponse } from "next/og";
import { generateBridgeGeometry } from "@/lib/bridgeGeometry";
import type { ResponseChoice } from "@/lib/evidenceGates";

export const dynamic = "force-static";

export function GET() {
  // An editorial example, never a visitor's session or written conditions.
  const choices: ResponseChoice[] = ["trial", "accelerate", "more", "pause", "trial"];
  const geometry = generateBridgeGeometry({ id: "gate-five-public-artwork", responses: choices.map((choice, index) => ({ stageId: index + 1, choice, note: "" })) }, { viewport: "wide", reducedMotion: true });
  const x = (value: number) => value * 1200;
  const y = (value: number) => 210 + value * 460;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#100f0e", color: "#f5f0e8", padding: "52px 64px", position: "relative" }}>
      <div style={{ display: "flex", fontSize: 19, letterSpacing: 6, color: "#aaa198" }}>GATE FIVE</div>
      <div style={{ display: "flex", fontSize: 66, marginTop: 16, letterSpacing: -2 }}>THE SPAN BETWEEN</div>
      <div style={{ display: "flex", fontSize: 23, color: "#d8cfc2", marginTop: 12 }}>A crossing is not justified by possibility alone.</div>
      <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
        <path d="M0 399 L162 452 L210 630 L0 630 Z M1200 409 L1038 452 L990 630 L1200 630 Z" fill="#29251f" />
        {geometry.spans.map((span) => <g key={span.stageId} stroke={span.response === "pause" ? "#c98370" : "#d8cfc2"} fill="none">
          {span.supports.map((support, index) => <line key={`support-${index}`} x1={x(support.position.x)} y1={y(support.position.y)} x2={x(support.footX)} y2={y(support.position.y + support.height)} strokeWidth={Math.max(2, support.width * 1200)} opacity={0.5} />)}
          {span.deckSegments.map((deck, index) => <line key={`deck-${index}`} x1={x(deck.start.x)} y1={y(deck.start.y)} x2={x(deck.end.x)} y2={y(deck.end.y)} strokeWidth={4} strokeDasharray={span.response === "more" ? "7 8" : undefined} />)}
          {span.gap ? [span.gap.startX, span.gap.endX].map((terminal) => <line key={terminal} x1={x(terminal)} x2={x(terminal)} y1={y(span.start.y) - 16} y2={y(span.start.y) + 22} strokeWidth={3} />) : null}
        </g>)}
      </svg>
      <div style={{ position: "absolute", bottom: 28, left: 64, fontSize: 17, color: "#aaa198", letterSpacing: 3 }}>AN INTERACTIVE GENERATIVE ARTWORK</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
