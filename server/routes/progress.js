const express = require("express");
const { FILES } = require("../config");
const store = require("../store");
const { wrap, httpError } = require("../util");

const router = express.Router();

function cleanProgress(input = {}) {
  if (typeof input.id !== "string" || !input.id || input.id.length > 500 || typeof input.name !== "string" || input.name.length > 250)
    throw httpError(400, "Invalid book details.");
  const percent = Math.min(1, Math.max(0, Number(input.percent) || 0));
  return {
    id: input.id,
    name: input.name,
    page: Math.max(1, Math.floor(Number(input.page) || 1)),
    totalPages: Math.max(0, Math.floor(Number(input.totalPages) || 0)),
    percent,
    locator: typeof input.locator === "string" ? input.locator.slice(0, 1000) : "",
    lastReadAt: new Date().toISOString(),
    completed: Boolean(input.completed) || percent >= 0.98,
  };
}

router.get("/progress", wrap(async (_req, res) => res.json(await store.read(FILES.progress, {}))));
router.get("/history", wrap(async (_req, res) => res.json(await store.read(FILES.history, []))));

// One call saves the position and moves the book to the top of the history.
router.put("/progress", wrap(async (req, res) => {
  const item = cleanProgress(req.body);
  await store.update(FILES.progress, {}, (progress) => void (progress[item.id] = item));
  await store.update(FILES.history, [], (history) => [item, ...history.filter((h) => h.id !== item.id)].slice(0, 500));
  res.json({ ok: true });
}));

router.delete("/history", wrap(async (_req, res) => {
  await store.write(FILES.history, []);
  res.json([]);
}));

module.exports = router;
