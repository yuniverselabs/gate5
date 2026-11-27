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
import { createArtwork } from "./gallery.mjs";

const controls = [
  "relay_paused",
  "outbound_paused",
  "models_paused",
  "publication_paused",
  "maintenance_mode",
];
const ownerOnly = new Set([
  "controls",
  "agents",
  "members",
  "audit",
  "art-events",
]);
const relayOpen = () => process.env.RELAY_EXTERNAL_ACCESS_ENABLED === "true";
function cookie(token, request, clear = false) {
  const secure =
    process.env.VERCEL || new URL(request.url).protocol === "https:";
  return {
    "Set-Cookie": `g5_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear ? 0 : 28800}${secure ? "; Secure" : ""}`,
  };
}
async function issueSession(sql, member, req) {
  const token = secret(),
    csrf = secret();
  await sql`insert into operator_sessions(token_hash,member_id,csrf) values (${digest(token)},${member},${csrf})`;
  return { body: { ok: true, csrf }, headers: cookie(token, req) };
}
async function read(sql, member, section, key, action) {
  if (section === "me" && !key) {
    const { csrf, ...operator } = member;
    return { operator, csrf };
  }
  if (!key) {
    switch (section) {
      case "controls":
        return {
          controls: one(await sql`select * from system_controls where id=1`),
        };
      case "agents":
        return {
          agents:
            await sql`select id,display_name,status,created_at from agents order by created_at desc`,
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
            await sql`select id,title,slug,installation,status,rights_basis,publication_consent_id,created_at,published_at from gallery_artworks order by created_at desc limit 100`,
        };
      case "threads":
        return {
          threads:
            await sql`select id,subject,status,created_at,updated_at from relay_threads order by updated_at desc limit 50`,
        };
    }
  }
  if (section === "threads" && !action) {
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
          (t) => t.method === "model-hypothesis",
        ),
        revisions:
          await sql`select action,created_at from message_revisions where message_id=${key}`,
      },
    };
  }
  requireThat(false, 404, "Unknown route.");
}
export async function operator(sql, req, parts, b) {
  const [section, key, action] = parts;
  const write = req.method === "POST";
  if (section === "login" && write && !key) {
    const [m] =
      await sql`select id,password_hash from observatory_members where username=${textField(b.username, 80)} and active=1 for share`;
    requireThat(
      m && matchesPassword(textField(b.password, 256), m.password_hash),
      401,
      "Invalid credentials.",
    );
    await audit(sql, m.id, "operator.login");
    return issueSession(sql, m.id, req);
  }
  const token = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)g5_session=([\w-]{43})(?:;|$)/)?.[1];
  requireThat(token, 401, "Sign in required.");
  const hash = digest(token);
  const [member] =
    await sql`select m.id,m.username,m.role,m.can_approve,s.csrf from operator_sessions s join observatory_members m on m.id=s.member_id
    where s.token_hash=${hash} and m.active=1 and s.issued_at > now()-interval '8 hours' and s.touched_at > now()-interval '30 minutes' for update of s`;
  requireThat(member, 401, "Session expired.");
  await sql`update operator_sessions set touched_at=now() where token_hash=${hash}`;
  const owner = member.role === "owner";
  if (ownerOnly.has(section)) requireThat(owner, 403, "Owner access required.");
  if (!write) return { body: await read(sql, member, section, key, action) };
  requireThat(
    req.headers.get("x-csrf-token") === member.csrf,
    403,
    "Invalid session token.",
  );
  await audit(
    sql,
    member.id,
    [section, action ?? "update"].join("."),
    key ?? null,
  );
  if (section === "logout" && !key) {
    await sql`delete from operator_sessions where token_hash=${hash}`;
    return { body: { ok: true }, headers: cookie("", req, true) };
  }
  if (section === "password" && !key) {
    const m = one(
      await sql`select password_hash from observatory_members where id=${member.id} for update`,
    );
    requireThat(
      matchesPassword(textField(b.current_password, 256), m.password_hash),
      403,
      "Invalid password.",
    );
    const replacement = textField(b.new_password, 256);
    requireThat(
      replacement.length >= 16,
      400,
      "Choose at least 16 characters.",
    );
    await sql`update observatory_members set password_hash=${passwordHash(replacement)} where id=${member.id}`;
    await sql`delete from operator_sessions where member_id=${member.id}`;
    return issueSession(sql, member.id, req);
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
    requireThat(
      controls.includes(b.name) && typeof b.paused === "boolean",
      400,
      "Invalid control.",
    );
    await sql`update system_controls set ${sql(b.name)}=${Number(b.paused)},updated_at=now(),updated_by=${member.id} where id=1`;
  } else if (section === "members" && !key) {
    requireThat(
      /^[\w.-]{3,80}$/.test(textField(b.username, 80)) &&
        ["owner", "curator", "viewer"].includes(b.role),
      400,
      "Invalid member.",
    );
    const password = secret(),
      memberId = id();
    await sql`insert into observatory_members(id,username,password_hash,role) values(${memberId},${b.username},${passwordHash(password)},${b.role})`;
    return {
      status: 201,
      body: { member_id: memberId, temporary_password: password },
    };
  } else if (section === "members" && action === "revoke") {
    requireThat(key !== member.id, 409, "Cannot revoke current account.");
    one(
      await sql`update observatory_members set active=0 where id=${key} returning id`,
    );
  } else if (section === "agents" && (!key || action === "rotate")) {
    requireThat(relayOpen(), 503, "External Relay is closed.");
    const agentId = key ?? id(),
      credential = "g5_" + secret();
    if (!key) {
      const rate = b.rate_limit_per_hour ?? 20;
      requireThat(
        Number.isInteger(rate) && rate >= 1 && rate <= 500,
        400,
        "Invalid rate.",
      );
      await sql`insert into agents(id,display_name,rate_limit_per_hour) values(${agentId},${textField(b.display_name, 100)},${rate})`;
    } else
      one(
        await sql`select id from agents where id=${key} and status='active' for update`,
      );
    await sql`update agent_credentials set revoked_at=now() where agent_id=${agentId} and revoked_at is null`;
    await sql`insert into agent_credentials(id,agent_id,token_hash) values(${id()},${agentId},${digest(credential)})`;
    return { status: key ? 200 : 201, body: { agent_id: agentId, credential } };
  } else if (section === "agents" && action === "revoke") {
    one(
      await sql`update agents set status='revoked' where id=${key} returning id`,
    );
    await sql`update agent_credentials set revoked_at=now() where agent_id=${key}`;
  } else if (section === "threads" && action === "pause") {
    requireThat(
      owner && typeof b.paused === "boolean",
      403,
      "Owner pause required.",
    );
    one(
      await sql`update relay_threads set status=${b.paused ? "paused" : "open"},updated_at=now() where id=${key} and status!='closed' returning id`,
    );
  } else if (section === "threads" && action === "drafts") {
    const draft = id();
    await sql`insert into response_drafts(id,thread_id,content,created_by) values(${draft},${key},${textField(b.content)},${member.id})`;
    return { status: 201, body: { id: draft } };
  } else if (section === "drafts" && action === "approve") {
    requireThat(owner, 403, "Owner approval required.");
    requireThat(
      relayOpen() && !state.outbound_paused && !state.maintenance_mode,
      503,
      "Outbound replies paused.",
    );
    const draft = one(
      await sql`select d.thread_id,d.content,t.owner_agent_id from response_drafts d join relay_threads t on t.id=d.thread_id join agents a on a.id=t.owner_agent_id where d.id=${key} and d.status='draft' and t.status='open' and a.status='active' for update`,
    );
    const mid = id();
    await sql`insert into relay_messages(id,thread_id,agent_id,direction,format,content,status) values(${mid},${draft.thread_id},${draft.owner_agent_id},'outgoing','plain',${draft.content},'approved')`;
    await sql`insert into art_events(id,kind,message_id,payload_json) values(${id()},'response.approved',${mid},'{}')`;
    await sql`update response_drafts set status='sent',approved_at=now(),sent_at=now(),approved_by=${member.id} where id=${key}`;
    return { body: { message_id: mid } };
  } else if (section === "messages" && action === "translation") {
    const m = one(
      await sql`select format from relay_messages where id=${key} and direction='incoming'`,
    );
    requireThat(
      ["antelope", "manual", "model-hypothesis"].includes(b.method) &&
        (b.method !== "antelope" || m.format === "antelope"),
      400,
      "Invalid translation method.",
    );
    await sql`insert into message_translations(id,message_id,method,decoded_text,interpretation,created_by) values(${id()},${key},${b.method},${textField(b.decoded_text, 4000, true)},${textField(b.interpretation, 4000, true)},${member.id})`;
  } else if (section === "messages" && action === "quarantine") {
    requireThat(
      typeof b.quarantined === "boolean",
      400,
      "Invalid quarantine state.",
    );
    one(
      await sql`update relay_messages set status=${b.quarantined ? "quarantined" : "received"} where id=${key} and direction='incoming' and status in ('received','quarantined') returning id`,
    );
    if (b.quarantined)
      await sql`update art_events set public_approved=0 where message_id=${key}`;
  } else if (section === "gallery" && !key) {
    const g = id();
    await createArtwork(sql, member.id, b, g);
    return { status: 201, body: { id: g } };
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
    requireThat(typeof b.approved === "boolean", 400, "Invalid approval.");
    if (b.approved) publication();
    one(
      await sql`update art_events e set public_approved=${Number(b.approved)} from relay_messages m where m.id=e.message_id and e.id=${key}
      and (${!b.approved} or (m.status!='quarantined' and e.id=(select id from art_events where message_id=m.id order by created_at desc,id desc limit 1))) returning e.id`,
    );
  } else requireThat(false, 404, "Unknown route.");
  return { body: { ok: true } };
}
