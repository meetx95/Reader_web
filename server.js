const express = require("express");
const helmet = require("helmet");
const fs = require("node:fs/promises");
const cfg = require("./server/config");
const store = require("./server/store");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "4mb" }));

app.use("/api/profile", require("./server/routes/profile"));
app.use("/api/library", require("./server/routes/library"));
app.use("/api/locks", require("./server/routes/locks"));
app.use("/api", require("./server/routes/progress"));
app.use("/api", require("./server/routes/settings"));
app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Unknown API route." }),
);

app.use(express.static(cfg.PUBLIC_DIR, { dotfiles: "ignore" }));

app.use((err, _req, res, _next) => {
  if (!err.expose) console.error(err);
  res.status(err.status || 500).json({
    error: err.expose ? err.message : "Something went wrong on the server.",
  });
});

(async () => {
  for (const dir of [cfg.DATA_DIR, cfg.BOOKS_DIR, cfg.AVATAR_DIR, cfg.TMP_DIR])
    await fs.mkdir(dir, { recursive: true });
  for (const [name, fallback] of Object.entries(cfg.DEFAULTS))
    await store.ensure(cfg.FILES[name], fallback);
  app.listen(cfg.PORT, () =>
    console.log(`Reader running at http://localhost:${cfg.PORT}`),
  );
})();
