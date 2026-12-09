const fileId = (f) => f._vaultId || `${f.name}::${f.size}::${f.lastModified}`;
const getSavedProgress = (file) => progressRecords[fileId(file)] || null;

async function saveProgress(file, page, total, locator) {
  if (!file) return;
  const id = fileId(file);
  const percent =
    total > 0
      ? Math.min(1, Math.max(0, (page - 1) / Math.max(1, total - 1)))
      : 0;
  const record = {
    id,
    name: file.name,
    page: Math.max(1, page || 1),
    totalPages: total || 0,
    percent,
    locator: locator || "",
    lastReadAt: new Date().toISOString(),
    completed: percent >= 0.98,
  };
  progressRecords[id] = record;
  readingHistory = [record, ...readingHistory.filter((x) => x.id !== id)];
  $("pageStatus").textContent =
    `Page ${record.page}${total ? ` / ${total}` : ""}`;
  if (document.body.dataset.view === "profile") renderStats();
  try {
    await send("/progress", "PUT", record);
  } catch (e) {
    console.warn("Progress could not be saved", e);
  }
}
