import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdSlot } from "@/components/AdSlot/AdSlot";
import { adPlacementReady, monetizationConfig } from "@/lib/monetization";

describe("disabled advertising", () => {
  it("renders no slot or script and cannot request ads", () => {
    expect(monetizationConfig.adsEnabled).toBe(false);
    expect(adPlacementReady("1234567890", true)).toBe(false);
    const { container } = render(<AdSlot placementId="1234567890" consentGranted />);
    expect(container.innerHTML).toBe("");
    expect(document.querySelector("script[src*='googlesyndication']")).toBeNull();
  });
});
