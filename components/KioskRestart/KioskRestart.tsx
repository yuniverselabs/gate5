"use client";

import { useState } from "react";
import { Button, Cluster } from "@/ui";
import styles from "./KioskRestart.module.scss";

export function KioskRestart({ hasData, onRestart }: { hasData: boolean; onRestart: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const requestRestart = () => hasData ? setConfirming(true) : onRestart();
  return (
    <div className={styles.root}>
      <Button type="button" variant="secondary" onClick={requestRestart}>Restart</Button>
      {confirming ? <div className={styles.confirm} role="group" aria-labelledby="restart-title">
        <h2 id="restart-title">Restart this crossing?</h2>
        <p>All responses and written conditions will be cleared.</p>
        <Cluster gap="var(--nacci-space-2)">
          <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>Keep session</Button>
          <Button type="button" onClick={onRestart}>Restart</Button>
        </Cluster>
      </div> : null}
    </div>
  );
}
