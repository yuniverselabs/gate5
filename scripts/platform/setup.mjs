import { readFile } from "node:fs/promises";
import {
  database,
  id,
  passwordHash,
  secret,
  transaction,
} from "../../server/db.mjs";
const db = database();
try {
  switch (process.argv[2]) {
    case "migrate": {
      const schema = await readFile(
        new URL("../../db/001-platform.sql", import.meta.url),
        "utf8",
      );
      await db.begin((sql) => sql.unsafe(schema));
      console.log("Platform schema ready.");
      break;
    }
    case "owner": {
      const username = process.argv[3];
      if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username ?? ""))
        throw Error("Supply an operator username.");
      if (!process.stdout.isTTY)
        throw Error(
          "Use a private interactive terminal for initial password delivery.",
        );
      const password = secret();
      await transaction(
        (sql) =>
          sql`insert into observatory_members(id,username,password_hash,role,can_approve) values (${id()},${username},${passwordHash(password)},'owner',1)`,
      );
      console.log("One-time display of initial password:", password);
      break;
    }
    case "art": {
      const [, , , key, file] = process.argv;
      if (!/^[a-z0-9-]{1,80}$/.test(key ?? "") || !file)
        throw Error("Supply a private asset key and a local file.");
      const { default: sharp } = await import("sharp");
      const bytes = await sharp(file, { limitInputPixels: 24000000 })
        .rotate()
        .resize({
          width: 2400,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
      const thumb = await sharp(bytes)
        .resize({ width: 700, withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();
      await transaction(
        (sql) =>
          sql`insert into private_assets(asset_key,mime,bytes) values (${key},'image/webp',${bytes}),(${key + "-thumb"},'image/webp',${thumb})`,
      );
      console.log(
        "Private full image and thumbnail keys:",
        key,
        key + "-thumb",
      );
      break;
    }
    default:
      throw Error("Choose migrate, owner, or art.");
  }
} finally {
  await db.end();
}
