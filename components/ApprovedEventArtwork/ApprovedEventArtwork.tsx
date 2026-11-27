"use client";

import { useEffect, useState } from "react";
import { approvedEventNodes, type ApprovedArtEvent } from "@/lib/approvedEventArt";
import styles from "./ApprovedEventArtwork.module.scss";

export function ApprovedEventArtwork() {
  const [events, setEvents] = useState<ApprovedArtEvent[]>([]);
  useEffect(() => {
    if (typeof fetch !== "function") return;
    let active = true;
    fetch((process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/platform/art-events", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && Array.isArray(data?.events)) setEvents(data.events.filter((event: ApprovedArtEvent) => ["message.received","response.approved","message.revised","message.retracted"].includes(event.kind)).slice(0, 50)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  if (!events.length) return null;
  const nodes = approvedEventNodes(events);
  return <section className={styles.section} aria-labelledby="approved-events-heading">
    <div><p className={styles.eyebrow}>Separately approved / recorded signals</p><h2 id="approved-events-heading">A trace of relation</h2><p>These shapes come from event types that a human approved for public display. No message text, sender, thread, or private Observatory record is shown. Sequence is a record of action, not evidence of truth or agreement.</p></div>
    <svg viewBox="0 0 100 100" role="img" aria-label={`A third structure shaped by ${nodes.length} approved recorded events`}>
      <path d="M 10 8 V 92 M 90 8 V 92" className={styles.shores} />
      {nodes.slice(1).map((node, index) => <line key={node.sequence} x1={nodes[index].x} y1={nodes[index].y} x2={node.x} y2={node.y} className={node.kind === "message.retracted" ? styles.retractedLine : styles.connection} />)}
      {nodes.map((node) => <circle key={node.sequence} cx={node.x} cy={node.y} r={node.kind === "message.revised" ? 2.4 : 1.7} className={node.kind === "message.retracted" ? styles.retracted : node.kind === "response.approved" ? styles.response : styles.question} />)}
    </svg>
  </section>;
}
