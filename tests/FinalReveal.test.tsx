import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FinalReveal } from "@/components/FinalReveal/FinalReveal";
import type { BridgeSession } from "@/lib/evidenceGates";

const session: BridgeSession = {
  id: "final-reveal-session",
  startedAt: 1,
  completedAt: 2,
  responses: ["trial", "more", "trial", "accelerate", "pause"].map((choice, index) => ({
    stageId: index + 1,
    choice: choice as "trial" | "more" | "accelerate" | "pause",
    note: index === 1 ? "Independent access must continue." : "",
  })),
};

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null);
});

describe("FinalReveal", () => {
  it("preserves the final gate conditions even when every gate has visitor words", () => {
    const withWords = { ...session, responses: session.responses.map((response) => ({ ...response, note: `Condition at gate ${response.stageId}.` })) };
    render(<FinalReveal session={withWords} onReview={vi.fn()} onReturnToGateFive={vi.fn()} onRestart={vi.fn()} />);
    const conditions = screen.getByRole("list");
    expect(conditions).toHaveTextContent("Keep rollback power available even after movement begins.");
    expect(conditions).toHaveTextContent("Condition at gate 5.");
    expect(conditions.querySelectorAll("li")).toHaveLength(10);
  });

  it("presents the interpretation, accessible narrative, and expandable brief", async () => {
    const user = userEvent.setup();
    render(<FinalReveal session={session} onReview={vi.fn()} onReturnToGateFive={vi.fn()} onRestart={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "This is the crossing you allowed to take shape." })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Earned movement" })).toBeVisible();
    expect(screen.getByText(/The recommended path is Earned movement/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "View full brief" }));
    expect(screen.getByRole("heading", { name: "Decision Brief" })).toBeVisible();
    expect(screen.getByText(/Your condition: Independent access must continue/)).toBeVisible();
  });

  it("copies the exact generated brief and announces success", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<FinalReveal session={session} onReview={vi.fn()} onReturnToGateFive={vi.fn()} onRestart={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "View full brief" }));
    await user.click(screen.getByRole("button", { name: "Copy decision brief" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("SESSION BRIEF"));
    expect(screen.getByText("Decision brief copied.")).toHaveAttribute("role", "status");
  });
});
