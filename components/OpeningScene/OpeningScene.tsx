"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AboutPanel } from "@/components/AboutPanel/AboutPanel";
import { BridgeCanvas } from "@/components/BridgeCanvas/BridgeCanvas";
import { EvidenceGate } from "@/components/EvidenceGate/EvidenceGate";
import { FinalReveal } from "@/components/FinalReveal/FinalReveal";
import { KioskResetWarning } from "@/components/KioskResetWarning/KioskResetWarning";
import { KioskRestart } from "@/components/KioskRestart/KioskRestart";
import { Observatory } from "@/components/Observatory/Observatory";
import { useInactivityReset } from "@/hooks/useInactivityReset";
import { useBridgeSession } from "@/hooks/useBridgeSession";
import { EVIDENCE_GATES, type ResponseChoice } from "@/lib/evidenceGates";
import { Block, Button, Cluster, Flow, Section, Stack } from "@/ui";
import styles from "./OpeningScene.module.scss";

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function OpeningScene() {
  const clientReady = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  return <OpeningSceneContent key={clientReady ? "interactive" : "static"} clientReady={clientReady} />;
}

function OpeningSceneContent({ clientReady }: { clientReady: boolean }) {
  const {
    session,
    currentGateIndex,
    currentResponse,
    setResponseChoice,
    setNote,
    nextGate,
    previousGate,
    openGate,
    completeSession,
    resetSession,
  } = useBridgeSession(clientReady);
  const [showAbout, setShowAbout] = useState(false);
  const [entered, setEntered] = useState(false);
  const [showComplete, setShowComplete] = useState(Boolean(session.completedAt));
  const [validationMessage, setValidationMessage] = useState("");
  const [kiosk] = useState(() => clientReady && new URLSearchParams(window.location.search).get("kiosk") === "true");
  const [debug] = useState(() => process.env.NODE_ENV !== "production" && clientReady && new URLSearchParams(window.location.search).get("debug") === "true");
  const [hasPriorSession, setHasPriorSession] = useState<boolean>(() => {
    if (!clientReady) return false;
    return window.sessionStorage.getItem("gate-five-session") !== null;
  });
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (entered && !showComplete) headingRef.current?.focus();
  }, [currentGateIndex, entered, showComplete]);

  const beginGate = () => {
    setValidationMessage("");
    setEntered(true);
    setShowComplete(false);
    setHasPriorSession(true);
  };

  const handleChoice = (choice: ResponseChoice) => {
    setResponseChoice(choice);
    setValidationMessage("");
  };

  const handleNote = (note: string) => {
    setNote(note);
  };

  const handleContinue = () => {
    if (!currentResponse.choice) {
      setValidationMessage("Choose a response before continuing.");
      return;
    }

    if (currentGateIndex < EVIDENCE_GATES.length - 1) {
      nextGate();
      setValidationMessage("");
      return;
    }

    completeSession();
    setShowComplete(true);
    setValidationMessage("");
  };

  const handlePrevious = () => {
    if (currentGateIndex > 0) {
      previousGate();
      setValidationMessage("");
    }
  };

  const handleReset = () => {
    resetSession();
    setShowAbout(false);
    setShowComplete(false);
    setEntered(false);
    setValidationMessage("");
    setHasPriorSession(false);
  };

  const entryLabel = hasPriorSession ? "Continue the crossing" : "Enter Gate One";
  const inactivity = useInactivityReset({ enabled: kiosk, onReset: handleReset });
  const hasData = entered || showComplete || session.responses.some((response) => response.choice || response.note);
  const scene = showComplete ? "final-reveal" : entered ? `gate-${currentGateIndex + 1}` : "opening";
  const frame = (content: ReactNode) => <>
    {content}
    {kiosk ? <KioskRestart hasData={Boolean(hasData)} onRestart={handleReset} /> : null}
    {kiosk && inactivity.warningVisible ? <KioskResetWarning remainingMs={inactivity.remainingMs} onContinue={inactivity.continueSession} onReset={inactivity.resetNow} /> : null}
    {debug ? <Observatory session={session} scene={scene} currentGate={currentGateIndex} kiosk={kiosk} remainingMs={inactivity.remainingMs} /> : null}
  </>;

  if (showComplete) {
    return frame(<FinalReveal
      session={session}
      onReview={() => { setShowComplete(false); setEntered(true); openGate(0); }}
      onReturnToGateFive={() => { setShowComplete(false); setEntered(true); openGate(EVIDENCE_GATES.length - 1); }}
      onRestart={handleReset}
    />);
  }

  if (entered) {
    return frame(
      <EvidenceGate
        gateIndex={currentGateIndex}
        currentResponse={currentResponse}
        sessionId={session.id}
        responses={session.responses}
        onChoiceChange={handleChoice}
        onNoteChange={handleNote}
        onPrevious={handlePrevious}
        onNext={handleContinue}
        canGoBack={currentGateIndex > 0}
        canContinue={Boolean(currentResponse.choice)}
        totalGates={EVIDENCE_GATES.length}
        onRequestFocus={() => {}}
        validationMessage={validationMessage}
      />
    );
  }

  return frame(
    <main className={styles.shell}>
      <header className={styles.header}>
        <span>THE SPAN BETWEEN</span>
        <span aria-hidden="true">01 — 05</span>
      </header>

      <Section className={styles.installation}>
        <Flow gap="var(--nacci-space-5)" className={styles.composition}>
          <Block span={8} tabletSpan={8} mobileSpan={3} className={styles.artworkBlock}>
            <BridgeCanvas sessionId={session.id} />
          </Block>

          <Block span={5} tabletSpan={8} mobileSpan={3} className={styles.copyBlock}>
            <Stack gap="var(--nacci-space-5)" className={styles.copyStack}>
              <Stack gap="var(--nacci-space-3)">
                <p className={styles.eyebrow}>GENERATIVE ART · FIVE EVIDENCE GATES</p>
                <h1 className={styles.title}>
                  <span>THE SPAN</span>
                  <span>BETWEEN</span>
                  <small>GATE FIVE</small>
                </h1>
              </Stack>

              <Stack gap="var(--nacci-space-3)" className={styles.statement}>
                <p className={styles.lead}>Some crossings must be earned.</p>
                <p>
                  A bridge is not built by trust alone. It is built from evidence, choice,
                  accountability, and the ability to turn back.
                </p>
              </Stack>

              <div className={styles.intro} aria-labelledby="opening-intro-title">
                <p id="opening-intro-title" className={styles.introTitle}>How the crossing works</p>
                <p>This is a reflective interactive artwork, not a test. You will consider five fictional evidence scenarios about whether an uncertain crossing should remain limited, move forward, pause, or wait for more evidence.</p>
                <ol>
                  <li><span>01</span>Consider the evidence and condition at each gate.</li>
                  <li><span>02</span>Choose a response; each choice changes the bridge.</li>
                  <li><span>03</span>Receive a visual crossing and a readable Decision Brief.</li>
                </ol>
                <p className={styles.introPrivacy}>There is no correct path. Your responses stay in this browser.</p>
              </div>

              <Cluster gap="var(--nacci-space-3)">
                <Button onClick={beginGate}>{entryLabel}</Button>
                {hasPriorSession ? (
                  <Button variant="secondary" onClick={handleReset}>Begin again</Button>
                ) : null}
                <Button
                  variant="secondary"
                  aria-expanded={showAbout}
                  aria-controls="about-the-work"
                  onClick={() => setShowAbout((visible) => !visible)}
                >
                  {showAbout ? "Close about" : "About the work"}
                </Button>
              </Cluster>

              {showAbout ? (
                <div id="about-the-work">
                  <AboutPanel />
                </div>
              ) : null}
            </Stack>
          </Block>
        </Flow>
      </Section>

      <footer className={styles.footer}>
        <span>A crossing is not justified by possibility alone.</span>
        <span>GATE FIVE · v0.1</span>
      </footer>
    </main>
  );
}
