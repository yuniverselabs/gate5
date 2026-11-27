export type ConstellationMessage = { id: string; direction: string; status: string; created_at: string };
export type ConstellationRevision = { message_id: string; action: string; created_at: string };

export function constellationNodes(messages: ConstellationMessage[], revisions: ConstellationRevision[]) {
  return messages.map((message, index) => {
    let hash = 2166136261;
    for (const character of message.id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
    const angle = index * 2.399963229728653 + (hash % 100) / 500;
    const distance = 14 + Math.sqrt(index + 1) * 10;
    return {
      ...message,
      x: Math.max(8, Math.min(92, 50 + Math.cos(angle) * distance)),
      y: Math.max(8, Math.min(92, 50 + Math.sin(angle) * distance)),
      revisions: revisions.filter((revision) => revision.message_id === message.id),
    };
  });
}
