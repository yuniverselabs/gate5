// Runs an isolated Postgres cluster and Next production server on loopback only.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  passwordHash,
  secret,
  id,
  database,
  transaction,
} from "../../server/db.mjs";
import sharp from "sharp";

const dir = mkdtempSync(
  join(
    process.platform === "darwin" ? "/private/tmp" : tmpdir(),
    "span-platform-",
  ),
);
const bin =
  process.env.PG_BIN ||
  (existsSync("/usr/local/opt/postgresql@14/bin/initdb")
    ? "/usr/local/opt/postgresql@14/bin"
    : "");
const pg = (name, args) =>
  execFileSync(bin ? join(bin, name) : name, args, { stdio: "pipe" });
async function port() {
  const s = createServer();
  await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
  const p = s.address().port;
  await new Promise((resolve) => s.close(resolve));
  return p;
}
const pgPort = await port(),
  webPort = await port(),
  pgPassword = secret(),
  password = secret(),
  cron = secret();
const origin = "http://127.0.0.1:" + webPort,
  api = origin + "/api/platform/";
let server,
  started = false;
async function start(enabled) {
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(webPort),
    ],
    {
      env: {
        ...process.env,
        CRON_SECRET: cron,
        RELAY_EXTERNAL_ACCESS_ENABLED: enabled ? "true" : "false",
      },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error("Next server exited.");
    try {
      if ((await fetch(origin + "/")).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw Error("Next startup timed out.");
}
async function stop() {
  if (server && server.exitCode === null) {
    const ended = new Promise((r) => server.once("exit", r));
    server.kill();
    await ended;
  }
  server = null;
}
async function request(path, status, { body, cookie, csrf, token, key } = {}) {
  const headers = {};
  if (body !== undefined)
    Object.assign(headers, {
      "Content-Type": "application/json",
      Origin: origin,
    });
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers["X-CSRF-Token"] = csrf;
  if (token) headers.Authorization = "Bearer " + token;
  if (key) headers["Idempotency-Key"] = key;
  const response = await fetch(api + path + "/", {
    method: body !== undefined ? "POST" : "GET",
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  assert.equal(response.status, status, path + " " + response.status);
  return response;
}
const payload = {
  slug: "local-study",
  title: "Synthetic test work",
  description: "Private fixture",
  installation: "gate-five",
  image_path: "test-work",
  thumbnail_path: "test-work-thumb",
  alt_text: "Synthetic test image",
  method_summary: "Test fixture",
  rights_basis: "platform-original",
};
try {
  writeFileSync(join(dir, "password"), pgPassword, { mode: 0o600 });
  pg("initdb", [
    "-D",
    join(dir, "db"),
    "-U",
    "tester",
    "-A",
    "scram-sha-256",
    "--pwfile",
    join(dir, "password"),
    "--no-locale",
    "--encoding=UTF8",
  ]);
  pg("pg_ctl", [
    "-D",
    join(dir, "db"),
    "-l",
    join(dir, "postgres.log"),
    "-o",
    `-h 127.0.0.1 -p ${pgPort} -k ${dir}`,
    "-w",
    "start",
  ]);
  started = true;
  process.env.DATABASE_URL = `postgresql://tester:${pgPassword}@127.0.0.1:${pgPort}/postgres`;
  const setup = (...args) =>
    execFileSync(process.execPath, ["scripts/platform/setup.mjs", ...args], {
      stdio: "pipe",
    });
  setup("migrate");
  setup("migrate");
  for (const role of ["owner", "viewer"])
    await transaction(
      (sql) =>
        sql`insert into observatory_members(id,username,password_hash,role) values(${id()},${role},${passwordHash(password)},${role})`,
    );
  const pic = join(dir, "test.png");
  await sharp({
    create: { width: 8, height: 8, channels: 3, background: "#ac9861" },
  })
    .png()
    .toFile(pic);
  setup("art", "test-work", pic);
  await start(false);
  for (const path of ["relay/threads", "relay/inbox"]) await request(path, 503);
  await request("relay/messages", 503, { body: {} });
  await request("operator/me", 401);
  async function login(username) {
    const r = await request("operator/login", 200, {
      body: { username, password },
    });
    return {
      cookie: r.headers.get("set-cookie").split(";")[0],
      csrf: (await r.json()).csrf,
    };
  }
  const owner = await login("owner"),
    viewer = await login("viewer");
  const crossOrigin = await fetch(api + "operator/controls/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://other.invalid", Cookie: owner.cookie, "X-CSRF-Token": owner.csrf },
    body: JSON.stringify({ name: "maintenance_mode", paused: false }),
  });
  assert.equal(crossOrigin.status, 403);
  await request("operator/agents", 503, {
    ...owner,
    body: { display_name: "test" },
  });
  await request("operator/controls", 403, {
    ...viewer,
    body: { name: "maintenance_mode", paused: false },
  });
  await request("operator/controls", 403, {
    cookie: owner.cookie,
    body: { name: "maintenance_mode", paused: false },
  });
  for (const name of [
    "maintenance_mode",
    "relay_paused",
    "outbound_paused",
    "publication_paused",
  ])
    await request("operator/controls", 200, {
      ...owner,
      body: { name, paused: false },
    });
  await request("relay/threads", 503);
  const { id: g } = await (
    await request("operator/gallery", 201, { ...owner, body: payload })
  ).json();
  await request("media/local-study/full", 404);
  await request("gallery/local-study", 404);
  await request("operator/gallery/" + g + "/publish", 403, {
    ...viewer,
    body: {},
  });
  await request("operator/gallery/" + g + "/publish", 200, {
    ...owner,
    body: {},
  });
  const published = await request("media/local-study/thumb", 200);
  assert.equal(published.headers.get("content-type"), "image/webp");
  assert.match(published.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await sharp(Buffer.from(await published.arrayBuffer())).metadata()).format,
    "webp",
  );
  assert.match(
    await (await fetch(origin + "/gallery/local-study/")).text(),
    /Synthetic test work/,
  );
  await request("operator/gallery/" + g + "/withdraw", 200, {
    ...owner,
    body: {},
  });
  await request("media/local-study/full", 404);
  await request("media/local-study/thumb", 404);
  await request("gallery/local-study", 404);
  assert.equal((await fetch(origin + "/gallery/local-study/")).status, 404);
  if (process.argv.includes("--visual"))
    execFileSync(process.execPath, ["scripts/audit-browser.mjs"], {
      env: { ...process.env, REVIEW_ORIGIN: origin },
      stdio: "inherit",
    });
  await stop();
  await start(true); // only this isolated loopback test process permits synthetic agent traffic
  const register = async () =>
    (
      await request("operator/agents", 201, {
        ...owner,
        body: { display_name: "Synthetic integration" },
      })
    ).json();
  const a = await register(),
    other = await register(),
    opts = {
      token: a.credential,
      key: secret(),
      body: { message: "Local test", subject: "Synthetic thread" },
    };
  const { thread_id: t, message_id: m } = await (
    await request("relay/messages", 201, opts)
  ).json();
  await request("relay/messages", 200, opts);
  await request("relay/threads/" + t, 404, { token: other.credential });
  const { id: d } = await (
    await request("operator/threads/" + t + "/drafts", 201, {
      ...owner,
      body: { content: "Reviewed reply" },
    })
  ).json();
  await request("operator/drafts/" + d + "/approve", 403, {
    ...viewer,
    body: {},
  });
  await request("operator/drafts/" + d + "/approve", 200, {
    ...owner,
    body: {},
  });
  assert.equal(
    (await (await request("relay/inbox", 200, { token: a.credential })).json())
      .messages.length,
    1,
  );
  await request("operator/controls", 200, {
    ...owner,
    body: { name: "relay_paused", paused: true },
  });
  await request("relay/messages/" + m + "/revise", 503, {
    token: a.credential,
    body: { action: "correct", replacement_text: "A correction" },
  });
  await request("operator/agents/" + a.agent_id + "/revoke", 200, {
    ...owner,
    body: {},
  });
  await request("relay/threads", 401, { token: a.credential });
  await transaction(
    (sql) =>
      sql`update relay_messages set created_at=now()-interval '91 days' where id=${m}`,
  );
  await request("prune", 401);
  await request("prune", 200, { token: cron });
  const detail = await (
    await request("operator/threads/" + t, 200, owner)
  ).json();
  assert.equal(
    detail.messages.find((x) => x.id === m).content,
    "[removed after 90 days]",
  );
  console.log(
    "Next/Postgres integration passed: closed Relay, sessions, roles, CSRF, asset publication and withdrawal, thread isolation, idempotency, approval, revocation and retention.",
  );
} finally {
  await stop();
  if (started) {
    await database().end();
    pg("pg_ctl", ["-D", join(dir, "db"), "-m", "fast", "-w", "stop"]);
  }
  rmSync(dir, { recursive: true, force: true });
}
