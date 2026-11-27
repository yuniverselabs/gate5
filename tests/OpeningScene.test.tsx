import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { OpeningScene } from "@/components/OpeningScene/OpeningScene";

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null);
});

describe("OpeningScene", () => {
  it("explains the purpose and the three-step experience before entry", () => {
    render(<OpeningScene />);
    expect(screen.getByText("How the crossing works")).toBeVisible();
    expect(screen.getByText(/reflective interactive artwork, not a test/i)).toBeVisible();
    expect(screen.getByText(/Each choice changes the bridge/i)).toBeVisible();
    expect(screen.getByText(/responses stay in this browser/i)).toBeVisible();
  });

  it("reveals a concise about panel from the keyboard", async () => {
    const user = userEvent.setup();
    render(<OpeningScene />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "About the work" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText(/Five gates ask you/i)).toBeVisible();
    expect(screen.getByRole("button", { name: "Close about" })).toHaveAttribute("aria-expanded", "true");
  });

  it("opens Gate One from the keyboard", async () => {
    const user = userEvent.setup();
    render(<OpeningScene />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Enter Gate One" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "A limited trial succeeds" })).toHaveFocus();
  });
});
