"use client";

import { useMemo, useRef, useState } from "react";
import type { BridgeSession } from "@/lib/evidenceGates";
import type { SessionInterpretation } from "@/lib/bridgeInterpretation";
import { generateDecisionBrief } from "@/lib/decisionBrief";
import { Button, Stack } from "@/ui";
import styles from "./DecisionBrief.module.scss";

type DecisionBriefProps = {
  session: BridgeSession;
  interpretation: SessionInterpretation;
};

export function DecisionBrief({ session, interpretation }: DecisionBriefProps) {
  const brief = useMemo(() => generateDecisionBrief(session, interpretation), [interpretation, session]);
  const textRef = useRef<HTMLPreElement>(null);
  const [copyStatus, setCopyStatus] = useState("");

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyStatus("Decision brief copied.");
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      if (textRef.current && selection) {
        range.selectNodeContents(textRef.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setCopyStatus("Unable to copy automatically. Select the brief text manually.");
    }
  };

  return (
    <Stack gap="var(--nacci-space-4)" className={styles.brief}>
      <div className={styles.heading}>
        <p>THE SPAN BETWEEN · GATE FIVE</p>
        <h2>Decision Brief</h2>
      </div>
      <pre ref={textRef} tabIndex={0} className={styles.text}>{brief}</pre>
      <Button type="button" variant="secondary" onClick={copyBrief}>Copy decision brief</Button>
      <p className={styles.status} role="status" aria-live="polite">{copyStatus}</p>
    </Stack>
  );
}
