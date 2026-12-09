const express = require("express");
const { FILES, DEFAULTS, ROOT } = require("../config");
const store = require("../store");
const { wrap } = require("../util");

const router = express.Router();
const THEMES = ["light", "sepia", "night"];
const FONTS = ["Newsreader,Georgia,serif", "Georgia,serif", "system-ui,sans-serif", "'Courier New',monospace"];
const SPACING = [1.5, 1.7, 1.85, 2.1];

router.get("/settings", wrap(async (_req, res) => res.json({ ...DEFAULTS.settings, ...(await store.read(FILES.settings, DEFAULTS.settings)) })));

router.put("/settings", wrap(async (req, res) => {
  const b = req.body || {};
  const saved = await store.update(FILES.settings, DEFAULTS.settings, (s) => {
    if (THEMES.includes(b.theme)) s.theme = b.theme;
    if (FONTS.includes(b.font)) s.font = b.font;
    if (SPACING.includes(Number(b.lineHeight))) s.lineHeight = Number(b.lineHeight);
    if (Number.isFinite(Number(b.size))) s.size = Math.min(40, Math.max(12, Math.round(Number(b.size))));
  });
  res.json(saved);
}));

// Shows the user where everything is stored.
router.get("/storage", (_req, res) =>
  res.json({
    root: ROOT,
    files: Object.values(FILES).map((f) => f.slice(ROOT.length + 1).replace(/\\/g, "/")),
    booksDir: "storage/books",
    avatarDir: "storage/avatars",
  }),
);

// Everything except password hashes, as one downloadable JSON file.
router.get("/backup", wrap(async (_req, res) => {
  const backup = { exportedAt: new Date().toISOString() };
  for (const name of ["profile", "settings", "library", "progress", "history"]) backup[name] = await store.read(FILES[name], DEFAULTS[name]);
  res.setHeader("Content-Disposition", "attachment; filename=reader-backup.json");
  res.json(backup);
}));

module.exports = router;
