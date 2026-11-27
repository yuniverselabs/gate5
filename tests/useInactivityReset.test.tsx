import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useInactivityReset } from "@/hooks/useInactivityReset";

afterEach(() => {
  vi.useRealTimers();
});

describe("useInactivityReset", () => {
  it("warns before the deadline and resets at zero", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-28T12:00:00Z"));
    const onReset = vi.fn();
    const { result } = renderHook(() => useInactivityReset({
      enabled: true,
      onReset,
      timeoutMs: 3_000,
      warningMs: 1_000,
    }));

    act(() => vi.advanceTimersByTime(2_000));
    expect(result.current.warningVisible).toBe(true);
    expect(result.current.remainingMs).toBe(1_000);

    act(() => vi.advanceTimersByTime(1_000));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("restarts the deadline after meaningful visitor input", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-28T12:00:00Z"));
    const onReset = vi.fn();
    renderHook(() => useInactivityReset({ enabled: true, onReset, timeoutMs: 3_000, warningMs: 1_000 }));

    act(() => vi.advanceTimersByTime(2_000));
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" })));
    act(() => vi.advanceTimersByTime(2_000));
    expect(onReset).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1_000));
    expect(onReset).toHaveBeenCalledOnce();
  });
});
