import { describe, expect, it } from "vitest";
import { approvedEventNodes } from "@/lib/approvedEventArt";

describe("approved event artwork", () => {
  it("changes the third structure for revision and retraction without using private text", () => {
    const base = [{ kind: "message.received" as const, sequence: 0 }, { kind: "response.approved" as const, sequence: 1 }];
    const original = approvedEventNodes(base);
    expect(approvedEventNodes(base)).toEqual(original);
    const revised = approvedEventNodes([base[0], { kind: "message.revised", sequence: 1 }]);
    expect(revised[1].x).not.toBe(original[1].x);
    expect(approvedEventNodes([{ kind: "message.retracted", sequence: 0 }])[0].kind).toBe("message.retracted");
  });
});
