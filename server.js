import express from "express";
import multer from "multer";
import fs from "node:fs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import * as icons from "simple-icons";
import defaults from "./defaults.json" with { type: "json" };
const app = express();
fs.mkdirSync("data/images", { recursive: true });
if (!process.env.ADMIN_PASSWORD && !fs.existsSync("data/password"))
  fs.writeFileSync("data/password", randomBytes(18).toString("hex"), {
    mode: 0o600,
  });
const key = Buffer.from(
  "Bearer " +
    (process.env.ADMIN_PASSWORD ||
      fs.readFileSync("data/password", "utf8").trim()),
);
const db = new DatabaseSync("data/profile.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY,content TEXT); CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY)",
);
function admin(req, res, next) {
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
app.use(express.json(), express.static("public"));
app.get("/admin", (req, res) =>
  res.sendFile("public/admin.html", { root: "." }),
);
app.use("/images", express.static("data/images"));
app.get("/icons.js", (req, res) =>
  res.sendFile("node_modules/lucide/dist/umd/lucide.min.js", { root: "." }),
);
app.get("/font.woff2", (req, res) =>
  res.sendFile(
    "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
    { root: "." },
  ),
);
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
app.get("/api/profile", (req, res) =>
  res.json(
    JSON.parse(
      db.prepare("SELECT content FROM profile").get()?.content || "null",
    ) || defaults,
  ),
);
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
app.put("/api/profile", admin, (req, res) => {
  const profile = {};
  for (const [group, fields] of Object.entries(defaults)) {
    profile[group] = {};
    for (const [k, original] of Object.entries(fields)) {
      const v = req.body?.[group]?.[k];
      if (!valid(group, k, v, original))
        return res.status(400).send("Check " + group + " / " + k);
      profile[group][k] = v;
    }
  }
  db.prepare("INSERT OR REPLACE INTO profile VALUES(1,?)").run(
    JSON.stringify(profile),
  );
  res.sendStatus(200);
});
app.post(
  "/api/image",
  admin,
  multer({ limits: { fileSize: 5000000, files: 1 } }).single("image"),
  (req, res) => {
    const bytes = req.file?.buffer;
    if (bytes?.readUInt16BE(0) !== 0xffd8) return res.sendStatus(400);
    const path = "/images/" + randomBytes(16).toString("hex") + ".jpg";
    fs.writeFileSync("data" + path, bytes);
    res.json({ path });
  },
);
app.post("/api/subscribe", (req, res) => {
  const email = req.body?.email;
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^\S+@[^@\s]+\.\S+$/.test(email)
  )
    return res.sendStatus(400);
  db.prepare("INSERT OR IGNORE INTO subscribers VALUES(?)").run(
    email.toLowerCase(),
  );
  res.sendStatus(200);
});
app.get("/api/subscribers", admin, (req, res) =>
  res
    .set("Cache-Control", "no-store")
    .json(db.prepare("SELECT email FROM subscribers").all()),
);
app.listen(process.env.PORT || 3000);
