const express = require("express");
const crypto = require("node:crypto");
const { FILES } = require("../config");
const store = require("../store");
const { wrap, httpError } = require("../util");

const router = express.Router();
const attempts = new Map();

const hashPassword = (password, salt = crypto.randomBytes(16).toString("hex")) =>
  new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve({ salt, hash: key.toString("hex") }))),
  );

async function passwordMatches(item, password) {
  const candidate = Buffer.from((await hashPassword(password, item.salt)).hash, "hex");
  const stored = Buffer.from(item.hash, "hex");
  return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
}

function rateLimit(req, res, next) {
  const now = Date.now();
  const entry = attempts.get(req.ip) || { count: 0, reset: now + 10 * 60 * 1000 };
  if (now > entry.reset) Object.assign(entry, { count: 0, reset: now + 10 * 60 * 1000 });
  if (entry.count >= 12) return res.status(429).json({ error: "Too many password attempts. Try again later." });
  entry.count++;
  attempts.set(req.ip, entry);
  next();
}

router.get("/", wrap(async (_req, res) => {
  const locks = await store.read(FILES.locks, {});
  res.json(Object.fromEntries(Object.entries(locks).map(([id, l]) => [id, { name: l.name, locked: l.locked }])));
}));

router.post("/", wrap(async (req, res) => {
  const { id, name, password } = req.body || {};
  if (typeof id !== "string" || !id || id.length > 500 || typeof name !== "string" || name.length > 250 || typeof password !== "string" || password.length < 8 || password.length > 200)
    throw httpError(400, "Provide a valid book and a password of at least 8 characters.");
  const { salt, hash } = await hashPassword(password);
  const now = new Date().toISOString();
  await store.update(FILES.locks, {}, (locks) => void (locks[id] = { name, salt, hash, locked: true, createdAt: now, updatedAt: now }));
  res.status(201).json({ ok: true });
}));

router.post("/:id/unlock", rateLimit, wrap(async (req, res) => {
  const locks = await store.read(FILES.locks, {});
  const item = locks[req.params.id];
  if (!item) throw httpError(404, "This book has no password lock.");
  if (typeof req.body?.password !== "string" || !(await passwordMatches(item, req.body.password)))
    throw httpError(401, "Incorrect password.");
  // Verify only. The unlocked state lives in the current browser session.
  res.json({ ok: true });
}));

module.exports = router;
