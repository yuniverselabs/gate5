"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  GATE_COUNT,
  type BridgeSession,
  type ResponseChoice,
  type StageResponse,
  createBridgeSession,
  isResponseChoice,
} from "@/lib/evidenceGates";
import { SESSION_SCHEMA_VERSION } from "@/lib/sessionStorage";

const STORAGE_KEY = "gate-five-session";

function hasValidSessionData(value: unknown): value is BridgeSession {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== "string" || typeof candidate.startedAt !== "number") return false;
  if (candidate.completedAt !== undefined && typeof candidate.completedAt !== "number") return false;
  if (!Array.isArray(candidate.responses)) return false;

  return candidate.responses.length === GATE_COUNT && candidate.responses.every((response) => {
    if (!response || typeof response !== "object") return false;
    const entry = response as Record<string, unknown>;
    if (typeof entry.stageId !== "number") return false;
    if (typeof entry.note !== "string") return false;
    if (entry.choice !== null && !isResponseChoice(entry.choice)) return false;
    return entry.stageId >= 1 && entry.stageId <= GATE_COUNT;
  });
}

function readStoredSession(): BridgeSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const stored = JSON.parse(raw) as { version?: unknown; session?: unknown };
    if (stored.version !== SESSION_SCHEMA_VERSION || !hasValidSessionData(stored.session)) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    const parsed = stored.session;

    return {
      id: parsed.id,
      startedAt: parsed.startedAt,
      completedAt: parsed.completedAt,
      responses: parsed.responses.map((response) => ({
        stageId: response.stageId,
        choice: response.choice,
        note: response.note ?? "",
      })),
    };
  } catch {
    window.sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function writeSession(session: BridgeSession) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SESSION_SCHEMA_VERSION, session }));
}

export function useBridgeSession(recoverStoredSession = true) {
  const [session, setSession] = useState<BridgeSession>(() => (recoverStoredSession ? readStoredSession() : null) ?? createBridgeSession());
  const [currentGateIndex, setCurrentGateIndex] = useState<number>(() => {
    const stored = recoverStoredSession ? readStoredSession() : null;
    if (!stored) return 0;
    const nextIncomplete = stored.responses.findIndex((response) => response.choice === null);
    return nextIncomplete === -1 ? GATE_COUNT - 1 : nextIncomplete;
  });
  const shouldPersist = useRef(true);

  const currentResponse = useMemo(
    () => session.responses[currentGateIndex] ?? { stageId: currentGateIndex + 1, choice: null, note: "" },
    [currentGateIndex, session.responses],
  );

  const updateResponse = useCallback((updater: (response: StageResponse) => StageResponse) => {
    // A fresh visitor's first edit resumes recovery after the previous session was cleared.
    shouldPersist.current = true;
    setSession((current) => {
      const nextResponses = current.responses.map((response, index) =>
        index === currentGateIndex ? updater(response) : response,
      );
      const next = { ...current, responses: nextResponses };
      if (shouldPersist.current) writeSession(next);
      return next;
    });
  }, [currentGateIndex]);

  const setResponseChoice = useCallback((choice: ResponseChoice | null) => {
    updateResponse((response) => ({ ...response, choice }));
  }, [updateResponse]);

  const setNote = useCallback((note: string) => {
    updateResponse((response) => ({ ...response, note }));
  }, [updateResponse]);

  const openGate = useCallback((gateIndex: number) => {
    setCurrentGateIndex(Math.min(Math.max(gateIndex, 0), GATE_COUNT - 1));
  }, []);

  const nextGate = useCallback(() => {
    setCurrentGateIndex((index) => (index >= GATE_COUNT - 1 ? index : index + 1));
  }, []);

  const previousGate = useCallback(() => {
    setCurrentGateIndex((index) => Math.max(index - 1, 0));
  }, []);

  const completeSession = useCallback(() => {
    setSession((current) => {
      const next = { ...current, completedAt: Date.now() };
      if (shouldPersist.current) writeSession(next);
      return next;
    });
    setCurrentGateIndex(GATE_COUNT - 1);
  }, []);

  const clearInvalidSessions = useCallback(() => {
    const stored = readStoredSession();
    if (!stored) return;
    setSession(stored);
    const nextIncomplete = stored.responses.findIndex((response) => response.choice === null);
    setCurrentGateIndex(nextIncomplete === -1 ? GATE_COUNT - 1 : nextIncomplete);
  }, []);

  const resetSession = useCallback(() => {
    shouldPersist.current = false;
    const fresh = createBridgeSession();
    setSession(fresh);
    setCurrentGateIndex(0);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const restoreSession = useCallback(() => {
    const stored = readStoredSession();
    if (!stored) {
      const fresh = createBridgeSession();
      if (shouldPersist.current) writeSession(fresh);
      setSession(fresh);
      setCurrentGateIndex(0);
      return;
    }

    if (shouldPersist.current) writeSession(stored);
    setSession(stored);
    const nextIncomplete = stored.responses.findIndex((response) => response.choice === null);
    setCurrentGateIndex(nextIncomplete === -1 ? GATE_COUNT - 1 : nextIncomplete);
  }, []);

  return useMemo(() => ({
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
    restoreSession,
    clearInvalidSessions,
  }), [session, currentGateIndex, currentResponse, setResponseChoice, setNote, nextGate, previousGate, openGate, completeSession, resetSession, restoreSession, clearInvalidSessions]);
}
