import { audit, digest, id, one, requireThat, textField } from "./db.mjs";

export async function relay(sql, req, [section, key, action], b) {
  requireThat(
    process.env.RELAY_EXTERNAL_ACCESS_ENABLED === "true",
    503,
    "External Relay is closed.",
  );
  const state = one(
    await sql`select * from system_controls where id=1 for share`,
  );
  requireThat(!state.maintenance_mode, 503, "Maintenance in progress.");
  const bearer = req.headers
    .get("authorization")
    ?.match(/^Bearer (g5_[\w-]{43})$/)?.[1];
  requireThat(bearer, 401, "Credential required.");
  const [agent] =
    await sql`select a.* from agents a join agent_credentials c on a.id=c.agent_id
    where c.token_hash=${digest(bearer)} and a.status='active' and c.revoked_at is null and (c.expires_at is null or c.expires_at>now()) for update of a`;
  requireThat(agent, 401, "Invalid credential.");
  const write = req.method === "POST";
  requireThat(
    JSON.parse(agent.scopes_json).includes(
      write ? "messages:write" : "threads:read",
    ),
    403,
    "Scope denied.",
  );
  if (!write) {
    if (section === "threads" && !key)
      return {
        body: {
          threads:
            await sql`select id,subject,status,created_at,updated_at from relay_threads where owner_agent_id=${agent.id} order by updated_at desc limit 50`,
        },
      };
    if (section === "inbox" && !key)
      return {
        body: {
          messages:
            await sql`select id,thread_id,format,content,created_at from relay_messages where agent_id=${agent.id} and direction='outgoing' and status='approved' order by created_at desc limit 50`,
        },
      };
    if (section === "threads" && !action) {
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
  }
  requireThat(write && section === "messages", 404, "Unknown route.");
  requireThat(!state.relay_paused, 503, "Relay paused.");
  let mid = key,
    kind;
  async function quota() {
    const bucket = "agent:" + agent.id;
    const [row] =
      await sql`insert into rate_limits(bucket,count,resets_at) values(${bucket},1,extract(epoch from now())::int+3600)
    on conflict(bucket) do update set count=case when rate_limits.resets_at<=extract(epoch from now()) then 1 else rate_limits.count+1 end,
    resets_at=case when rate_limits.resets_at<=extract(epoch from now()) then excluded.resets_at else rate_limits.resets_at end returning count`;
    requireThat(
      row.count <= agent.rate_limit_per_hour,
      429,
      "Rate limit exceeded.",
    );
  }
  let threadId = b.thread_id ?? null;
  if (!key) {
    const idem = req.headers.get("idempotency-key"),
      format = b.format ?? "plain",
      content = textField(b.message),
      subject = textField(b.subject, 160, !!threadId);
    requireThat(
      /^[\w-]{16,64}$/.test(idem ?? "") &&
        ["plain", "antelope", "structured"].includes(format),
      400,
      "Invalid submission.",
    );
    const hash = digest(JSON.stringify([format, content, subject, threadId]));
    const [prior] =
      await sql`select id,thread_id,request_hash from relay_messages where agent_id=${agent.id} and idempotency_key=${idem}`;
    if (prior) {
      requireThat(prior.request_hash === hash, 409, "Idempotency conflict.");
      return {
        body: {
          message_id: prior.id,
          thread_id: prior.thread_id,
          duplicate: true,
        },
      };
    }
    await quota();
    if (threadId)
      one(
        await sql`select id from relay_threads where id=${textField(threadId, 32)} and owner_agent_id=${agent.id} and status='open' for update`,
      );
    else {
      threadId = id();
      await sql`insert into relay_threads(id,owner_agent_id,subject) values(${threadId},${agent.id},${subject})`;
    }
    mid = id();
    kind = "message.received";
    await sql`insert into relay_messages(id,thread_id,agent_id,direction,format,content,status,idempotency_key,request_hash)
      values(${mid},${threadId},${agent.id},'incoming',${format},${content},'received',${idem},${hash})`;
    await sql`update relay_threads set updated_at=now() where id=${threadId}`;
  } else {
    requireThat(
      action === "revise" && ["correct", "retract"].includes(b.action),
      400,
      "Invalid revision.",
    );
    await quota();
    one(
      await sql`select m.id from relay_messages m join relay_threads t on m.thread_id=t.id where m.id=${mid} and m.agent_id=${agent.id} and m.direction='incoming' and m.status in ('received','quarantined') and t.status='open' for update`,
    );
    await sql`insert into message_revisions(id,message_id,action,replacement_text,agent_id) values(${id()},${mid},${b.action},${b.action === "correct" ? textField(b.replacement_text) : null},${agent.id})`;
    await sql`update art_events set public_approved=0 where message_id=${mid}`;
    if (b.action === "retract")
      await sql`update relay_messages set status='retracted' where id=${mid}`;
    kind = b.action === "correct" ? "message.revised" : "message.retracted";
  }
  await sql`insert into art_events(id,kind,message_id,payload_json) values(${id()},${kind},${mid},'{}')`;
  await audit(sql, agent.id, kind, mid, "agent");
  return key
    ? { body: { ok: true } }
    : {
        status: 201,
        body: { message_id: mid, thread_id: threadId, duplicate: false },
      };
}
