const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const file = (name) => path.join(DATA_DIR, name);

module.exports = {
  PORT: process.env.PORT || 3000,
  ROOT,
  PUBLIC_DIR: path.join(ROOT, "public"),
  DATA_DIR,
  BOOKS_DIR: path.join(ROOT, "storage", "books"),
  AVATAR_DIR: path.join(ROOT, "storage", "avatars"),
  TMP_DIR: path.join(ROOT, "storage", "tmp"),
  // One JSON file per kind of data.
  FILES: {
    profile: file("profile.json"),
    settings: file("settings.json"),
    library: file("library.json"),
    progress: file("reading-progress.json"),
    history: file("reading-history.json"),
    locks: file("manga-locks.json"),
  },
  DEFAULTS: {
    profile: { displayName: "Reader", username: "reader", bio: "", avatarFile: "", updatedAt: "" },
    settings: { theme: "night", size: 19, font: "Newsreader,Georgia,serif", lineHeight: 1.85 },
    library: [],
    progress: {},
    history: [],
    locks: {},
  },
};
