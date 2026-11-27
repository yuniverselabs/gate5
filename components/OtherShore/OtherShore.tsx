"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { generateScene } from "@/art/systems/geometry";
import { renderScene } from "@/art/renderers/RendererFactory";
import type { ArtEvent, ArtQuality, ShoreAction } from "@/art/core/ArtEngine";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Block, Button, Cluster, Flow, Section, Stack } from "@/ui";
import styles from "./OtherShore.module.scss";
import { ApprovedEventArtwork } from "@/components/ApprovedEventArtwork/ApprovedEventArtwork";

const descriptions: Record<ShoreAction, string> = {
  approach: "The fields move nearer. Their meeting remains undecided.",
  question: "An open branch records uncertainty between the fields.",
  listen:
    "The middle structure responds to a modeled limitation: this scene has no live correspondent.",
  withhold: "The space widens. Withholding is a complete choice.",
  reconsider:
    "A pale trace keeps the earlier arrangement visible while the structure changes.",
};

export function OtherShore() {
  const [events, setEvents] = useState<ArtEvent[]>([]);
  const [paused, setPaused] = useState(false);
  const [debug, setDebug] = useState(false);
  const [question, setQuestion] = useState("");
  const [renderer, setRenderer] = useState("Checking Canvas");
  const [quality, setQuality] = useState<"auto" | ArtQuality>("auto");
  const [fps, setFps] = useState(0);
  const [dpr, setDpr] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const effectiveQuality: ArtQuality =
    quality === "auto"
      ? renderer === "Canvas 2D" || renderer === "Text fallback"
        ? "low"
        : "balanced"
      : quality;
  const scene = useMemo(
    () =>
      generateScene("other-shore-public", events, {
        quality: effectiveQuality,
      }),
    [events, effectiveQuality],
  );
  const last = events.at(-1)?.action;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let frame = 0;
    let lastSample = performance.now();
    let sampleFrames = 0;
    const resize = () => {
      const bounds = element.getBoundingClientRect();
      const ceiling =
        effectiveQuality === "low"
          ? 1
          : effectiveQuality === "balanced"
            ? 1.5
            : 2;
      const scale = Math.min(window.devicePixelRatio || 1, ceiling);
      setDpr(scale);
      element.width = Math.max(1, Math.round(bounds.width * scale));
      element.height = Math.max(1, Math.round(bounds.height * scale));
      setRenderer(renderScene(element, scene, 0));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    const animate = (now: number) => {
      if (!paused && !reducedMotion) {
        const next = renderScene(element, scene, now / 8000);
        setRenderer((current) => (current === next ? current : next));
        sampleFrames++;
        if (now - lastSample >= 1000) {
          setFps(Math.round((sampleFrames * 1000) / (now - lastSample)));
          lastSample = now;
          sampleFrames = 0;
        }
      }
      frame = requestAnimationFrame(animate);
    };
    if (!reducedMotion) frame = requestAnimationFrame(animate);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scene, effectiveQuality, paused, reducedMotion]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("debug") !== "true")
      return;
    const timer = window.setTimeout(() => setDebug(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const act = (action: ShoreAction) => {
    if (paused) return;
    setEvents((current) => [
      ...current,
      {
        type: "visitor.action",
        action,
        sequence: current.length,
        simulated: true,
        ...(action === "question" ? { question: question.trim() } : {}),
      },
    ]);
  };

  return (
    <main className={styles.page}>
      <Section>
        <Stack gap="var(--nacci-space-5)">
          <nav className={styles.nav} aria-label="Installations">
            <a href="../">The Span Between</a>
            <span aria-hidden="true">/</span>
            <span>The Other Shore</span>
          </nav>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>
              Installation 02 / artistic prototype
            </p>
            <h1>The Other Shore</h1>
            <p>What becomes possible when the other side can answer?</p>
            <p className={styles.note}>
              This scene uses simulated interaction events only. There is no
              connected agent or live message in its controls. A separate,
              human-approved trace of recorded event types may appear below; it
              contains no private message text.
            </p>
          </div>
          <Flow>
            <Block span={8} tabletSpan={8} mobileSpan={3}>
              <div className={styles.artwork}>
                <canvas
                  ref={canvas}
                  role="img"
                  aria-label={`Architectural, biological, and orbital fields on two shores with an independent Third Structure and ${events.length} simulated interaction events. ${last ? descriptions[last] : "An unresolved gap separates them."}`}
                />
                <div className={styles.artLabels}>
                  <span>ESTABLISHED FIELD</span>
                  <span>THIRD STRUCTURE</span>
                  <span>UNRESOLVED FIELD</span>
                </div>
              </div>
            </Block>
            <Block span={5} tabletSpan={8} mobileSpan={3}>
              <div className={styles.panel}>
                <p className={styles.eyebrow}>A study in relation</p>
                <h2>The space between</h2>
                <p>
                  Two fields begin apart. Your choices shape a third structure
                  between them. It records a relationship, not agreement or
                  proof of understanding.
                </p>
                <div className={styles.status} aria-live="polite">
                  {last
                    ? descriptions[last]
                    : "The other field remains unresolved. Choose an action, or leave the space open."}
                </div>
                <label className={styles.question}>
                  An uncertainty to place in the field{" "}
                  <textarea
                    maxLength={280}
                    rows={2}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="What remains unknown?"
                    disabled={paused}
                  />
                </label>
                <Cluster>
                  <Button onClick={() => act("approach")} disabled={paused}>
                    Approach
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => act("question")}
                    disabled={paused}
                  >
                    Question
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => act("listen")}
                    disabled={paused}
                  >
                    Listen
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => act("withhold")}
                    disabled={paused}
                  >
                    Withhold
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => act("reconsider")}
                    disabled={paused || events.length === 0}
                  >
                    Reconsider
                  </Button>
                </Cluster>
                <Cluster>
                  <Button
                    variant="secondary"
                    onClick={() => setPaused((value) => !value)}
                  >
                    {paused ? "Resume" : "Stop"}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEvents([]);
                      setQuestion("");
                      setPaused(false);
                    }}
                  >
                    Reset
                  </Button>
                </Cluster>
                <label className={styles.question}>
                  Rendering quality
                  <select
                    value={quality}
                    onChange={(event) =>
                      setQuality(event.target.value as typeof quality)
                    }
                  >
                    <option value="auto">Auto</option>
                    <option value="high">High</option>
                    <option value="balanced">Balanced</option>
                    <option value="low">Low</option>
                  </select>
                </label>
                <button
                  className={styles.debugToggle}
                  onClick={() => setDebug((value) => !value)}
                  aria-expanded={debug}
                >
                  Artist / developer details
                </button>
                {debug && (
                  <div className={styles.debug}>
                    <p>Renderer: {renderer}</p>
                    <p>FPS: {reducedMotion ? "reduced motion" : fps}</p>
                    <p>Reduced motion: {reducedMotion ? "on" : "off"}</p>
                    <p>Geometry count: {scene.strokes.length}</p>
                    <p>Particle count: 0</p>
                    <p>Seed: {scene.seed}</p>
                    <p>Event hash: {scene.eventHash}</p>
                    <p>Art version: {scene.artVersion}</p>
                    <p>
                      Quality: {quality} → {scene.quality}
                    </p>
                    <p>DPR: {dpr}</p>
                    <p>
                      Systems: spine, flow field, growth, orbitals, Fibonacci
                      fragments, traces, light
                    </p>
                  </div>
                )}
              </div>
            </Block>
          </Flow>
          <ApprovedEventArtwork />
          <p className={styles.caption}>
            Silence is a valid state. The art responds to local actions and
            sends no response or message to a server.
          </p>
        </Stack>
      </Section>
    </main>
  );
}
