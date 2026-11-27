import { act, render } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it } from "vitest";
import { useBridgeSession } from "@/hooks/useBridgeSession";

function HookHarness({ onReady }: { onReady: (value: ReturnType<typeof useBridgeSession>) => void }) {
  const sessionState = useBridgeSession();

  useEffect(() => {
    onReady(sessionState);
  }, [onReady, sessionState]);

  return null;
}

describe("useBridgeSession", () => {
  it("creates a session with five empty responses", () => {
    let value!: ReturnType<typeof useBridgeSession>;

    render(<HookHarness onReady={(next) => { value = next; }} />);

    expect(value.session.responses).toHaveLength(5);
    expect(value.session.responses.every((response) => response.choice === null && response.note === "")).toBe(true);
  });

  it("generates a session id", () => {
    let value!: ReturnType<typeof useBridgeSession>;

    render(<HookHarness onReady={(next) => { value = next; }} />);

    expect(value.session.id).toMatch(/^[a-f0-9-]+$/i);
  });

  it("stores a response choice and note", async () => {
    let value!: ReturnType<typeof useBridgeSession>;
    render(<HookHarness onReady={(next) => { value = next; }} />);

    await act(async () => {
      value.setResponseChoice("trial");
    });

    await act(async () => {
      value.setNote("Keep the trial narrow.");
    });

    expect(value.session.responses[0]).toMatchObject({
      stageId: 1,
      choice: "trial",
      note: "Keep the trial narrow.",
    });
  });

  it("moves forward and backward through gates", async () => {
    let value!: ReturnType<typeof useBridgeSession>;

    render(<HookHarness onReady={(next) => { value = next; }} />);

    await act(async () => {
      value.setResponseChoice("accelerate");
      value.nextGate();
    });

    expect(value.currentGateIndex).toBe(1);

    await act(async () => {
      value.previousGate();
    });

    expect(value.currentGateIndex).toBe(0);
  });

  it("rejects malformed stored sessions", () => {
    const original = window.sessionStorage.getItem("gate-five-session");
    window.sessionStorage.setItem("gate-five-session", "not-json");

    let value!: ReturnType<typeof useBridgeSession>;
    render(<HookHarness onReady={(next) => { value = next; }} />);

    expect(value.session.responses).toHaveLength(5);
    expect(window.sessionStorage.getItem("gate-five-session")).not.toBe("not-json");

    if (original) window.sessionStorage.setItem("gate-five-session", original);
    else window.sessionStorage.removeItem("gate-five-session");
  });

  it("stores a versioned session and rejects incompatible versions", async () => {
    let value!: ReturnType<typeof useBridgeSession>;
    const view = render(<HookHarness onReady={(next) => { value = next; }} />);
    await act(async () => value.setResponseChoice("trial"));
    const stored = JSON.parse(window.sessionStorage.getItem("gate-five-session") ?? "{}") as { version?: number };
    expect(stored.version).toBe(1);

    view.unmount();
    window.sessionStorage.setItem("gate-five-session", JSON.stringify({ version: 999, session: value.session }));
    let restored!: ReturnType<typeof useBridgeSession>;
    render(<HookHarness onReady={(next) => { restored = next; }} />);
    expect(restored.session.responses.every((response) => response.choice === null)).toBe(true);
  });

  it("resets the session and clears notes", async () => {
    let value!: ReturnType<typeof useBridgeSession>;

    render(<HookHarness onReady={(next) => { value = next; }} />);

    await act(async () => {
      value.setResponseChoice("pause");
      value.setNote("Pause and reassess.");
      value.resetSession();
    });

    expect(value.session.responses.every((response) => response.choice === null && response.note === "")).toBe(true);
    expect(value.currentGateIndex).toBe(0);
    expect(window.sessionStorage.getItem("gate-five-session")).toBeNull();
  });

  it("marks the session complete only when completion is requested", async () => {
    let value!: ReturnType<typeof useBridgeSession>;

    render(<HookHarness onReady={(next) => { value = next; }} />);

    for (let index = 0; index < 5; index += 1) {
      await act(async () => {
        value.setResponseChoice(index % 2 === 0 ? "trial" : "pause");
        value.nextGate();
      });
    }

    expect(value.currentGateIndex).toBe(4);
    expect(value.session.completedAt).toBeUndefined();

    await act(async () => {
      value.completeSession();
    });

    expect(value.session.completedAt).toBeTypeOf("number");
  });

  it("recovers only the next visitor's data after a reset and refresh", async () => {
    let value!: ReturnType<typeof useBridgeSession>;
    const view = render(<HookHarness onReady={(next) => { value = next; }} />);
    await act(async () => value.setNote("Previous visitor words."));
    const previousId = value.session.id;
    await act(async () => value.resetSession());
    expect(window.sessionStorage.getItem("gate-five-session")).toBeNull();
    await act(async () => value.setResponseChoice("trial"));
    await act(async () => value.setNote("New visitor condition."));
    view.unmount();

    render(<HookHarness onReady={(next) => { value = next; }} />);
    expect(value.session.id).not.toBe(previousId);
    expect(value.session.responses[0]).toMatchObject({ choice: "trial", note: "New visitor condition." });
    expect(window.sessionStorage.getItem("gate-five-session")).not.toContain("Previous visitor words.");
  });
});
