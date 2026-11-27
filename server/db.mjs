import postgres from "postgres";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

let pool;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Database unavailable");
  return (pool ??= postgres(process.env.DATABASE_URL, {
    max: 3,
    prepare: false,
    idle_timeout: 15,
    connect_timeout: 8,
    onnotice() {},
  }));
}
export function transaction(work) {
  return database().begin(async (sql) => {
    await sql`set local search_path = gatefive, pg_catalog`;
    return work(sql);
  });
}
export const id = () => randomBytes(16).toString("hex");
export const secret = () => randomBytes(32).toString("base64url");
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export function passwordHash(password, salt = id()) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function matchesPassword(password, hash) {
  const actual = passwordHash(password, hash.split(":")[0]);
  return (
    actual.length === hash.length &&
    timingSafeEqual(Buffer.from(actual), Buffer.from(hash))
  );
}
export class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}
export function requireThat(test, status, message) {
  if (!test) throw new HttpError(status, message);
}
export function textField(value, length = 4000, optional = false) {
  if (optional && value == null) return "";
  requireThat(
    typeof value === "string" &&
      Buffer.byteLength(value) <= length &&
      (optional || value.trim()),
    400,
    "Invalid text field.",
  );
  return value;
}
export function one(rows) {
  requireThat(rows.length, 404, "Record unavailable.");
  return rows[0];
}
export async function audit(
  sql,
  actor,
  action,
  target = null,
  type = "operator",
  details = {},
) {
  await sql`insert into audit_events (id,actor_type,actor_id,action,target_id,details_json) values (${id()},${type},${actor},${action},${target},${JSON.stringify(details)})`;
}
export async function limit(key, maximum, seconds) {
  const [row] = await transaction(
    (sql) => sql`insert into rate_limits (bucket,count,resets_at)
    values (${digest(key)},1,extract(epoch from now())::int + ${seconds})
    on conflict(bucket) do update set count = case when rate_limits.resets_at <= extract(epoch from now()) then 1 else rate_limits.count+1 end,
    resets_at = case when rate_limits.resets_at <= extract(epoch from now()) then excluded.resets_at else rate_limits.resets_at end returning count`,
  );
  if (row.count > maximum)
    throw new HttpError(429, "Too many requests. Retry later.", {
      "Retry-After": String(seconds),
    });
}
