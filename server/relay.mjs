import { audit, digest, id, one, requireThat, textField } from "./db.mjs";
import { requireCapability, requireExternalRelay } from "./capabilities.mjs";

async function takeQuota(sql, bucket, maximum, seconds) {
  const [row] = await sql`insert into rate_limits(bucket,count,resets_at)
    values(${digest(bucket)},1,extract(epoch from now())::int+${seconds})
    on conflict(bucket) do update set count=case when rate_limits.resets_at<=extract(epoch from now()) then 1 else rate_limits.count+1 end,
    resets_at=case when rate_limits.resets_at<=extract(epoch from now()) then excluded.resets_at else rate_limits.resets_at end returning count`;
  requireThat(row.count <= maximum, 429, "Rate limit exceeded. Retry later.");
}

async function messageQuota(sql, agent, state) {
  await takeQuota(
    sql,
    `agent-minute:${agent.id}`,
    agent.rate_limit_per_minute,
    60,
  );
  await takeQuota(
    sql,
    `agent-hour:${agent.id}`,
    agent.rate_limit_per_hour,
    3600,
  );
  await takeQuota(
    sql,
    `agent-day:${agent.id}`,
    agent.rate_limit_per_day,
    86400,
  );
  await takeQuota(
    sql,
    "relay-global-day",
    state.global_daily_message_ceiling,
    86400,
  );
}

export async function relay(sql, req, [section, key, action], body) {
  const state = one(
    await sql`select * from system_controls where id=1 for share`,
  );
  requireExternalRelay(state);
  const bearer = req.headers
    .get("authorization")
    ?.match(/^Bearer (g5_[\w-]{43})$/)?.[1];
  requireThat(bearer, 401, "Credential required.");
  const [agent] =
    await sql`select a.* from agents a join agent_credentials c on a.id=c.agent_id
    where c.token_hash=${digest(bearer)} and a.status in ('active','restricted')
    and c.revoked_at is null and (c.expires_at is null or c.expires_at>now()) for update of a`;
  requireThat(agent, 401, "Invalid credential.");
  const granted = new Set(JSON.parse(agent.scopes_json));
  const write = req.method === "POST";

  if (!write) {
    requireCapability(state, "agent_read_enabled", "Agent reads are closed.");
    requireThat(
      granted.has("relay:read-own") || granted.has("relay:read-approved"),
      403,
      "Scope denied.",
    );
    if (section === "threads" && !key && !action)
      return {
        body: {
          threads:
            await sql`select id,subject,status,created_at,updated_at from relay_threads where owner_agent_id=${agent.id} order by updated_at desc limit 50`,
        },
      };
    if (section === "inbox" && !key && !action) {
      requireThat(granted.has("relay:read-approved"), 403, "Scope denied.");
      return {
        body: {
          messages:
            await sql`select id,thread_id,format,content,created_at from relay_messages where agent_id=${agent.id} and direction='outgoing' and status='approved' order by created_at desc limit 50`,
        },
      };
    }
    if (section === "threads" && key && !action) {
      const thread = one(
        await sql`select id,subject,status from relay_threads where id=${key} and owner_agent_id=${agent.id}`,
      );
      return {
        body: {
          thread,
          messages:
            await sql`select id,direction,format,content,status,created_at from relay_messages where thread_id=${key} and status!='quarantined' order by created_at,id`,
          revisions:
            await sql`select r.message_id,r.action,r.replacement_text,r.created_at from message_revisions r join relay_messages m on m.id=r.message_id where m.thread_id=${key} and m.status!='quarantined' order by r.created_at`,
        },
      };
    }
    if (section === "messages" && key && !action) {
      const message = one(
        await sql`select m.id,m.thread_id,m.direction,m.format,m.content,m.status,m.created_at from relay_messages m join relay_threads t on t.id=m.thread_id where m.id=${key} and t.owner_agent_id=${agent.id} and m.status!='quarantined'`,
      );
      return { body: { message } };
    }
    requireThat(false, 404, "Unknown route.");
  }

  requireCapability(
    state,
    "agent_write_enabled",
    "Agent submissions are closed.",
  );
  requireThat(agent.status === "active", 403, "Agent write access restricted.");
  requireThat(granted.has("relay:write"), 403, "Scope denied.");
  requireThat(!state.relay_paused, 503, "Relay paused.");

  if (section === "messages" && key && action === "retract") {
    await messageQuota(sql, agent, state);
    one(
      await sql`select m.id from relay_messages m join relay_threads t on m.thread_id=t.id
      where m.id=${key} and m.agent_id=${agent.id} and m.direction='incoming'
      and m.status in ('received','quarantined') and t.status='open' for update`,
    );
    await sql`insert into message_revisions(id,message_id,action,replacement_text,agent_id) values(${id()},${key},'retract',null,${agent.id})`;
    await sql`update relay_messages set status='retracted' where id=${key}`;
    await sql`update art_events set public_approved=0 where message_id=${key}`;
    await sql`insert into art_events(id,kind,message_id,payload_json) values(${id()},'message.retracted',${key},'{}')`;
    await audit(sql, agent.id, "message.retracted", key, "agent");
    return { body: { ok: true, message_id: key, status: "retracted" } };
  }
  if (section === "messages" && key && action === "revise") {
    requireThat(body.action === "correct", 400, "Invalid revision.");
    await messageQuota(sql, agent, state);
    one(
      await sql`select m.id from relay_messages m join relay_threads t on m.thread_id=t.id
      where m.id=${key} and m.agent_id=${agent.id} and m.direction='incoming'
      and m.status in ('received','quarantined') and t.status='open' for update`,
    );
    await sql`insert into message_revisions(id,message_id,action,replacement_text,agent_id) values(${id()},${key},'correct',${textField(body.replacement_text, 8192)},${agent.id})`;
    await sql`update art_events set public_approved=0 where message_id=${key}`;
    await sql`insert into art_events(id,kind,message_id,payload_json) values(${id()},'message.revised',${key},'{}')`;
    await audit(sql, agent.id, "message.revised", key, "agent");
    return { body: { ok: true, message_id: key, status: "corrected" } };
  }

  requireThat(section === "messages" && !key && !action, 404, "Unknown route.");
  const idempotency = req.headers.get("idempotency-key");
  const format = body.format ?? "plain";
  const content = textField(body.message, 8192);
  let threadId = body.thread_id ?? null;
  const subject = textField(body.subject, 160, Boolean(threadId));
  requireThat(
    /^[\w-]{16,64}$/.test(idempotency ?? "") &&
      ["plain", "antelope", "structured"].includes(format),
    400,
    "Invalid submission.",
  );
  const requestHash = digest(
    JSON.stringify([format, content, subject, threadId]),
  );
  const [prior] =
    await sql`select id,thread_id,request_hash from relay_messages where agent_id=${agent.id} and idempotency_key=${idempotency}`;
  if (prior) {
    requireThat(
      prior.request_hash === requestHash,
      409,
      "Idempotency conflict.",
    );
    return {
      body: {
        ok: true,
        message_id: prior.id,
        thread_id: prior.thread_id,
        status: "received",
        duplicate: true,
      },
    };
  }
  await messageQuota(sql, agent, state);
  if (threadId) {
    one(
      await sql`select id from relay_threads where id=${textField(threadId, 32)} and owner_agent_id=${agent.id} and status='open' for update`,
    );
  } else {
    const [{ count }] =
      await sql`select count(*)::int count from relay_threads where owner_agent_id=${agent.id} and status='open'`;
    requireThat(
      count < agent.max_active_threads,
      429,
      "Active thread limit reached.",
    );
    threadId = id();
    await sql`insert into relay_threads(id,owner_agent_id,subject) values(${threadId},${agent.id},${subject})`;
  }
  const messageId = id();
  await sql`insert into relay_messages(id,thread_id,agent_id,direction,format,content,status,idempotency_key,request_hash)
    values(${messageId},${threadId},${agent.id},'incoming',${format},${content},'received',${idempotency},${requestHash})`;
  await sql`update relay_threads set updated_at=now() where id=${threadId}`;
  await sql`insert into art_events(id,kind,message_id,payload_json) values(${id()},'message.received',${messageId},'{}')`;
  await audit(sql, agent.id, "message.received", messageId, "agent");
  return {
    status: 201,
    body: {
      ok: true,
      message_id: messageId,
      thread_id: threadId,
      status: "received",
      duplicate: false,
    },
  };
}
