"use client";

import { useEffect, useRef } from "react";
import { BridgeCanvas } from "@/components/BridgeCanvas/BridgeCanvas";
import { EvidenceControls } from "@/components/EvidenceControls/EvidenceControls";
import { Block, Flow, Section, Stack } from "@/ui";
import { EVIDENCE_GATES, type ResponseChoice, type StageResponse } from "@/lib/evidenceGates";
import styles from "./EvidenceGate.module.scss";

type EvidenceGateProps = {
  gateIndex: number;
  currentResponse: { choice: ResponseChoice | null; note: string };
  sessionId: string;
  responses: StageResponse[];
  onChoiceChange: (choice: ResponseChoice) => void;
  onNoteChange: (note: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoBack: boolean;
  canContinue: boolean;
  totalGates: number;
  validationMessage?: string;
  onRequestFocus?: () => void;
};

export function EvidenceGate({
  gateIndex,
  currentResponse,
  sessionId,
  responses,
  onChoiceChange,
  onNoteChange,
  onPrevious,
  onNext,
  canGoBack,
  canContinue,
  totalGates,
  validationMessage,
  onRequestFocus,
}: EvidenceGateProps) {
  const gate = EVIDENCE_GATES[gateIndex];
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
    onRequestFocus?.();
  }, [gateIndex, onRequestFocus]);

  return (
    <main className={styles.shell}>
      <Section className={styles.section}>
        <Flow gap="var(--nacci-space-5)" className={styles.layout}>
          <Block span={8} tabletSpan={8} mobileSpan={3} className={styles.contentBlock}>
            <Stack gap="var(--nacci-space-5)" className={styles.contentStack}>
              <p className={styles.eyebrow}>Gate {gateIndex + 1} of {totalGates}</p>
              <h1 ref={headingRef} tabIndex={-1} className={styles.title}>{gate.title}</h1>
              <div className={styles.bridgeWrap}>
                <BridgeCanvas
                  sessionId={sessionId}
                  responses={responses}
                  activeGate={gateIndex}
                  mode="session"
                />
              </div>
              <Stack gap="var(--nacci-space-3)" className={styles.statement}>
                <p>
                  <strong>Evidence:</strong> {gate.evidence}
                </p>
                <p>
                  <strong>Condition:</strong> {gate.condition}
                </p>
              </Stack>
            </Stack>
          </Block>

          <Block span={5} tabletSpan={8} mobileSpan={3} className={styles.controlsBlock}>
            <EvidenceControls
              currentChoice={currentResponse.choice}
              currentNote={currentResponse.note}
              onChoiceChange={onChoiceChange}
              onNoteChange={onNoteChange}
              onPrevious={onPrevious}
              onNext={onNext}
              canGoBack={canGoBack}
              canContinue={canContinue}
              stageNumber={gateIndex + 1}
              totalStages={totalGates}
              validationMessage={validationMessage}
            />
          </Block>
        </Flow>
      </Section>
    </main>
  );
}
