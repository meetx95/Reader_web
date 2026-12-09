const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const { FILES, DEFAULTS, AVATAR_DIR } = require("../config");
const store = require("../store");
const { wrap, httpError } = require("../util");

const router = express.Router();
const FILE = FILES.profile;
const avatarPath = (p) => path.join(AVATAR_DIR, path.basename(p.avatarFile));

const view = (p) => ({
  displayName: p.displayName,
  username: p.username,
  bio: p.bio,
  avatarFile: p.avatarFile || "",
  updatedAt: p.updatedAt || "",
  avatar: p.avatarFile ? `/api/profile/avatar?v=${encodeURIComponent(p.updatedAt || "0")}` : "",
});

router.get("/", wrap(async (_req, res) => res.json(view(await store.read(FILE, DEFAULTS.profile)))));

router.get("/avatar", wrap(async (_req, res) => {
  const profile = await store.read(FILE, DEFAULTS.profile);
  if (!profile.avatarFile) return res.sendStatus(404);
  res.sendFile(avatarPath(profile), (err) => err && !res.headersSent && res.sendStatus(404));
}));

router.put("/", wrap(async (req, res) => {
  const body = req.body || {};
  const displayName = String(body.displayName || "").trim().slice(0, 40);
  const username = String(body.username || "").trim();
  const bio = String(body.bio || "").trim().slice(0, 180);
  if (!displayName || !/^[a-zA-Z0-9_.]{3,24}$/.test(username))
    throw httpError(400, "Enter a display name and a username (3–24 letters, numbers, dots or underscores).");

  const saved = await store.update(FILE, DEFAULTS.profile, async (profile) => {
    Object.assign(profile, { displayName, username, bio, updatedAt: new Date().toISOString() });
    delete profile.avatar; // older versions kept the image inside this JSON file

    if ((body.removeAvatar || body.avatar) && profile.avatarFile) {
      await fs.unlink(avatarPath(profile)).catch(() => {});
      profile.avatarFile = "";
    }
    if (body.avatar) {
      const match = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.avatar));
      if (!match) throw httpError(400, "Profile picture must be a PNG, JPG, WEBP or GIF image.");
      const image = Buffer.from(match[2], "base64");
      if (image.length > 2 * 1024 * 1024) throw httpError(400, "Profile picture must be under 2 MB.");
      const name = `avatar-${Date.now()}.${match[1] === "jpeg" ? "jpg" : match[1]}`;
      await fs.mkdir(AVATAR_DIR, { recursive: true });
      await fs.writeFile(path.join(AVATAR_DIR, name), image);
      profile.avatarFile = `storage/avatars/${name}`;
    }
  });
  res.json(view(saved));
}));

module.exports = router;
