import { parseReelLink } from "./reels.js";
import express from "express";
import multer from "multer";
import fs from "node:fs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@libsql/client";
import { createClient as remoteClient } from "@libsql/client/web";
import * as icons from "simple-icons";
import defaults from "./defaults.json" with { type: "json" };
const app = express();
const { VERCEL, VERCEL_ENV } = process.env;
const setting = (name) =>
  process.env[name]
    ?.trim()
    .replace(/^(['"])(.*)\1$/, "$2")
    .trim();
const token = setting("TURSO_AUTH_TOKEN");
const expectedHost = "sureshpro-sureshapps.aws-ap-southeast-1.turso.io";
const tursoUrl =
  setting("TURSO_DATABASE_URL") ||
  (VERCEL || token ? "libsql://" + expectedHost : undefined);
const localPath = fs.existsSync("data/profile.sqlite")
  ? "data/profile.sqlite"
  : "data/sureshpro.db";
const local = !VERCEL && !tursoUrl;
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
let db, configurationError;
let target = "Local SQLite";
if (local) db = createClient({ url: "file:" + localPath });
else {
  target = "Turso";
  try {
    const url = new URL(tursoUrl.replace(/^libsql:/i, "https:"));
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.searchParams.has("tls")
    )
      throw Error();
    target =
      url.hostname === expectedHost
        ? "Turso / sureshpro"
        : "Turso / custom database";
    if (!token)
      configurationError =
        "Set TURSO_AUTH_TOKEN in Vercel and redeploy to enable editing.";
    else db = remoteClient({ url: url.href, authToken: token });
  } catch {
    configurationError =
      "Check TURSO_DATABASE_URL in Vercel. Use the libsql:// database URL and redeploy.";
  }
}
const deployment = VERCEL_ENV || (VERCEL ? "Vercel" : "local");
function databaseError(error) {
  if (local) return "Database unavailable. Check the server logs.";
  const detail = [
    error.message,
    error.code,
    error.cause?.message,
    error.cause?.status,
  ].join(" ");
  if (
    /401|403|unauthorized|forbidden|readonly|read.only|permission|auth_failed/i.test(
      detail,
    )
  )
    return "Turso denied access. Check the database and use a valid read/write TURSO_AUTH_TOKEN, then redeploy.";
  return "Database unavailable. Check the Turso URL and read/write token in Vercel, then redeploy.";
}
let ready;
async function query(sql, ...args) {
  ready ??= db
    .batch(
      [
        "CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY,content TEXT)",
        "CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY)",
        "CREATE TABLE IF NOT EXISTS reels(id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL UNIQUE)",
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
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; media-src https: 'self'; frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com; object-src 'none'; base-uri 'none'",
  );
  next();
});
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
app.use(express.json(), express.static("public"));
app.get(
  ["/personal", "/profession", "/social", "/journey", "/reels"],
  (req, res) => res.sendFile("public/index.html", { root: "." }),
);
app.get("/admin", (req, res) => res.redirect("/admin.html"));
if (local) app.use("/images", express.static("data/images"));
const previousPalette = {
  Background: "#100e32",
  Wave: "#6241db",
  Glow: "#d54cff",
  Accent: "#823afa",
  Highlight: "#f044e0",
  Text: "#ffffff",
  Card: "#f3efff",
  Ink: "#191533",
};
async function readProfile() {
  const [row] = await query("SELECT content FROM profile WHERE id=1");
  if (!row) return null;
  const { themeVersion, ...profile } = JSON.parse(row.content);
  if (themeVersion === 3) {
    profile.Profile = { ...defaults.Profile, ...profile.Profile };
    profile["Personal images"] = {
      ...defaults["Personal images"],
      ...profile["Personal images"],
    };
    if (profile.Charts) delete profile.Charts["Show sample data label"];
    return { ...defaults, ...profile };
  }
  // Only replace stock values. Older profiles may have different sets of fields.
  const ivoryPalette = {
    Background: "#f5ebe1",
    Wave: "#eee0d0",
    Glow: "#ffc29e",
    Accent: "#003626",
    Highlight: "#f46e48",
    Text: "#10271f",
    Card: "#fff7ee",
    Ink: "#172620",
  };
  const stock = {
    Profile: {
      "Portrait image": ["/portrait.webp"],
      Tagline: [
        "Fashion • Travel • Lifestyle",
        "Travel  •  Lifestyle  •  Content Creator",
      ],
      Bio: [
        "Sharing places, outfits and daily moments that make life more beautiful.",
        "Sharing places, outfits and daily moments that make life more beautiful. ✨",
      ],
    },
    "Social links": { Pinterest: ["https://pinterest.com/"] },
    "Link 1": { Title: ["Outfit Looks"] },
    Feature: { "Cover image": ["/greece.webp"] },
    Gallery: {
      "First image": ["/portrait.webp", "/fashion.webp"],
      "Second image": ["/greece.webp"],
      "Third image": ["/coffee.webp"],
      "Fourth image": ["/palms.webp"],
    },
  };
  const upgraded = structuredClone(defaults);
  for (const [group, fields] of Object.entries(upgraded)) {
    for (const key of Object.keys(fields)) {
      const value = profile[group]?.[key];
      const oldValues =
        group === "Colors"
          ? [previousPalette[key], ivoryPalette[key]]
          : (stock[group]?.[key] ?? []);
      if (value !== undefined && !oldValues.includes(value))
        fields[key] = value;
    }
  }
  return upgraded;
}
app.get("/api/status", async (req, res) => {
  const info = { deployment, target };
  if (!db)
    return res
      .status(503)
      .json({ ...info, connected: false, message: configurationError });
  try {
    const profile = await readProfile();
    res.json({
      ...info,
      connected: true,
      profile: profile ? "saved" : "defaults",
    });
  } catch (error) {
    res
      .status(503)
      .json({ ...info, connected: false, message: databaseError(error) });
  }
});
app.use(["/api", "/images"], (req, res, next) => {
  if (
    !db &&
    !(req.method === "GET" && req.originalUrl.split("?")[0] === "/api/profile")
  )
    return res.status(503).send(configurationError);
  next();
});
app.get(["/images/:name", "/api/images/:name"], async (req, res) => {
  const [row] = await query(
    "SELECT photo FROM images WHERE path=?",
    "/images/" + req.params.name,
  );
  if (!row) return res.sendStatus(404);
  res
    .type(req.path.endsWith(".png") ? "png" : "jpg")
    .send(Buffer.from(row.photo));
});
for (const name of Object.keys(defaults["Social links"])) {
  const icon =
    name === "Podcasts"
      ? icons.siApplepodcasts
      : icons["si" + name[0] + name.slice(1).toLowerCase()];
  app.get("/" + name + ".svg", (req, res) =>
    res
      .type("svg")
      .send(
        icon.svg.replace(
          "<svg",
          '<svg fill="' +
            (name === "Spotify"
              ? "black"
              : name === "YouTube"
                ? "#ff0000"
                : "white") +
            '"',
        ),
      ),
  );
}
app.get("/api/profile", async (req, res) => {
  const saved = db ? await readProfile() : null;
  res.set("X-Profile-Source", saved ? "saved" : "defaults");
  res.json(saved ?? defaults);
});
function valid(group, k, v, original) {
  if (typeof original === "boolean") return typeof v === "boolean";
  if (typeof v !== "string" || v.length > 5000) return false;
  if (group === "Charts") {
    const items = v.split(",").map((item) => item.trim());
    const count = ["Months", "Developer", "Designer"].includes(k) ? 7 : 5;
    if (items.length !== count || items.some((item) => !item)) return false;
    if (k === "Months") return items.every((item) => item.length <= 3);
    if (["Skills", "Creativity"].includes(k))
      return items.every((item) => item.length <= 24);
    if (!items.every((item) => /^\d{1,3}$/.test(item) && Number(item) <= 100))
      return false;
    return (
      k !== "Design shares" ||
      items.reduce((sum, item) => sum + Number(item), 0) === 100
    );
  }
  if (group === "Colors") return /^#[a-f0-9]{6}$/i.test(v);
  if (
    ["Logo image", "Background image", "Story background image"].includes(k) &&
    !v
  )
    return true;
  if (k === "Logo image" && /^\/[\w-]+\.(?:png|webp|jpe?g)$/i.test(v))
    return true;
  if (k.endsWith("image"))
    return (
      /^\/(images\/[a-f0-9]+\.(?:jpg|png)|\w+\.webp)$/.test(v) ||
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
    JSON.stringify({ ...profile, themeVersion: 3 }),
  );
  res.sendStatus(200);
});
app.post(
  "/api/image",
  admin,
  multer({ limits: { fileSize: 3000000, files: 1 } }).single("image"),
  async (req, res) => {
    const bytes = req.file?.buffer;
    if (!bytes || bytes.length < 8) return res.sendStatus(400);
    const png = bytes.toString("hex", 0, 8) === "89504e470d0a1a0a";
    if (!png && bytes.readUInt16BE(0) !== 0xffd8) return res.sendStatus(400);
    const path =
      "/images/" + randomBytes(16).toString("hex") + (png ? ".png" : ".jpg");
    await query("INSERT INTO images VALUES(?,?)", path, bytes);
    res.json({ path });
  },
);
app.get("/api/reels", async (req, res) => {
  const rows = await query(
    "SELECT id AS reelId, url FROM reels ORDER BY id DESC",
  );
  res.json(
    rows
      .map(({ reelId, url }) => ({ reelId, ...parseReelLink(url) }))
      .filter((reel) => reel.provider),
  );
});
app.post("/api/reels", admin, async (req, res) => {
  const reel = parseReelLink(req.body?.url);
  if (!reel)
    return res
      .status(400)
      .json({
        message: "Enter a valid HTTPS YouTube, Instagram or TikTok video link.",
      });
  await query("INSERT OR IGNORE INTO reels(url) VALUES(?)", reel.url);
  res.sendStatus(204);
});
app.delete("/api/reels/:id", admin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(400);
  await query("DELETE FROM reels WHERE id=?", id);
  res.sendStatus(204);
});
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
  res.status(503).send(databaseError(error));
});
export default app;
if (!VERCEL) app.listen(process.env.PORT || 3000);
