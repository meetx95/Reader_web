const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const multer = require("multer");
const { randomUUID } = require("node:crypto");
const { FILES, BOOKS_DIR, TMP_DIR } = require("../config");
const store = require("../store");
const { wrap, httpError } = require("../util");

const router = express.Router();
const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 200 * 1024 * 1024, files: 100 },
});
const ALLOWED = new Set([
  "epub",
  "pdf",
  "cbz",
  "docx",
  "txt",
  "md",
  "markdown",
  "html",
  "htm",
  "rtf",
  "log",
  "json",
  "csv",
  "xml",
  "text",
  "fb2",
]);
const safeName = (name) =>
  path
    .basename(String(name || "book"))
    .replace(/[\x00-\x1f]/g, "_")
    .slice(0, 180) || "book";
const discard = (files) =>
  Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));

router.get(
  "/",
  wrap(async (_req, res) => res.json(await store.read(FILES.library, []))),
);

router.post(
  "/",
  upload.array("books", 100),
  wrap(async (req, res) => {
    const uploaded = req.files || [];
    const sources = [].concat(req.body.paths || []);
    const added = [];
    try {
      await fs.mkdir(BOOKS_DIR, { recursive: true });
      await store.update(FILES.library, [], async (library) => {
        for (const [index, file] of uploaded.entries()) {
          const name = safeName(file.originalname);
          let extension = path.extname(name).slice(1).toLowerCase();
          const allowed =
            ALLOWED.has(extension) || (file.mimetype || "").startsWith("text/");
          const duplicate = library.some(
            (b) => b.name === name && b.size === file.size,
          );
          if (!allowed || duplicate) {
            await fs.unlink(file.path).catch(() => {});
            continue;
          }
          extension = extension || "txt";
          const id = randomUUID();
          const stored = `${id}.${extension}`;
          await fs.rename(file.path, path.join(BOOKS_DIR, stored));
          const entry = {
            id,
            name,
            ext: extension,
            size: file.size,
            mimeType: file.mimetype || "application/octet-stream",
            location: `storage/books/${stored}`, // where the file lives on disk
            sourceLocation: String(sources[index] || name).slice(0, 500), // where it came from
            favorite: false,
            addedAt: new Date().toISOString(),
            lastModified: Date.now(),
          };
          library.push(entry);
          added.push(entry);
        }
      });
    } catch (e) {
      await discard(uploaded);
      throw e;
    }
    res.status(201).json({ added, skipped: uploaded.length - added.length });
  }),
);

router.get(
  "/:id/content",
  wrap(async (req, res) => {
    const library = await store.read(FILES.library, []);
    const entry = library.find((b) => b.id === req.params.id);
    if (!entry) throw httpError(404, "Saved book not found.");
    const absolute = path.join(BOOKS_DIR, path.basename(entry.location));
    try {
      await fs.access(absolute);
    } catch {
      throw httpError(404, "Saved book file is missing.");
    }
    res.type(entry.mimeType || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(entry.name)}`,
    );
    res.sendFile(absolute);
  }),
);

router.patch(
  "/:id",
  wrap(async (req, res) => {
    let found = null;
    await store.update(FILES.library, [], (library) => {
      found = library.find((b) => b.id === req.params.id);
      if (found && typeof req.body?.favorite === "boolean")
        found.favorite = req.body.favorite;
    });
    if (!found) throw httpError(404, "Saved book not found.");
    res.json(found);
  }),
);

router.delete(
  "/:id",
  wrap(async (req, res) => {
    const id = req.params.id;
    let removed = null;
    await store.update(FILES.library, [], (library) => {
      removed = library.find((b) => b.id === id);
      return library.filter((b) => b.id !== id);
    });
    if (!removed) throw httpError(404, "Saved book not found.");
    await fs
      .unlink(path.join(BOOKS_DIR, path.basename(removed.location)))
      .catch(() => {});
    await store.update(FILES.locks, {}, (locks) => void delete locks[id]);
    await store.update(
      FILES.progress,
      {},
      (progress) => void delete progress[id],
    );
    await store.update(FILES.history, [], (history) =>
      history.filter((h) => h.id !== id),
    );
    res.json({ ok: true });
  }),
);

module.exports = router;
