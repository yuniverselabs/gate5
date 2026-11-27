// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { OtherShore } from "@/components/OtherShore/OtherShore";

class ResizeObserverMock { observe() {} disconnect() {} }

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => vi.restoreAllMocks());

describe("The Other Shore canvas fallback", () => {
  it("keeps controls and a text equivalent when Canvas is unavailable", () => {
    render(<OtherShore />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("unresolved gap");
    fireEvent.change(screen.getByRole("textbox", { name: "An uncertainty to place in the field" }), { target: { value: "Can we return?" } });
    fireEvent.click(screen.getByRole("button", { name: "Question" }));
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 simulated interaction events");
    fireEvent.click(screen.getByRole("button", { name: "Artist / developer details" }));
    expect(screen.getByText("Renderer: Text fallback")).toBeTruthy();
    expect(screen.getByText("Reduced motion: on")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("0 simulated interaction events");
    expect((screen.getByRole("textbox", { name: "An uncertainty to place in the field" }) as HTMLTextAreaElement).value).toBe("");
  });
});
