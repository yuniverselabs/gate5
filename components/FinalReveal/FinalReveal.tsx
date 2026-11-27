"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BridgeCanvas } from "@/components/BridgeCanvas/BridgeCanvas";
import { DecisionBrief } from "@/components/DecisionBrief/DecisionBrief";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { buildInterpretationNarrative, gateName, interpretSession, RECOMMENDATION_CONTENT } from "@/lib/bridgeInterpretation";
import { CLOSING_PRINCIPLE } from "@/lib/decisionBrief";
import type { BridgeSession } from "@/lib/evidenceGates";
import { saveArtwork } from "@/lib/exportArtwork";
import { Block, Button, Cluster, Flow, Section, Stack } from "@/ui";
import styles from "./FinalReveal.module.scss";

type FinalRevealProps = {
  session: BridgeSession;
  onReview: () => void;
  onReturnToGateFive: () => void;
  onRestart: () => void;
};

export function FinalReveal({ session, onReview, onReturnToGateFive, onRestart }: FinalRevealProps) {
  const interpretation = useMemo(() => interpretSession(session), [session]);
  const recommendation = RECOMMENDATION_CONTENT[interpretation.recommendation];
  const reducedMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [briefOpen, setBriefOpen] = useState(false);
  const [includeWords, setIncludeWords] = useState(false);
  const [exportStatus, setExportStatus] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleExport = async () => {
    setExporting(true);
    setExportStatus("Creating artwork.");
    try {
      await saveArtwork(session, includeWords);
      setExportStatus("Artwork saved.");
    } catch {
      setExportStatus("The artwork could not be created. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className={`${styles.shell} ${reducedMotion ? styles.reducedMotion : ""}`}>
      <Section className={styles.section}>
        <Stack gap="var(--nacci-space-5)">
          <div className={styles.intro}>
            <p className={styles.eyebrow}>THE SPAN BETWEEN · FINAL REVEAL</p>
            <h1 ref={headingRef} tabIndex={-1}>This is the crossing you allowed to take shape.</h1>
            <p>It contains both the path forward and the places where you required it to stop.</p>
          </div>

          <Flow gap="var(--nacci-space-5)" className={styles.composition}>
            <Block span={8} tabletSpan={8} mobileSpan={3} className={styles.artwork}>
              <BridgeCanvas
                sessionId={session.id}
                responses={session.responses}
                activeGate={-1}
                mode="complete"
                clarity={interpretation.structuralIntegrity}
              />
            </Block>
            <Block span={5} tabletSpan={8} mobileSpan={3} className={styles.interpretation}>
              <Stack gap="var(--nacci-space-4)">
                <div className={styles.result}>
                  <p>Recommended path</p>
                  <h2>{recommendation.label}</h2>
                  <p>{recommendation.description}</p>
                </div>
                <div className={styles.threshold}>
                  <span>Earliest movement threshold</span>
                  <strong>{interpretation.movementThreshold === null ? "Not reached" : `Gate ${gateName(interpretation.movementThreshold)}`}</strong>
                </div>
                <div>
                  <h2 className={styles.conditionsHeading}>Conditions that must remain true</h2>
                  <ol className={styles.conditions}>
                    {interpretation.preservedConditions.map((condition, index) => (
                      <li key={`${condition.stageId}-${condition.source}-${index}`}>
                        <span>{condition.source === "visitor" ? `Gate ${gateName(condition.stageId)} · Your condition` : `Gate ${gateName(condition.stageId)}`}</span>
                        {condition.text}
                      </li>
                    ))}
                  </ol>
                </div>
              </Stack>
            </Block>
          </Flow>

          <p className={styles.narrative}>{buildInterpretationNarrative(session, interpretation)}</p>
          <p className={styles.principle}>{CLOSING_PRINCIPLE}</p>

          <Cluster gap="var(--nacci-space-3)" className={styles.actions}>
            <Button type="button" onClick={() => setBriefOpen((open) => !open)} aria-expanded={briefOpen} aria-controls="decision-brief">
              {briefOpen ? "Close full brief" : "View full brief"}
            </Button>
            <Button type="button" variant="secondary" onClick={onReview}>Review responses</Button>
            <Button type="button" variant="secondary" onClick={onReturnToGateFive}>Return to Gate Five</Button>
            <Button type="button" variant="secondary" onClick={onRestart}>Begin again</Button>
          </Cluster>

          <div className={styles.exportControls}>
            <label>
              <input type="checkbox" checked={includeWords} onChange={(event) => setIncludeWords(event.target.checked)} />
              <span>Include my words</span>
            </label>
            <Button type="button" variant="secondary" onClick={handleExport} disabled={exporting}>
              {exporting ? "Creating artwork…" : "Save artwork"}
            </Button>
            <p role="status" aria-live="polite">{exportStatus}</p>
          </div>

          {briefOpen ? <div id="decision-brief"><DecisionBrief session={session} interpretation={interpretation} /></div> : null}
        </Stack>
      </Section>
    </main>
  );
}
