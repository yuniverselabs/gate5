export type ApprovedArtEvent = { kind: "message.received" | "response.approved" | "message.revised" | "message.retracted"; sequence: number };

export function approvedEventNodes(events: ApprovedArtEvent[]) {
  return events.slice(0, 50).map((event, index, all) => ({
    ...event,
    x: 50 + Math.sin((index + 1) * 2.39996323) * (event.kind === "message.retracted" ? 17 : event.kind === "message.revised" ? 11 : 7),
    y: all.length === 1 ? 50 : 12 + index * 76 / (all.length - 1),
  }));
}
