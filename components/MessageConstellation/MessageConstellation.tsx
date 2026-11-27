import { constellationNodes, type ConstellationMessage, type ConstellationRevision } from "@/lib/messageConstellation";
import styles from "./MessageConstellation.module.scss";

export function MessageConstellation({ messages, revisions, onSelect }: { messages: ConstellationMessage[]; revisions: ConstellationRevision[]; onSelect: (id: string) => void }) {
  const nodes = constellationNodes(messages, revisions);
  if (!nodes.length) return <p>No recorded messages in this thread.</p>;
  return <div className={styles.shell}>
    <svg viewBox="0 0 100 100" role="img" aria-label={`Constellation of ${nodes.length} recorded messages and ${revisions.length} revisions`}>
      {nodes.slice(1).map((node, index) => <line key={node.id} x1={nodes[index].x} y1={nodes[index].y} x2={node.x} y2={node.y} className={node.status === "retracted" ? styles.inactiveLine : styles.line} />)}
      {nodes.map((node) => <g key={node.id}><circle cx={node.x} cy={node.y} r={node.revisions.length ? 2.3 : 1.6} className={node.status === "retracted" ? styles.inactive : node.direction === "outgoing" ? styles.reply : styles.origin} />{node.revisions.some((revision) => revision.action === "correct") && <circle cx={node.x} cy={node.y} r="4" className={styles.revised} />}</g>)}
    </svg>
    <ol className={styles.evidence}>{nodes.map((node, index) => <li key={node.id}><button onClick={() => onSelect(node.id)}>Message {index + 1}: {node.direction}, {node.status}{node.revisions.length ? `, ${node.revisions.map((revision) => revision.action).join(" and ")}` : ""} · {node.created_at}</button></li>)}</ol>
    <p>Positions are deterministic from record IDs and sequence. Lines show sequence, not agreement or truth. Select a record to inspect its original text.</p>
  </div>;
}
