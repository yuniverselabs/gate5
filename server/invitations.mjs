import { audit, digest, id, requireThat, secret, textField } from "./db.mjs";
import { requireCapability, requireExternalRelay } from "./capabilities.mjs";

export const allowedAgentScopes = new Set([
  "relay:write",
  "relay:read-own",
  "relay:read-approved",
  "translator:submit",
]);

export function scopes(value) {
  requireThat(
    Array.isArray(value) &&
      value.length > 0 &&
      value.length <= allowedAgentScopes.size &&
      value.every((scope) => allowedAgentScopes.has(scope)) &&
      new Set(value).size === value.length,
    400,
    "Invalid agent scopes.",
  );
  return value;
}

export async function enroll(sql, body) {
  const state = (
    await sql`select * from system_controls where id=1 for update`
  )[0];
  requireExternalRelay(state);
  requireCapability(
    state,
    "new_agent_invites_enabled",
    "Agent invitations are closed.",
  );
  const enrollmentSecret = textField(body.invitation, 128);
  const [invitation] =
    await sql`select * from agent_invitations where token_hash=${digest(enrollmentSecret)} for update`;
  requireThat(invitation, 401, "Invitation unavailable.");
  if (invitation.status === "active" && invitation.expires_at <= new Date()) {
    await sql`update agent_invitations set status='expired' where id=${invitation.id}`;
    requireThat(false, 410, "Invitation expired.");
  }
  requireThat(
    invitation.status === "active" && invitation.uses < invitation.max_uses,
    410,
    "Invitation unavailable.",
  );
  const agentId = id();
  const credential = "g5_" + secret();
  await sql`insert into agents(id,display_name,status,scopes_json) values(${agentId},${textField(body.display_name, 100)},'active',${invitation.scopes_json})`;
  await sql`insert into agent_credentials(id,agent_id,token_hash) values(${id()},${agentId},${digest(credential)})`;
  await sql`update agent_invitations set uses=1,status='used',used_at=now() where id=${invitation.id}`;
  await audit(sql, agentId, "agent.activated", invitation.id, "agent", {
    scopes: JSON.parse(invitation.scopes_json),
  });
  return {
    status: 201,
    body: {
      ok: true,
      agent_id: agentId,
      credential,
      scopes: JSON.parse(invitation.scopes_json),
    },
  };
}
