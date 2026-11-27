"use client";

import { useId } from "react";
import { Button, Cluster, Stack } from "@/ui";
import type { ResponseChoice } from "@/lib/evidenceGates";
import styles from "./EvidenceControls.module.scss";

type EvidenceControlsProps = {
  currentChoice: ResponseChoice | null;
  currentNote: string;
  onChoiceChange: (choice: ResponseChoice) => void;
  onNoteChange: (note: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoBack: boolean;
  canContinue: boolean;
  stageNumber: number;
  totalStages: number;
  validationMessage?: string;
};

const OPTIONS: { value: ResponseChoice; label: string; description: string }[] = [
  { value: "trial", label: "Stay in trial", description: "Promising, but not ready." },
  { value: "accelerate", label: "Move forward", description: "The evidence is sufficient." },
  { value: "pause", label: "Pause here", description: "The risk currently outweighs the benefit." },
  { value: "more", label: "More evidence", description: "A specific gap remains." },
];

export function EvidenceControls({
  currentChoice,
  currentNote,
  onChoiceChange,
  onNoteChange,
  onPrevious,
  onNext,
  canGoBack,
  canContinue,
  stageNumber,
  totalStages,
  validationMessage,
}: EvidenceControlsProps) {
  const legendId = useId();
  const noteId = useId();

  return (
    <Stack gap="var(--nacci-space-4)" className={styles.controls}>
      <div role="radiogroup" aria-labelledby={legendId} aria-invalid={canContinue ? undefined : true}>
        <p id={legendId} className={styles.legend}>Choose the response that best matches the evidence.</p>
        <Stack gap="var(--nacci-space-3)" className={styles.options}>
          {OPTIONS.map((option) => {
            const checked = currentChoice === option.value;
            return (
              <label
                key={option.value}
                className={`${styles.option}${checked ? ` ${styles.selected}` : ""}`}
                data-selected={checked}
              >
                <input
                  type="radio"
                  name={`gate-${stageNumber}-choice`}
                  value={option.value}
                  checked={checked}
                  onChange={() => onChoiceChange(option.value)}
                  aria-label={option.label}
                />
                <span className={styles.optionContent}>
                  <span className={styles.optionTitle}>{option.label}</span>
                  <span className={styles.optionDescription}>{option.description}</span>
                </span>
              </label>
            );
          })}
        </Stack>
      </div>

      <div className={styles.noteGroup}>
        <label htmlFor={noteId} className={styles.label}>What must remain true?</label>
        <textarea
          id={noteId}
          value={currentNote}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="Describe what must be proven, preserved, changed, or made reversible."
          rows={4}
        />
      </div>

      {validationMessage ? (
        <p role="status" aria-live="assertive" className={styles.validation}>{validationMessage}</p>
      ) : null}

      <Cluster gap="var(--nacci-space-3)" className={styles.actions}>
        {canGoBack ? (
          <Button type="button" variant="secondary" onClick={onPrevious}>Back</Button>
        ) : null}
        <Button
          type="button"
          onClick={onNext}
          disabled={!canContinue}
          aria-disabled={!canContinue}
        >
          {stageNumber === totalStages ? "Complete gate" : "Continue"}
        </Button>
      </Cluster>
    </Stack>
  );
}
