import express from "express";
import multer from "multer";
import fs from "node:fs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@libsql/client";
import * as icons from "simple-icons";
import defaults from "./defaults.json" with { type: "json" };
const app = express();
const { VERCEL, TURSO_AUTH_TOKEN } = process.env;
const TURSO_DATABASE_URL =
  process.env.TURSO_DATABASE_URL ||
  (VERCEL || TURSO_AUTH_TOKEN
    ? "libsql://sureshpro-sureshapps.aws-ap-southeast-1.turso.io"
    : undefined);
const localPath = fs.existsSync("data/profile.sqlite")
  ? "data/profile.sqlite"
  : "data/sureshpro.db";
const local = !VERCEL && !TURSO_DATABASE_URL;
let password = process.env.ADMIN_PASSWORD;
if (local) {
  fs.mkdirSync("data", { recursive: true });
  if (!fs.existsSync(localPath)) {
    fs.copyFileSync(
      new URL("./sureshpro.db", import.meta.url),
      localPath,
      fs.constants.COPYFILE_EXCL,
    );
    fs.chmodSync(localPath, 0o600);
  }
  if (!password) {
    if (!fs.existsSync("data/password"))
      fs.writeFileSync("data/password", randomBytes(18).toString("hex"), {
        mode: 0o600,
      });
    password = fs.readFileSync("data/password", "utf8").trim();
  }
}
const key = password && Buffer.from("Bearer " + password);
const db = local
  ? createClient({ url: "file:" + localPath })
  : TURSO_DATABASE_URL && TURSO_AUTH_TOKEN
    ? createClient({ url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN })
    : null;
let ready;
async function query(sql, ...args) {
  ready ??= db
    .batch(
      [
        "CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY,content TEXT)",
        "CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY)",
        "CREATE TABLE IF NOT EXISTS images(path TEXT PRIMARY KEY,photo BLOB)",
      ],
      "write",
    )
    .catch((error) => {
      ready = undefined;
      throw error;
    });
  await ready;
  return (await db.execute({ sql, args })).rows;
}
function admin(req, res, next) {
  if (!key) return res.status(503).send("Set ADMIN_PASSWORD on the server.");
  const auth = Buffer.from(req.get("authorization") || "");
  if (auth.length !== key.length || !timingSafeEqual(auth, key))
    return res.sendStatus(401);
  next();
}
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; media-src https: 'self'; object-src 'none'; base-uri 'none'",
  );
  next();
});
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
app.use(express.json(), express.static("public"));
app.get("/admin", (req, res) => res.redirect("/admin.html"));
if (local) app.use("/images", express.static("data/images"));
app.use(["/api", "/images"], (req, res, next) => {
  if (!db && req.originalUrl.split("?")[0] !== "/api/profile")
    return res
      .status(503)
      .send("Set TURSO_AUTH_TOKEN in Vercel and redeploy to enable editing.");
  if (!db && req.method !== "GET") return res.sendStatus(503);
  next();
});
app.get("/images/:name", async (req, res) => {
  const [row] = await query("SELECT photo FROM images WHERE path=?", req.path);
  if (!row) return res.sendStatus(404);
  res.type("jpg").send(Buffer.from(row.photo));
});
for (const name of Object.keys(defaults["Social links"])) {
  const icon = icons["si" + name[0] + name.slice(1).toLowerCase()];
  app.get("/" + name + ".svg", (req, res) =>
    res
      .type("svg")
      .send(
        icon.svg.replace(
          "<svg",
          '<svg fill="' + (name === "Spotify" ? "black" : "white") + '"',
        ),
      ),
  );
}
app.get("/api/profile", async (req, res) => {
  const [row] = db ? await query("SELECT content FROM profile WHERE id=1") : [];
  res.json(row ? JSON.parse(row.content) : defaults);
});
function valid(group, k, v, original) {
  if (typeof original === "boolean") return typeof v === "boolean";
  if (typeof v !== "string" || v.length > 5000) return false;
  if (group === "Colors") return /^#[a-f0-9]{6}$/i.test(v);
  if (k.endsWith("image"))
    return (
      /^\/(images\/[a-f0-9]+\.jpg|\w+\.webp)$/.test(v) ||
      /^https:\/\/.+/.test(v)
    );
  if (group === "Social links" || k.endsWith("URL"))
    return (
      !v ||
      /^https?:\/\/[^\s]+$/i.test(v) ||
      (k === "Contact URL" && /^mailto:\S+$/i.test(v))
    );
  return true;
}
app.put("/api/profile", admin, async (req, res) => {
  const profile = {};
  for (const [group, fields] of Object.entries(defaults)) {
    profile[group] = {};
    for (const [k, original] of Object.entries(fields)) {
      const v = req.body?.[group]?.[k];
      if (!valid(group, k, v, original))
        return res
          .status(400)
          .json({ group, field: k, message: "Check " + group + " / " + k });
      profile[group][k] = v;
    }
  }
  await query(
    "INSERT OR REPLACE INTO profile VALUES(1,?)",
    JSON.stringify(profile),
  );
  res.sendStatus(200);
});
app.post(
  "/api/image",
  admin,
  multer({ limits: { fileSize: 3000000, files: 1 } }).single("image"),
  async (req, res) => {
    const bytes = req.file?.buffer;
    if (!bytes || bytes.length < 2 || bytes.readUInt16BE(0) !== 0xffd8)
      return res.sendStatus(400);
    const path = "/images/" + randomBytes(16).toString("hex") + ".jpg";
    await query("INSERT INTO images VALUES(?,?)", path, bytes);
    res.json({ path });
  },
);
app.post("/api/subscribe", async (req, res) => {
  const email = req.body?.email;
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^\S+@[^@\s]+\.\S+$/.test(email)
  )
    return res.sendStatus(400);
  await query(
    "INSERT OR IGNORE INTO subscribers VALUES(?)",
    email.toLowerCase(),
  );
  res.sendStatus(200);
});
app.get("/api/subscribers", admin, async (req, res) =>
  res
    .set("Cache-Control", "no-store")
    .json(await query("SELECT email FROM subscribers")),
);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError)
    return res.status(400).send("Choose a photo under 3 MB.");
  if (error.status === 400 || error.status === 413)
    return res.status(error.status).send("Check the request format and size.");
  console.error(
    "Request failed",
    req.method,
    req.path,
    error.code || error.name,
  );
  res
    .status(503)
    .send(
      local
        ? "Database unavailable. Check the server logs."
        : "Database unavailable. Check the Turso URL and read/write token in Vercel, then redeploy.",
    );
});
export default app;
if (!VERCEL) app.listen(process.env.PORT || 3000);
