"use client";

import { useMemo, useState } from "react";
import { generateBridgeGeometry } from "@/lib/bridgeGeometry";
import { interpretSession, RECOMMENDATION_CONTENT } from "@/lib/bridgeInterpretation";
import type { BridgeSession } from "@/lib/evidenceGates";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SESSION_SCHEMA_VERSION } from "@/lib/sessionStorage";
import styles from "./Observatory.module.scss";

export function Observatory({ session, scene, currentGate, kiosk, remainingMs }: {
  session: BridgeSession; scene: string; currentGate: number; kiosk: boolean; remainingMs: number;
}) {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const interpretation = useMemo(() => interpretSession(session), [session]);
  const geometry = useMemo(() => generateBridgeGeometry(session), [session]);
  const values = session.responses.map((response) => response.choice ?? "unanswered").join(" · ");
  return <aside className={styles.root}>
    <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="gate-observatory">Observatory</button>
    {open ? <div id="gate-observatory" className={styles.panel}>
      <p>LOCAL OPERATIONS · NO TRAFFIC LOGGING</p>
      <h2>Gate Five Observatory</h2>
      <dl>
        <div><dt>Scene</dt><dd>{scene}</dd></div>
        <div><dt>Current gate</dt><dd>{currentGate + 1}</dd></div>
        <div><dt>Session seed</dt><dd>{session.id.slice(0, 12)}</dd></div>
        <div><dt>Responses</dt><dd>{values}</dd></div>
        <div><dt>Geometry</dt><dd>{geometry.spans.length} spans · {geometry.spans.reduce((n, span) => n + span.supports.length, 0)} supports</dd></div>
        <div><dt>Integrity</dt><dd>{interpretation.structuralIntegrity.toFixed(3)}</dd></div>
        <div><dt>Threshold</dt><dd>{interpretation.movementThreshold ?? "none"}</dd></div>
        <div><dt>Recommendation</dt><dd>{RECOMMENDATION_CONTENT[interpretation.recommendation].label}</dd></div>
        <div><dt>Viewport</dt><dd>{typeof window === "undefined" ? "build" : `${window.innerWidth} × ${window.innerHeight} · ${window.devicePixelRatio.toFixed(2)} DPR`}</dd></div>
        <div><dt>Motion</dt><dd>{reducedMotion ? "reduced" : "standard"}</dd></div>
        <div><dt>Kiosk</dt><dd>{kiosk ? `${Math.ceil(remainingMs / 1000)}s remaining` : "off"}</dd></div>
        <div><dt>Schema</dt><dd>v{SESSION_SCHEMA_VERSION}</dd></div>
      </dl>
    </div> : null}
  </aside>;
}
