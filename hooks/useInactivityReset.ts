"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const KIOSK_TIMEOUT_MS = 180_000;
export const KIOSK_WARNING_MS = 20_000;

export function useInactivityReset({ enabled, onReset, timeoutMs = KIOSK_TIMEOUT_MS, warningMs = KIOSK_WARNING_MS }: {
  enabled: boolean;
  onReset: () => void;
  timeoutMs?: number;
  warningMs?: number;
}) {
  const deadlineRef = useRef(0);
  const resetRef = useRef(onReset);
  const [remainingMs, setRemainingMs] = useState(timeoutMs);
  const [warningVisible, setWarningVisible] = useState(false);

  useEffect(() => {
    resetRef.current = onReset;
  }, [onReset]);

  const continueSession = useCallback(() => {
    deadlineRef.current = Date.now() + timeoutMs;
    setRemainingMs(timeoutMs);
    setWarningVisible(false);
  }, [timeoutMs]);

  const resetNow = useCallback(() => {
    setWarningVisible(false);
    deadlineRef.current = Date.now() + timeoutMs;
    resetRef.current();
  }, [timeoutMs]);

  useEffect(() => {
    if (!enabled) return;
    deadlineRef.current = Date.now() + timeoutMs;
    const events: Array<keyof WindowEventMap> = ["pointerdown", "touchstart", "keydown"];
    events.forEach((event) => window.addEventListener(event, continueSession, { passive: true }));
    const evaluate = () => {
      const remaining = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(remaining);
      setWarningVisible(remaining > 0 && remaining <= warningMs);
      if (remaining === 0) resetNow();
    };
    const timer = window.setInterval(evaluate, 1000);
    document.addEventListener("visibilitychange", evaluate);
    return () => {
      window.clearInterval(timer);
      events.forEach((event) => window.removeEventListener(event, continueSession));
      document.removeEventListener("visibilitychange", evaluate);
    };
  }, [continueSession, enabled, resetNow, timeoutMs, warningMs]);

  return { warningVisible, remainingMs, continueSession, resetNow };
}
