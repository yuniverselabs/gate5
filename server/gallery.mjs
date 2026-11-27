import { one, requireThat, textField } from "./db.mjs";
export async function collection(sql, rawPage = "1", installation = "all") {
  requireThat(
    /^[1-9][0-9]{0,5}$/.test(rawPage) &&
      ["all", "gate-five", "other-shore"].includes(installation),
    400,
    "Invalid gallery selection.",
  );
  const page = Number(rawPage);
  const filter = sql`where status='published' and visibility='public' and (${installation}='all' or installation=${installation})`;
  const [{ total }] =
    await sql`select count(*)::int total from gallery_artworks ${filter}`;
  const items =
    await sql`select slug,title,description,installation,alt_text,method_summary,published_at from gallery_artworks ${filter}
    order by published_at desc,id desc limit 24 offset ${(page - 1) * 24}`;
  return {
    items,
    total,
    page,
    page_size: 24,
    pages: Math.max(1, Math.ceil(total / 24)),
  };
}
export async function artwork(sql, slug) {
  return one(
    await sql`select slug,title,description,installation,alt_text,method_summary,published_at from gallery_artworks
    where slug=${slug} and status='published' and visibility='public'`,
  );
}
export async function imageBytes(sql, slug, size) {
  requireThat(["full", "thumb"].includes(size), 404, "Unknown image.");
  return one(
    await sql`select a.mime,a.bytes from gallery_artworks g join private_assets a
    on a.asset_key=case when ${size}='full' then g.image_path else g.thumbnail_path end
    where g.slug=${slug} and g.status='published' and g.visibility='public'`,
  );
}
export async function createArtwork(sql, member, body, key) {
  const { slug, installation, rights_basis: rights } = body;
  requireThat(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(textField(slug, 80)) &&
      ["gate-five", "other-shore"].includes(installation),
    400,
    "Invalid artwork.",
  );
  requireThat(
    ["platform-original", "visitor-permission", "agent-permission"].includes(
      rights,
    ),
    400,
    "Invalid rights basis.",
  );
  const consent =
    textField(
      body.publication_consent_id,
      200,
      rights === "platform-original",
    ) || null;
  for (const k of [body.image_path, body.thumbnail_path])
    requireThat(
      /^[a-z0-9-]{1,90}$/.test(textField(k, 90)),
      400,
      "Use a private asset key.",
    );
  const artVersion = textField(body.art_version ?? "uploaded-v1", 80);
  const seed = textField(body.seed, 160, true) || null;
  const eventHash = textField(body.event_hash, 128, true) || null;
  await sql`insert into gallery_artworks(id,slug,title,description,installation,image_path,thumbnail_path,alt_text,method_summary,rights_basis,publication_consent_id,art_version,seed,event_hash,created_by)
    values(${key},${slug},${textField(body.title, 120)},${textField(body.description, 2000)},${installation},${body.image_path},${body.thumbnail_path},${textField(body.alt_text, 500)},${textField(body.method_summary, 1000)},${rights},${consent},${artVersion},${seed},${eventHash},${member})`;
}
