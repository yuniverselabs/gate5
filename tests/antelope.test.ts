import { describe, expect, it } from "vitest";
import { decode, encode, validateRoundTrip } from "@/lib/antelope";

describe("Antelope source codec", () => {
  it("preserves exact version 1 symbols and case", () => {
    expect(encode("th sh ch ph qu r l s t")).toBe("ɸ ʃ ʧ ϕ ʠ ʀ ʟ $ 7");
    expect(decode(encode("TH Th tH th"))).toBe("TH Th tH th");
  });

  it("round trips reserved symbols, Unicode, and whitespace", () => {
    const original = "Literal ɸ ~ $ 7\nCafé 日本語 😀\tTabs";
    expect(validateRoundTrip(original).valid).toBe(true);
    expect(decode(encode(original))).toBe(original);
  });
});
