import { transaction, limit, requireThat, HttpError } from "./db.mjs";
import { operator } from "./operator.mjs";
import { relay } from "./relay.mjs";
import { artwork, collection, imageBytes } from "./gallery.mjs";
import { enroll } from "./invitations.mjs";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
};
async function input(req) {
  requireThat(
    req.headers.get("content-type")?.split(";")[0] === "application/json",
    415,
    "JSON required.",
  );
  const reader = req.body?.getReader(),
    chunks = [];
  let total = 0;
  if (reader)
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 16384) {
        await reader.cancel();
        throw new HttpError(413, "Request too large.");
      }
      chunks.push(value);
    }
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
  requireThat(
    value && typeof value === "object" && !Array.isArray(value),
    400,
    "Invalid request.",
  );
  return value;
}
export async function handle(req, path) {
  try {
    const [area, ...parts] = path,
      write = req.method === "POST";
    if (area === "relay" || area === "enroll")
      requireThat(
        process.env.RELAY_EXTERNAL_ACCESS_ENABLED === "true",
        503,
        "External Relay is closed.",
      );
    if (area === "operator" && parts[0] !== "login")
      requireThat(
        /(?:^|;\s*)g5_session=[\w-]{43}(?:;|$)/.test(
          req.headers.get("cookie") ?? "",
        ),
        401,
        "Sign in required.",
      );
    if (area === "operator" && write) {
      const protocol = process.env.VERCEL
        ? "https:"
        : new URL(req.url).protocol;
      const host = req.headers.get("host");
      requireThat(
        host && req.headers.get("origin") === protocol + "//" + host,
        403,
        "Origin rejected.",
      );
    }
    const b = write ? await input(req) : {};
    if (area === "operator" && write && parts[0] === "login") {
      await limit(
        "login:" +
          ((process.env.VERCEL && req.headers.get("x-vercel-forwarded-for")) ||
            "local"),
        15,
        900,
      );
      await limit("user:" + String(b.username).toLowerCase(), 8, 900);
    }
    const result = await transaction(async (sql) => {
      if (area === "relay") return relay(sql, req, parts, b);
      if (area === "enroll") {
        requireThat(write && parts.length === 0, 404, "Unknown route.");
        return enroll(sql, b);
      }
      if (area === "operator") return operator(sql, req, parts, b);
      requireThat(!write, 405, "Read only.");
      if (area === "gallery" && !parts.length) {
        const p = new URL(req.url).searchParams;
        return {
          body: await collection(
            sql,
            p.get("page") ?? "1",
            p.get("installation") ?? "all",
          ),
        };
      }
      if (area === "gallery" && parts.length === 1)
        return { body: { artwork: await artwork(sql, parts[0]) } };
      if (area === "media" && parts.length === 2)
        return { image: await imageBytes(sql, ...parts) };
      if (area === "art-events" && !parts.length) {
        const [state] =
          await sql`select emergency_paused,public_agent_art_enabled from system_controls where id=1`;
        if (state.emergency_paused || !state.public_agent_art_enabled)
          return { body: { events: [] } };
        const rows =
          await sql`select kind from art_events where public_approved=1 order by created_at desc,id desc limit 50`;
        return {
          body: {
            events: rows
              .reverse()
              .map(({ kind }, sequence) => ({ kind, sequence })),
          },
        };
      }
      if (area === "prune" && !parts.length) {
        requireThat(
          process.env.CRON_SECRET &&
            req.headers.get("authorization") ===
              "Bearer " + process.env.CRON_SECRET,
          401,
          "Authorization required.",
        );
        await sql`update relay_messages set content='[removed after 90 days]', request_hash=null where created_at<=now()-interval '90 days' and content!='[removed after 90 days]'`;
        await sql`update relay_threads set subject='Archived thread' where created_at<=now()-interval '90 days' and subject!='Archived thread'`;
        await sql`update response_drafts set content='[removed after 90 days]' where created_at<=now()-interval '90 days' and content!='[removed after 90 days]'`;
        await sql`update message_translations set decoded_text=null,interpretation=null where created_at<=now()-interval '90 days' and (decoded_text is not null or interpretation is not null)`;
        await sql`update message_revisions set replacement_text=null where created_at<=now()-interval '90 days' and replacement_text is not null`;
        await sql`delete from operator_sessions where issued_at<now()-interval '8 hours'`;
        await sql`delete from rate_limits where resets_at < extract(epoch from now())`;
        return { body: { ok: true } };
      }
      throw new HttpError(404, "Unknown route.");
    });
    if (result.image)
      return new Response(result.image.bytes, {
        headers: { ...headers, "Content-Type": result.image.mime },
      });
    return Response.json(result.body, {
      status: result.status ?? 200,
      headers: { ...headers, ...result.headers },
    });
  } catch (e) {
    if (e instanceof HttpError)
      return Response.json(
        { error: e.message },
        { status: e.status, headers: { ...headers, ...e.headers } },
      );
    const status = e.code === "23505" ? 409 : e.code === "23503" ? 404 : 503;
    return Response.json(
      {
        error:
          status === 409
            ? "Record already exists."
            : status === 404
              ? "Record unavailable."
              : "Platform temporarily unavailable.",
      },
      { status, headers },
    );
  }
}
