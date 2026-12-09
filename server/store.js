// JSON storage. Reads and writes to the same file are queued so two requests
// can never overwrite each other, and writes are atomic (temp file + rename).
const fs = require("node:fs/promises");
const path = require("node:path");

const queues = new Map();
const clone = (value) => JSON.parse(JSON.stringify(value));

function locked(file, task) {
  const previous = queues.get(file) || Promise.resolve();
  const next = previous.then(task, task);
  queues.set(file, next.catch(() => {}));
  return next;
}

async function readRaw(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return clone(fallback);
    throw e;
  }
}

async function writeRaw(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
  await fs.rename(temp, file);
}

const read = (file, fallback) => locked(file, () => readRaw(file, fallback));
const write = (file, data) => locked(file, () => writeRaw(file, data));

// Read, change and save in one step. `change` may mutate the data or return a new value.
const update = (file, fallback, change) =>
  locked(file, async () => {
    const data = await readRaw(file, fallback);
    const next = (await change(data)) ?? data;
    await writeRaw(file, next);
    return next;
  });

const ensure = (file, fallback) =>
  locked(file, async () => {
    try {
      await fs.access(file);
    } catch {
      await writeRaw(file, fallback);
    }
  });

module.exports = { read, write, update, ensure };
