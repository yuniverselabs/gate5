import { generateBridgeGeometry, type BridgeSceneGeometry, type BridgeSpanGeometry } from "@/lib/bridgeGeometry";
import { interpretSession, RECOMMENDATION_CONTENT, RESPONSE_LABELS } from "@/lib/bridgeInterpretation";
import type { BridgeSession } from "@/lib/evidenceGates";

export const EXPORT_WIDTH = 3840;
export const EXPORT_HEIGHT = 2160;

export type ArtworkExportPlan = {
  width: number;
  height: number;
  filename: string;
  geometry: BridgeSceneGeometry;
  recommendation: string;
  responseLabels: string[];
  anonymousId: string;
  completionDate: string;
  visitorConditions: string[];
};

function safeDate(timestamp?: number) {
  return new Date(timestamp ?? Date.now()).toISOString().slice(0, 10);
}

function truncateCondition(text: string, limit = 180) {
  const normalized = text.trim();
  return normalized.length <= limit ? normalized : `${normalized.slice(0, limit - 1)}…`;
}

export function createArtworkExportPlan(session: BridgeSession, includeWords = false): ArtworkExportPlan {
  const interpretation = interpretSession(session);
  const completionDate = safeDate(session.completedAt);
  return {
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
    filename: `the-span-between-gate-five-${completionDate}.png`,
    geometry: generateBridgeGeometry(session, { viewport: "wide", reducedMotion: true }),
    recommendation: RECOMMENDATION_CONTENT[interpretation.recommendation].label,
    responseLabels: session.responses.map((response) => response.choice ? RESPONSE_LABELS[response.choice] : "Not answered"),
    anonymousId: session.id.slice(0, 8),
    completionDate,
    visitorConditions: includeWords
      ? session.responses.map((response) => truncateCondition(response.note)).filter(Boolean)
      : [],
  };
}

function drawSpan(context: CanvasRenderingContext2D, span: BridgeSpanGeometry, left: number, top: number, width: number, height: number) {
  const x = (value: number) => left + value * width;
  const y = (value: number) => top + value * height;
  const colors: Record<string, string> = {
    trial: "rgba(196,207,199,.88)", accelerate: "rgba(211,202,171,.84)",
    pause: "rgba(193,155,122,.86)", more: "rgba(184,195,200,.42)", unanswered: "rgba(216,207,194,.12)",
  };
  context.strokeStyle = colors[span.response];
  context.lineCap = "round";
  for (const support of span.supports) {
    context.lineWidth = Math.max(2, support.width * width);
    context.beginPath();
    context.moveTo(x(support.position.x), y(support.position.y));
    context.lineTo(x(support.footX), y(support.position.y + support.height));
    context.stroke();
  }
  for (const deck of span.deckSegments) {
    context.lineWidth = Math.max(3, span.deckThickness * height);
    if (span.response === "more") context.setLineDash([12, 18]);
    context.beginPath();
    context.moveTo(x(deck.start.x), y(deck.start.y));
    context.lineTo(x(deck.end.x), y(deck.end.y));
    context.stroke();
    context.setLineDash([]);
  }
  if (span.gap) {
    context.strokeStyle = "rgba(209,58,56,.82)";
    context.lineWidth = 4;
    for (const terminal of [span.gap.startX, span.gap.endX]) {
      context.beginPath();
      context.moveTo(x(terminal), y(span.start.y - .045));
      context.lineTo(x(terminal), y(span.start.y + .075));
      context.stroke();
    }
  }
  for (const light of [...span.lights, ...span.noteLights]) {
    context.fillStyle = "rgba(245,240,232,.78)";
    context.beginPath();
    context.arc(x(light.position.x), y(light.position.y), Math.max(4, light.radius * width), 0, Math.PI * 2);
    context.fill();
  }
}

function drawResponseSymbol(context: CanvasRenderingContext2D, label: string, x: number, y: number) {
  context.strokeStyle = "rgba(216,207,194,.7)";
  context.lineWidth = 3;
  context.setLineDash(label === "More evidence" ? [6, 8] : []);
  context.beginPath();
  if (label === "Pause here") {
    context.moveTo(x, y); context.lineTo(x + 28, y);
    context.moveTo(x + 44, y); context.lineTo(x + 72, y);
    context.moveTo(x + 28, y - 9); context.lineTo(x + 28, y + 9);
    context.moveTo(x + 44, y - 9); context.lineTo(x + 44, y + 9);
  } else {
    context.moveTo(x, y); context.lineTo(x + (label === "Stay in trial" ? 48 : 72), y);
    if (label === "Stay in trial") {
      context.moveTo(x + 16, y); context.lineTo(x + 16, y + 18);
      context.moveTo(x + 36, y); context.lineTo(x + 36, y + 18);
    }
  }
  context.stroke();
  context.setLineDash([]);
}

export function renderArtworkExport(context: CanvasRenderingContext2D, plan: ArtworkExportPlan) {
  const { width, height } = plan;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#090908"); sky.addColorStop(.58, "#171512"); sky.addColorStop(1, "#080807");
  context.fillStyle = sky; context.fillRect(0, 0, width, height);
  context.fillStyle = "#f5f0e8";
  context.font = "500 42px Arial, sans-serif"; context.letterSpacing = "12px"; context.fillText("THE SPAN BETWEEN", 210, 190);
  context.fillStyle = "#aaa198"; context.font = "500 24px Arial, sans-serif"; context.letterSpacing = "8px"; context.fillText("GATE FIVE", 214, 252);
  const art = { left: 120, top: 280, width: 3600, height: 1260 };
  context.fillStyle = "#211d19";
  context.beginPath(); context.moveTo(art.left, art.top + art.height * .43); context.lineTo(art.left + art.width * .135, art.top + art.height * .525); context.lineTo(art.left + art.width * .2, art.top + art.height); context.lineTo(art.left, art.top + art.height); context.fill();
  context.beginPath(); context.moveTo(art.left + art.width, art.top + art.height * .45); context.lineTo(art.left + art.width * .865, art.top + art.height * .525); context.lineTo(art.left + art.width * .8, art.top + art.height); context.lineTo(art.left + art.width, art.top + art.height); context.fill();
  plan.geometry.spans.forEach((span) => drawSpan(context, span, art.left, art.top, art.width, art.height));
  context.letterSpacing = "0px"; context.fillStyle = "#aaa198"; context.font = "500 22px Arial, sans-serif"; context.fillText("RECOMMENDED PATH", 210, 1655);
  context.fillStyle = "#f5f0e8"; context.font = "400 54px Georgia, serif"; context.fillText(plan.recommendation, 210, 1725);
  plan.responseLabels.forEach((label, index) => {
    const symbolX = 1750 + index * 350;
    context.fillStyle = "#aaa198"; context.font = "500 20px Arial, sans-serif"; context.fillText(String(index + 1), symbolX, 1660);
    drawResponseSymbol(context, label, symbolX + 36, 1652);
    context.font = "400 20px Arial, sans-serif"; context.fillText(label, symbolX, 1700);
  });
  if (plan.visitorConditions.length) {
    context.fillStyle = "#aaa198"; context.font = "500 20px Arial, sans-serif"; context.fillText("CONDITIONS I ASKED TO PRESERVE", 210, 1835);
    context.fillStyle = "#d8cfc2"; context.font = "400 22px Arial, sans-serif";
    plan.visitorConditions.slice(0, 5).forEach((condition, index) => context.fillText(`${index + 1}. ${condition}`, 210, 1885 + index * 38, 2250));
  }
  context.fillStyle = "#8f8a83"; context.font = "400 20px Arial, sans-serif";
  context.fillText(`${plan.completionDate} · ${plan.anonymousId}`, 210, 2070);
  context.textAlign = "right"; context.fillText("vroom vroom", width - 210, 2070); context.textAlign = "left";
}

export async function saveArtwork(session: BridgeSession, includeWords = false) {
  const plan = createArtworkExportPlan(session, includeWords);
  const canvas = document.createElement("canvas");
  canvas.width = plan.width; canvas.height = plan.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  renderArtworkExport(context, plan);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PNG unavailable")), "image/png"));
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url; link.download = plan.filename; link.click();
  URL.revokeObjectURL(url);
  return plan.filename;
}
