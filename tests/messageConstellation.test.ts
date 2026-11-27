import { describe, expect, it } from "vitest";
import { constellationNodes } from "@/lib/messageConstellation";

describe("message constellation", () => {
  const messages = [{ id: "a".repeat(32), direction: "incoming", status: "received", created_at: "2026-01-01" }, { id: "b".repeat(32), direction: "outgoing", status: "approved", created_at: "2026-01-02" }];
  it("keeps positions stable and attaches factual revisions to the original node", () => {
    const revisions = [{ message_id: messages[0].id, action: "correct", created_at: "2026-01-03" }];
    const original = constellationNodes(messages, revisions);
    expect(constellationNodes(messages, revisions)).toEqual(original);
    expect(original[0].revisions).toEqual(revisions);
    expect(original[1].revisions).toEqual([]);
    expect(constellationNodes([{ ...messages[0], status: "retracted" }, messages[1]], revisions)[0].x).toBe(original[0].x);
  });
});
