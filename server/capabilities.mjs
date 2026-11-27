import { requireThat } from "./db.mjs";

export const capabilityNames = [
  "relay_enabled",
  "new_agent_invites_enabled",
  "agent_read_enabled",
  "agent_write_enabled",
  "translator_enabled",
  "ai_interpretation_enabled",
  "outbound_replies_enabled",
  "public_agent_art_enabled",
];

export const sensitiveCapabilities = new Set([
  "relay_enabled",
  "new_agent_invites_enabled",
  "agent_read_enabled",
  "agent_write_enabled",
  "ai_interpretation_enabled",
  "outbound_replies_enabled",
  "public_agent_art_enabled",
]);

export function capabilityState(row) {
  return Object.fromEntries(
    capabilityNames.map((name) => [name, row[name] === 1]),
  );
}

export function systemMode(row) {
  if (row.emergency_paused) return "paused";
  if (row.relay_enabled && (row.agent_read_enabled || row.agent_write_enabled))
    return "pilot";
  return "safe_public";
}

export function requireCapability(row, name, message) {
  requireThat(!row.emergency_paused && row[name] === 1, 503, message);
}

export function requireExternalRelay(row) {
  requireThat(
    process.env.RELAY_EXTERNAL_ACCESS_ENABLED === "true" &&
      !row.emergency_paused &&
      row.relay_enabled === 1 &&
      !row.maintenance_mode,
    503,
    "External Relay is closed.",
  );
}
