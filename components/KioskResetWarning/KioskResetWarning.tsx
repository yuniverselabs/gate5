"use client";

import { Button, Cluster, Stack } from "@/ui";
import styles from "./KioskResetWarning.module.scss";

export function KioskResetWarning({ remainingMs, onContinue, onReset }: { remainingMs: number; onContinue: () => void; onReset: () => void }) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const announced = seconds > 10 ? 20 : seconds > 5 ? 10 : 5;
  return (
    <aside className={styles.warning} aria-labelledby="kiosk-warning-title">
      <Stack gap="var(--nacci-space-3)">
        <p className={styles.eyebrow}>PRIVACY RESET</p>
        <h2 id="kiosk-warning-title">This session will clear in {seconds} seconds.</h2>
        <p>Continue if you are still here. Otherwise, the installation will return to the beginning for the next visitor.</p>
        <p className="sr-only" aria-live="assertive">This session will clear in {announced} seconds.</p>
        <Cluster gap="var(--nacci-space-3)">
          <Button type="button" onClick={onContinue}>Continue session</Button>
          <Button type="button" variant="secondary" onClick={onReset}>Reset now</Button>
        </Cluster>
      </Stack>
    </aside>
  );
}
