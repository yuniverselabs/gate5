import {
  audit,
  digest,
  id,
  matchesPassword,
  one,
  passwordHash,
  requireThat,
  secret,
  textField,
} from "./db.mjs";
import {
  capabilityNames,
  capabilityState,
  requireCapability,
  sensitiveCapabilities,
  systemMode,
} from "./capabilities.mjs";
import { allowedAgentScopes, scopes } from "./invitations.mjs";
import { createArtwork } from "./gallery.mjs";

const ownerOnly = new Set([
  "controls",
  "emergency",
  "budgets",
  "dashboard",
  "agents",
  "invitations",
  "members",
  "audit",
  "art-events",
]);
const operationalControls = [
  "relay_paused",
  "outbound_paused",
  "models_paused",
  "publication_paused",
  "maintenance_mode",
];

function cookie(token, request, clear = false) {
  const secure =
    process.env.VERCEL || new URL(request.url).protocol === "https:";
  return {
    "Set-Cookie": `g5_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear ? 0 : 28800}${secure ? "; Secure" : ""}`,
  };
}

async function issueSession(sql, memberId, request) {
  const token = secret();
  const csrf = secret();
  await sql`insert into operator_sessions(token_hash,member_id,csrf) values (${digest(token)},${memberId},${csrf})`;
  return { body: { ok: true, csrf }, headers: cookie(token, request) };
}

async function dashboard(sql, state) {
  const [metrics] = await sql`select
    (select count(*)::int from agents where status='active') active_agents,
    (select count(*)::int from relay_messages where created_at>=date_trunc('day',now())) messages_today,
    (select count(*)::int from relay_messages where direction='incoming' and status='received') messages_requiring_review,
    (select count(*)::int from message_translations where method='model-hypothesis' and created_at>=date_trunc('day',now())) ai_calls_today,
    (select coalesce(sum(octet_length(bytes)),0)::bigint from private_assets) storage_bytes,
    (select count(*)::int from gallery_artworks) gallery_image_count`;
  return {
    mode: systemMode(state),
    external_agents_can_access:
      process.env.RELAY_EXTERNAL_ACCESS_ENABLED === "true" &&
      state.relay_enabled === 1 &&
      !state.emergency_paused &&
      (state.agent_read_enabled === 1 || state.agent_write_enabled === 1),
    capabilities: capabilityState(state),
    metrics: {
      ...metrics,
      estimated_monthly_ai_spend_cents: 0,
      monthly_ai_cost_ceiling_cents: state.global_monthly_ai_cost_cents,
    },
  };
}

async function read(sql, member, section, key, action) {
  if (section === "me" && !key) {
    const { csrf, ...operator } = member;
    return { operator, csrf };
  }
  if (!key) {
    switch (section) {
      case "controls": {
        const state = one(await sql`select * from system_controls where id=1`);
        return {
          controls: state,
          mode: systemMode(state),
          capabilities: capabilityState(state),
        };
      }
      case "dashboard": {
        const state = one(await sql`select * from system_controls where id=1`);
        return { dashboard: await dashboard(sql, state) };
      }
      case "agents":
        return {
          agents:
            await sql`select a.id,a.display_name,a.status,a.scopes_json,a.rate_limit_per_minute,a.rate_limit_per_hour,a.rate_limit_per_day,a.max_active_threads,a.created_at,
            (select count(*)::int from relay_messages m where m.agent_id=a.id and m.created_at>=now()-interval '24 hours') messages_last_24h
            from agents a order by a.created_at desc`,
        };
      case "invitations":
        await sql`update agent_invitations set status='expired' where status='active' and expires_at<=now()`;
        return {
          invitations:
            await sql`select id,label,scopes_json,expires_at,max_uses,uses,status,created_at,used_at from agent_invitations order by created_at desc limit 100`,
        };
      case "members":
        return {
          members:
            await sql`select id,username,role,active,created_at from observatory_members order by created_at`,
        };
      case "audit":
        return {
          events:
            await sql`select * from audit_events order by created_at desc limit 100`,
        };
      case "art-events":
        return {
          events:
            await sql`select e.id,e.kind,e.message_id,e.public_approved,e.created_at,m.status as message_status from art_events e join relay_messages m on m.id=e.message_id order by e.created_at desc limit 100`,
        };
      case "gallery":
        return {
          items:
            await sql`select id,title,slug,installation,status,rights_basis,publication_consent_id,art_version,seed,event_hash,created_at,published_at from gallery_artworks order by created_at desc limit 100`,
        };
      case "threads":
        return {
          threads:
            await sql`select id,subject,status,created_at,updated_at from relay_threads order by updated_at desc limit 50`,
        };
    }
  }
  if (section === "threads" && key && !action) {
    const thread = one(
      await sql`select id,subject,status,created_at,updated_at from relay_threads where id=${key}`,
    );
    return {
      thread,
      messages:
        await sql`select id,direction,format,content,status,created_at from relay_messages where thread_id=${key} order by created_at,id`,
      drafts:
        await sql`select id,content,status,created_at,approved_at from response_drafts where thread_id=${key} order by created_at desc`,
      translations:
        await sql`select t.message_id,t.method,t.decoded_text,t.interpretation,t.created_at from message_translations t join relay_messages m on m.id=t.message_id where m.thread_id=${key} order by t.created_at`,
      revisions:
        await sql`select r.message_id,r.action,r.replacement_text,r.created_at from message_revisions r join relay_messages m on m.id=r.message_id where m.thread_id=${key} order by r.created_at`,
    };
  }
  if (section === "messages" && action === "receipt") {
    const message = one(
      await sql`select m.id,m.thread_id,m.format,m.status,m.created_at,m.direction,a.display_name as registered_sender from relay_messages m left join agents a on a.id=m.agent_id where m.id=${key}`,
    );
    const translations =
      await sql`select method,created_at from message_translations where message_id=${key}`;
    const [state] =
      await sql`select exists(select 1 from art_events where message_id=${key} and public_approved=1) as public_display_approved,
      (select count(*)::int from relay_messages where thread_id=${message.thread_id} and direction='outgoing' and status='approved') as approved_response_count`;
    return {
      receipt: {
        message,
        translations,
        ...state,
        ai_assistance_recorded: translations.some(
          (item) => item.method === "model-hypothesis",
        ),
        revisions:
          await sql`select action,created_at from message_revisions where message_id=${key}`,
      },
    };
  }
  requireThat(false, 404, "Unknown route.");
}

export async function operator(sql, request, parts, body) {
  const [section, key, action] = parts;
  const write = request.method === "POST";
  if (section === "login" && write && !key) {
    const [member] =
      await sql`select id,password_hash from observatory_members where username=${textField(body.username, 80)} and active=1 for share`;
    requireThat(
      member &&
        matchesPassword(textField(body.password, 256), member.password_hash),
      401,
      "Invalid credentials.",
    );
    await audit(sql, member.id, "operator.login");
    return issueSession(sql, member.id, request);
  }

  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)g5_session=([\w-]{43})(?:;|$)/)?.[1];
  requireThat(token, 401, "Sign in required.");
  const tokenHash = digest(token);
  const [member] =
    await sql`select m.id,m.username,m.role,m.can_approve,s.csrf from operator_sessions s join observatory_members m on m.id=s.member_id
    where s.token_hash=${tokenHash} and m.active=1 and s.issued_at>now()-interval '8 hours' and s.touched_at>now()-interval '30 minutes' for update of s`;
  requireThat(member, 401, "Session expired.");
  await sql`update operator_sessions set touched_at=now() where token_hash=${tokenHash}`;
  const owner = member.role === "owner";
  if (ownerOnly.has(section)) requireThat(owner, 403, "Owner access required.");
  if (!write) return { body: await read(sql, member, section, key, action) };
  requireThat(
    request.headers.get("x-csrf-token") === member.csrf,
    403,
    "Invalid session token.",
  );

  if (section === "logout" && !key) {
    await audit(sql, member.id, "operator.logout");
    await sql`delete from operator_sessions where token_hash=${tokenHash}`;
    return { body: { ok: true }, headers: cookie("", request, true) };
  }
  if (section === "password" && !key) {
    const current = one(
      await sql`select password_hash from observatory_members where id=${member.id} for update`,
    );
    requireThat(
      matchesPassword(
        textField(body.current_password, 256),
        current.password_hash,
      ),
      403,
      "Invalid password.",
    );
    const replacement = textField(body.new_password, 256);
    requireThat(
      replacement.length >= 16,
      400,
      "Choose at least 16 characters.",
    );
    await sql`update observatory_members set password_hash=${passwordHash(replacement)} where id=${member.id}`;
    await sql`delete from operator_sessions where member_id=${member.id}`;
    return issueSession(sql, member.id, request);
  }

  requireThat(member.role !== "viewer", 403, "Write access required.");
  const state = one(
    await sql`select * from system_controls where id=1 for update`,
  );
  const publication = () =>
    requireThat(
      !state.publication_paused && !state.maintenance_mode,
      503,
      "Publication paused.",
    );

  if (section === "controls" && !key) {
    if (operationalControls.includes(body.name)) {
      requireThat(
        typeof body.paused === "boolean",
        400,
        "Invalid operational control.",
      );
      const oldValue = state[body.name] === 1;
      await sql`update system_controls set ${sql(body.name)}=${Number(body.paused)},updated_at=now(),updated_by=${member.id} where id=1`;
      await audit(
        sql,
        member.id,
        "system.operational_control_changed",
        body.name,
        "operator",
        { old: oldValue, new: body.paused },
      );
      return { body: { ok: true } };
    }
    requireThat(
      capabilityNames.includes(body.name) && typeof body.enabled === "boolean",
      400,
      "Invalid capability.",
    );
    if (body.enabled && sensitiveCapabilities.has(body.name))
      requireThat(
        body.confirmation === `OPEN ${body.name}`,
        409,
        "Explicit confirmation required.",
      );
    const oldValue = state[body.name] === 1;
    await sql`update system_controls set ${sql(body.name)}=${Number(body.enabled)},updated_at=now(),updated_by=${member.id} where id=1`;
    const updated = { ...state, [body.name]: Number(body.enabled) };
    await sql`update system_controls set system_mode=${systemMode(updated)} where id=1`;
    const actionName =
      body.name === "translator_enabled"
        ? body.enabled
          ? "translator.enabled"
          : "translator.disabled"
        : body.name === "relay_enabled"
          ? body.enabled
            ? "relay.opened"
            : "relay.closed"
          : "system.capability_changed";
    await audit(sql, member.id, actionName, body.name, "operator", {
      old: oldValue,
      new: body.enabled,
    });
  } else if (section === "emergency" && !key) {
    requireThat(
      typeof body.paused === "boolean",
      400,
      "Invalid emergency state.",
    );
    if (body.paused) {
      await sql`update system_controls set emergency_paused=1,system_mode='paused',relay_enabled=0,new_agent_invites_enabled=0,agent_read_enabled=0,agent_write_enabled=0,ai_interpretation_enabled=0,outbound_replies_enabled=0,public_agent_art_enabled=0,relay_paused=1,outbound_paused=1,updated_at=now(),updated_by=${member.id} where id=1`;
    } else {
      await sql`update system_controls set emergency_paused=0,system_mode='safe_public',updated_at=now(),updated_by=${member.id} where id=1`;
    }
    await audit(
      sql,
      member.id,
      body.paused ? "system.paused" : "system.resumed",
      null,
      "operator",
      { old: Boolean(state.emergency_paused), new: body.paused },
    );
  } else if (section === "budgets" && !key) {
    const daily = Number(body.global_daily_message_ceiling);
    const ai = Number(body.global_ai_interpretation_ceiling);
    const cost = Number(body.global_monthly_ai_cost_cents);
    requireThat(
      Number.isInteger(daily) &&
        daily >= 1 &&
        daily <= 10000 &&
        Number.isInteger(ai) &&
        ai >= 0 &&
        ai <= 1000 &&
        Number.isInteger(cost) &&
        cost >= 0 &&
        cost <= 1000000,
      400,
      "Invalid budget limits.",
    );
    await sql`update system_controls set global_daily_message_ceiling=${daily},global_ai_interpretation_ceiling=${ai},global_monthly_ai_cost_cents=${cost},updated_at=now(),updated_by=${member.id} where id=1`;
    await audit(sql, member.id, "system.budgets_changed", null, "operator", {
      daily,
      ai,
      cost,
    });
  } else if (section === "members" && !key) {
    requireThat(
      /^[\w.-]{3,80}$/.test(textField(body.username, 80)) &&
        ["owner", "curator", "viewer"].includes(body.role),
      400,
      "Invalid member.",
    );
    const password = secret();
    const memberId = id();
    await sql`insert into observatory_members(id,username,password_hash,role) values(${memberId},${body.username},${passwordHash(password)},${body.role})`;
    await audit(sql, member.id, "operator.invited", memberId);
    return {
      status: 201,
      body: { member_id: memberId, temporary_password: password },
    };
  } else if (section === "members" && action === "revoke") {
    requireThat(key !== member.id, 409, "Cannot revoke current account.");
    one(
      await sql`update observatory_members set active=0 where id=${key} returning id`,
    );
    await audit(sql, member.id, "operator.revoked", key);
  } else if (section === "invitations" && !key) {
    requireCapability(
      state,
      "new_agent_invites_enabled",
      "Agent invitations are closed.",
    );
    const label = textField(body.label, 100);
    const grantedScopes = scopes(body.scopes);
    const hours = Number(body.expires_in_hours ?? 24);
    requireThat(
      Number.isInteger(hours) && hours >= 1 && hours <= 168,
      400,
      "Invalid invitation expiry.",
    );
    const invitationId = id();
    const invitationSecret = "invite_" + secret();
    await sql`insert into agent_invitations(id,label,token_hash,scopes_json,expires_at,created_by) values(${invitationId},${label},${digest(invitationSecret)},${JSON.stringify(grantedScopes)},now()+${hours}*interval '1 hour',${member.id})`;
    await audit(sql, member.id, "agent.invited", invitationId, "operator", {
      scopes: grantedScopes,
      expires_in_hours: hours,
    });
    return {
      status: 201,
      body: {
        invitation_id: invitationId,
        invitation_secret: invitationSecret,
      },
    };
  } else if (section === "invitations" && action === "revoke") {
    one(
      await sql`update agent_invitations set status='revoked' where id=${key} and status='active' returning id`,
    );
    await audit(sql, member.id, "agent.invitation_revoked", key);
  } else if (section === "agents" && action === "rotate") {
    const agent = one(
      await sql`select id,status from agents where id=${key} and status in ('active','restricted') for update`,
    );
    const credential = "g5_" + secret();
    await sql`update agent_credentials set revoked_at=now() where agent_id=${agent.id} and revoked_at is null`;
    await sql`insert into agent_credentials(id,agent_id,token_hash) values(${id()},${agent.id},${digest(credential)})`;
    await audit(sql, member.id, "agent.credential_rotated", key);
    return { body: { agent_id: key, credential } };
  } else if (
    section === "agents" &&
    ["restrict", "suspend", "revoke", "activate"].includes(action)
  ) {
    const status = {
      restrict: "restricted",
      suspend: "suspended",
      revoke: "revoked",
      activate: "active",
    }[action];
    one(
      await sql`update agents set status=${status} where id=${key} returning id`,
    );
    if (status === "revoked")
      await sql`update agent_credentials set revoked_at=now() where agent_id=${key}`;
    await audit(sql, member.id, `agent.${status}`, key);
  } else if (section === "threads" && action === "pause") {
    requireThat(
      owner && typeof body.paused === "boolean",
      403,
      "Owner pause required.",
    );
    one(
      await sql`update relay_threads set status=${body.paused ? "paused" : "open"},updated_at=now() where id=${key} and status!='closed' returning id`,
    );
  } else if (section === "threads" && action === "drafts") {
    const draftId = id();
    await sql`insert into response_drafts(id,thread_id,content,created_by) values(${draftId},${key},${textField(body.content, 8192)},${member.id})`;
    return { status: 201, body: { id: draftId } };
  } else if (section === "drafts" && action === "approve") {
    requireThat(owner, 403, "Owner approval required.");
    one(
      await sql`update response_drafts set status='approved',approved_at=now(),approved_by=${member.id} where id=${key} and status='draft' returning id`,
    );
    await audit(sql, member.id, "response.approved", key);
  } else if (section === "drafts" && action === "send") {
    requireThat(owner, 403, "Owner approval required.");
    requireCapability(
      state,
      "outbound_replies_enabled",
      "Outbound replies are closed.",
    );
    requireThat(
      !state.outbound_paused && !state.maintenance_mode,
      503,
      "Outbound replies paused.",
    );
    const draft = one(
      await sql`select d.thread_id,d.content,t.owner_agent_id from response_drafts d join relay_threads t on t.id=d.thread_id join agents a on a.id=t.owner_agent_id where d.id=${key} and d.status='approved' and t.status='open' and a.status='active' for update`,
    );
    const messageId = id();
    await sql`insert into relay_messages(id,thread_id,agent_id,direction,format,content,status) values(${messageId},${draft.thread_id},${draft.owner_agent_id},'outgoing','plain',${draft.content},'approved')`;
    await sql`update response_drafts set status='sent',sent_at=now() where id=${key}`;
    await audit(sql, member.id, "response.sent", messageId);
    return { body: { message_id: messageId } };
  } else if (section === "drafts" && action === "reject") {
    requireThat(owner, 403, "Owner approval required.");
    one(
      await sql`update response_drafts set status='rejected' where id=${key} and status in ('draft','approved') returning id`,
    );
    await audit(sql, member.id, "response.rejected", key);
  } else if (section === "messages" && action === "translation") {
    requireCapability(
      state,
      "translator_enabled",
      "Translator temporarily unavailable.",
    );
    const message = one(
      await sql`select format from relay_messages where id=${key} and direction='incoming'`,
    );
    requireThat(
      ["antelope", "manual", "model-hypothesis"].includes(body.method) &&
        (body.method !== "antelope" || message.format === "antelope"),
      400,
      "Invalid translation method.",
    );
    if (body.method === "model-hypothesis") {
      requireCapability(
        state,
        "ai_interpretation_enabled",
        "AI interpretation is disabled.",
      );
      const [{ count }] =
        await sql`select count(*)::int count from message_translations where method='model-hypothesis' and created_at>=date_trunc('day',now())`;
      requireThat(
        count < state.global_ai_interpretation_ceiling,
        429,
        "AI interpretation ceiling reached.",
      );
    }
    await sql`insert into message_translations(id,message_id,method,decoded_text,interpretation,created_by) values(${id()},${key},${body.method},${textField(body.decoded_text, 8192, true)},${textField(body.interpretation, 8192, true)},${member.id})`;
  } else if (section === "messages" && action === "quarantine") {
    requireThat(
      typeof body.quarantined === "boolean",
      400,
      "Invalid quarantine state.",
    );
    one(
      await sql`update relay_messages set status=${body.quarantined ? "quarantined" : "received"} where id=${key} and direction='incoming' and status in ('received','quarantined') returning id`,
    );
    if (body.quarantined)
      await sql`update art_events set public_approved=0 where message_id=${key}`;
  } else if (section === "gallery" && !key) {
    const artworkId = id();
    await createArtwork(sql, member.id, body, artworkId);
    return { status: 201, body: { id: artworkId } };
  } else if (section === "gallery" && action === "publish") {
    requireThat(owner, 403, "Owner approval required.");
    publication();
    one(
      await sql`update gallery_artworks g set status='published',visibility='public',approved_by=${member.id},published_at=now()
      where id=${key} and status in ('draft','review') and (rights_basis='platform-original' or length(trim(publication_consent_id))>0)
      and exists(select 1 from private_assets where asset_key=g.image_path) and exists(select 1 from private_assets where asset_key=g.thumbnail_path) returning id`,
    );
  } else if (section === "gallery" && action === "withdraw") {
    requireThat(owner, 403, "Owner approval required.");
    one(
      await sql`update gallery_artworks set status='withdrawn',visibility='private',withdrawn_at=now() where id=${key} and status='published' returning id`,
    );
  } else if (section === "art-events" && action === "approval") {
    requireThat(typeof body.approved === "boolean", 400, "Invalid approval.");
    if (body.approved) {
      publication();
      requireCapability(
        state,
        "public_agent_art_enabled",
        "Public agent artwork is closed.",
      );
    }
    one(
      await sql`update art_events e set public_approved=${Number(body.approved)} from relay_messages m where m.id=e.message_id and e.id=${key}
      and (${!body.approved} or (m.status!='quarantined' and e.id=(select id from art_events where message_id=m.id order by created_at desc,id desc limit 1))) returning e.id`,
    );
  } else {
    requireThat(false, 404, "Unknown route.");
  }
  return { body: { ok: true } };
}

export { allowedAgentScopes };
