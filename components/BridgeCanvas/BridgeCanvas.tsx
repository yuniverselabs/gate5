"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { describeBridgeGeometry, generateBridgeGeometry, type BridgeSceneGeometry, type BridgeSpanGeometry } from "@/lib/bridgeGeometry";
import { OPENING_DESCRIPTION } from "@/lib/openingGeometry";
import { createEmptyResponses, type StageResponse } from "@/lib/evidenceGates";
import styles from "./BridgeCanvas.module.scss";

type BridgeCanvasProps = {
  sessionId?: string;
  responses?: StageResponse[];
  activeGate?: number;
  mode?: "opening" | "session" | "complete";
  clarity?: number;
};

function px(point: { x: number; y: number }, width: number, height: number) {
  return { x: point.x * width, y: point.y * height };
}

function drawBackground(context: CanvasRenderingContext2D, width: number, height: number) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0a0a09");
  sky.addColorStop(0.56, "#171512");
  sky.addColorStop(1, "#070706");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  const haze = context.createRadialGradient(width * 0.52, height * 0.48, 0, width * 0.52, height * 0.48, width * 0.46);
  haze.addColorStop(0, "rgba(184,195,200,0.10)");
  haze.addColorStop(0.48, "rgba(143,138,131,0.03)");
  haze.addColorStop(1, "rgba(16,15,14,0)");
  context.fillStyle = haze;
  context.fillRect(0, 0, width, height);
}

function drawAtmosphere(context: CanvasRenderingContext2D, width: number, height: number, elapsed: number, still: boolean) {
  for (let index = 0; index < 21; index += 1) {
    const phase = index * 2.399;
    const drift = still ? 0 : Math.sin(elapsed * 0.00008 + phase) * width * 0.005;
    const x = ((index * 0.381966) % 1) * width + drift;
    const y = (0.16 + ((index * 0.618034) % 1) * 0.63) * height;
    context.beginPath();
    context.arc(x, y, index % 5 === 0 ? 1.2 : 0.7, 0, Math.PI * 2);
    context.fillStyle = `rgba(216,207,194,${0.035 + (index % 4) * 0.012})`;
    context.fill();
  }
}

function drawShores(context: CanvasRenderingContext2D, width: number, height: number, deckY: number) {
  const y = deckY * height;
  context.beginPath();
  context.moveTo(0, height * 0.44);
  context.lineTo(width * 0.135, y);
  context.bezierCurveTo(width * 0.12, height * 0.7, width * 0.17, height * 0.85, width * 0.22, height);
  context.lineTo(0, height);
  context.closePath();
  context.fillStyle = "#211d19";
  context.fill();
  context.beginPath();
  context.moveTo(width, height * 0.46);
  context.lineTo(width * 0.865, y);
  context.bezierCurveTo(width * 0.89, height * 0.7, width * 0.84, height * 0.88, width * 0.79, height);
  context.lineTo(width, height);
  context.closePath();
  context.fillStyle = "rgba(30,27,24,0.83)";
  context.fill();
  context.strokeStyle = "rgba(216,207,194,0.32)";
  context.lineWidth = Math.max(1, width / 1100);
  context.beginPath();
  context.moveTo(0, height * 0.44);
  context.lineTo(width * 0.135, y);
  context.moveTo(width, height * 0.46);
  context.lineTo(width * 0.865, y);
  context.stroke();
}

function spanColor(span: BridgeSpanGeometry, alpha: number) {
  if (span.response === "trial") return `rgba(196,207,199,${alpha})`;
  if (span.response === "accelerate") return `rgba(211,202,171,${alpha})`;
  if (span.response === "pause") return `rgba(193,155,122,${alpha})`;
  if (span.response === "more") return `rgba(184,195,200,${alpha})`;
  return `rgba(216,207,194,${alpha * 0.42})`;
}

function drawSupports(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, reveal: number) {
  geometry.spans.forEach((span) => span.supports.forEach((support) => {
    const top = px(support.position, width, height);
    const bottom = { x: support.footX * width, y: (support.position.y + support.height) * height };
    context.strokeStyle = spanColor(span, support.opacity * reveal);
    context.lineWidth = Math.max(1, support.width * width);
    context.beginPath();
    context.moveTo(top.x, top.y);
    context.lineTo(bottom.x, bottom.y);
    context.stroke();
    if (support.temporary) {
      context.strokeStyle = spanColor(span, support.opacity * 0.48 * reveal);
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(top.x - width * 0.012, top.y + height * 0.025);
      context.lineTo(bottom.x + width * 0.01, bottom.y - height * 0.015);
      context.moveTo(top.x + width * 0.012, top.y + height * 0.025);
      context.lineTo(bottom.x - width * 0.01, bottom.y - height * 0.015);
      context.stroke();
    }
  }));
}

function drawDecks(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, reveal: number) {
  geometry.spans.forEach((span) => {
    span.deckSegments.forEach((segment) => {
      const start = px(segment.start, width, height);
      const end = px(segment.end, width, height);
      context.strokeStyle = spanColor(span, segment.opacity * reveal);
      context.lineWidth = Math.max(1, span.deckThickness * height);
      context.lineCap = span.response === "pause" ? "butt" : "round";
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(start.x + (end.x - start.x) * reveal, end.y);
      context.stroke();
    });
    if (span.response === "trial") {
      context.strokeStyle = spanColor(span, 0.3 * reveal);
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(span.start.x * width, (span.start.y - 0.027) * height);
      context.lineTo(span.end.x * width, (span.end.y - 0.027) * height);
      context.stroke();
    }
    if (span.response === "more") {
      const start = px(span.start, width, height);
      const end = px(span.end, width, height);
      context.setLineDash([4, 7]);
      context.strokeStyle = spanColor(span, 0.38 * reveal);
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(start.x, start.y - height * 0.035);
      context.lineTo(end.x, end.y - height * 0.035);
      context.lineTo(end.x, end.y + height * 0.035);
      context.lineTo(start.x, start.y + height * 0.035);
      context.closePath();
      context.stroke();
      context.setLineDash([]);
    }
  });
}

function drawBoundaries(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, reveal: number) {
  geometry.spans.forEach((span) => {
    if (!span.gap) return;
    [span.gap.startX, span.gap.endX].forEach((x, index) => {
      const direction = index === 0 ? -1 : 1;
      const y = geometry.deckY * height;
      context.strokeStyle = `rgba(209,58,56,${0.72 * reveal})`;
      context.lineWidth = Math.max(1.5, width / 650);
      context.beginPath();
      context.moveTo(x * width, y - height * 0.052);
      context.lineTo(x * width, y + height * 0.058);
      context.lineTo((x + direction * 0.011) * width, y + height * 0.087);
      context.stroke();
    });
    context.strokeStyle = `rgba(209,58,56,${0.2 * reveal})`;
    context.lineWidth = 1;
    context.setLineDash([2, 8]);
    context.beginPath();
    context.moveTo(span.gap.startX * width, geometry.deckY * height);
    context.lineTo(span.gap.endX * width, geometry.deckY * height);
    context.stroke();
    context.setLineDash([]);
  });
}

function drawLights(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, elapsed: number, still: boolean, reveal: number) {
  geometry.spans.forEach((span) => {
    [...span.lights, ...span.noteLights].forEach((light, index) => {
      const travel = light.travels && !still ? Math.sin(elapsed * 0.00042 + light.phase) * (span.end.x - span.start.x) * 0.12 : 0;
      const x = (light.position.x + travel) * width;
      const y = light.position.y * height;
      const radius = Math.max(2, light.radius * width);
      const glow = context.createRadialGradient(x, y, 0, x, y, radius * 4);
      const isNote = index >= span.lights.length;
      glow.addColorStop(0, `rgba(${isNote ? "245,240,232" : "216,207,194"},${light.intensity * reveal})`);
      glow.addColorStop(1, "rgba(216,207,194,0)");
      context.fillStyle = glow;
      context.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);
    });
  });
}

function drawParticles(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, elapsed: number, still: boolean, reveal: number, clarity: number) {
  geometry.spans.forEach((span) => span.particles.forEach((particle) => {
    const movement = still ? 0 : Math.sin(elapsed * 0.00016 + particle.phase);
    context.beginPath();
    context.arc((particle.position.x + particle.driftX * movement) * width, (particle.position.y + particle.driftY * movement) * height, Math.max(0.6, particle.size * width), 0, Math.PI * 2);
    context.fillStyle = spanColor(span, particle.opacity * reveal * (1.15 - clarity * 0.3));
    context.fill();
  }));
}

function drawActiveGate(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, activeGate: number, width: number, height: number) {
  const span = geometry.spans[activeGate];
  if (!span) return;
  const centerX = ((span.start.x + span.end.x) / 2) * width;
  const centerY = span.start.y * height;
  const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * 0.12);
  glow.addColorStop(0, "rgba(216,207,194,0.055)");
  glow.addColorStop(1, "rgba(216,207,194,0)");
  context.fillStyle = glow;
  context.fillRect(centerX - width * 0.13, centerY - height * 0.22, width * 0.26, height * 0.44);
}

function drawScene(context: CanvasRenderingContext2D, geometry: BridgeSceneGeometry, width: number, height: number, elapsed: number, activeGate: number, reveal: number, clarity: number) {
  context.clearRect(0, 0, width, height);
  drawBackground(context, width, height);
  drawAtmosphere(context, width, height, elapsed, geometry.reducedMotion);
  drawShores(context, width, height, geometry.deckY);
  drawSupports(context, geometry, width, height, reveal);
  drawDecks(context, geometry, width, height, reveal);
  drawBoundaries(context, geometry, width, height, reveal);
  drawLights(context, geometry, width, height, elapsed, geometry.reducedMotion, reveal);
  drawParticles(context, geometry, width, height, elapsed, geometry.reducedMotion, reveal, clarity);
  drawActiveGate(context, geometry, activeGate, width, height);
}

export function BridgeCanvas({ sessionId = "opening", responses, activeGate = 0, mode = "opening", clarity = 0.5 }: BridgeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);
  const transitionStartRef = useRef(0);
  const reducedMotion = useReducedMotion();
  const [viewport, setViewport] = useState<"mobile" | "wide">("wide");
  const normalizedResponses = responses ?? createEmptyResponses();
  const responseKey = normalizedResponses.map((response) => `${response.choice}:${response.note}`).join("|");
  const geometry = useMemo(
    () => generateBridgeGeometry({ id: sessionId, responses: normalizedResponses }, { viewport, reducedMotion }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reducedMotion, responseKey, sessionId, viewport],
  );
  const description = mode === "opening" ? OPENING_DESCRIPTION : describeBridgeGeometry(geometry);

  useEffect(() => {
    transitionStartRef.current = performance.now();
  }, [responseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let visible = !document.hidden;
    const render = (time = 0) => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(rect.width * ratio));
      const pixelHeight = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const reveal = reducedMotion ? 1 : Math.min(1, Math.max(0.16, (time - transitionStartRef.current) / 987));
      drawScene(context, geometry, rect.width, rect.height, time, activeGate, reveal, clarity);
      if (!reducedMotion && visible) frameRef.current = requestAnimationFrame(render);
    };
    const observer = new ResizeObserver(([entry]) => {
      const nextViewport = entry.contentRect.width <= 520 ? "mobile" : "wide";
      setViewport((current) => current === nextViewport ? current : nextViewport);
      if (reducedMotion) render(performance.now());
    });
    const handleVisibility = () => {
      visible = !document.hidden;
      if (visible && !reducedMotion) frameRef.current = requestAnimationFrame(render);
      if (!visible && frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
    observer.observe(canvas);
    document.addEventListener("visibilitychange", handleVisibility);
    render(performance.now());
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [activeGate, clarity, geometry, reducedMotion]);

  return (
    <figure className={`${styles.figure} ${mode === "complete" ? styles.complete : ""}`}>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={description}>
        The visual bridge could not be rendered. {description}
      </canvas>
      <figcaption className="sr-only">{description}</figcaption>
      <div className={styles.coordinates} aria-hidden="true">
        <span>SHORE 01</span>
        <span>{mode === "opening" ? "AN OPEN CENTER" : mode === "complete" ? "GENERATED CROSSING" : `GATE ${activeGate + 1}`}</span>
        <span>SHORE 02</span>
      </div>
    </figure>
  );
}
