/* Library page. */
function visibleBooks() {
  const { q, sort, filter } = libraryView;
  const needle = q.trim().toLowerCase();
  const read = (b) => progressRecords[b.id];
  const last = (b) => Date.parse(read(b)?.lastReadAt || 0) || 0;
  const added = (b) => Date.parse(b.addedAt) || 0;
  const filters = {
    all: () => true,
    favorites: (b) => b.favorite,
    reading: (b) => read(b) && !read(b).completed,
    done: (b) => read(b)?.completed,
  };
  const sorts = {
    recent: (a, b) => last(b) - last(a) || added(b) - added(a),
    added: (a, b) => added(b) - added(a),
    name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
    progress: (a, b) => (read(b)?.percent || 0) - (read(a)?.percent || 0),
  };
  return savedLibrary
    .filter((b) => b.name.toLowerCase().includes(needle) && filters[filter](b))
    .sort(sorts[sort]);
}

const bookTitle = (b) => b.name.replace(/\.[^.]+$/, "");

function bookCard(b, index, animate) {
  const p = progressRecords[b.id];
  const locked = !!locks[b.id]?.locked;
  return `<article class="card${animate ? " enter" : ""}" tabindex="0" data-id="${esc(b.id)}" style="--i:${index};--h:${hue(b.name)}" title="${esc(b.name)}">
    <div class="cover"><b>${esc(bookTitle(b))}</b><small><span>${esc((b.ext || ext(b.name)).toUpperCase())}</span>${locked ? ic("lock") : ""}</small></div>
    <div class="card-meta"><span>${fmtSize(b.size)} · ${p ? fmtDate(p.lastReadAt) : "Not started"}</span><div class="meter"><i style="width:${Math.round((p?.percent || 0) * 100)}%"></i></div></div>
    <div class="card-actions">
      <button data-act="fav" aria-pressed="${!!b.favorite}" aria-label="Favorite">${ic("star")}</button>
      <button data-act="del" aria-label="Remove from library">${ic("trash")}</button>
    </div>
  </article>`;
}

function renderResume() {
  const item = readingHistory.find(
    (h) => !h.completed && savedLibrary.some((b) => b.id === h.id),
  );
  const entry = item && savedLibrary.find((b) => b.id === item.id);
  $("resume").innerHTML = entry
    ? `<div class="resume" data-id="${esc(entry.id)}">
        <div class="cover" style="--h:${hue(entry.name)}"></div>
        <div class="resume-info"><span class="muted">Continue reading</span><strong>${esc(bookTitle(entry))}</strong>
          <div class="meter"><i style="width:${Math.round(item.percent * 100)}%"></i></div>
          <span class="muted">${item.totalPages ? `Page ${item.page} of ${item.totalPages} · ` : ""}${fmtDate(item.lastReadAt)}</span></div>
        <button class="primary">Resume</button></div>`
    : "";
}

function renderLibrary() {
  const first = !renderLibrary.done;
  renderLibrary.done = true;
  const has = savedLibrary.length > 0;
  const list = visibleBooks();
  $("libSummary").textContent = has
    ? `${savedLibrary.length} ${savedLibrary.length === 1 ? "book" : "books"} saved on this computer`
    : "Nothing here yet";
  $("empty").hidden = has;
  $("libTools").hidden = $("grid").hidden = !has;
  $("grid").innerHTML = list.length
    ? list.map((b, i) => bookCard(b, i, first && i < 18)).join("")
    : '<p class="muted no-match">No books match your search or filter.</p>';
  renderResume();
}

async function addFiles(list) {
  const add = [...list].filter(
    (f) =>
      SUPPORTED.includes(ext(f.name)) || (f.type || "").startsWith("text/"),
  );
  if (!add.length) return toast("No supported books found");
  const form = new FormData();
  add.forEach((f) => {
    form.append("books", f, f.name);
    form.append("paths", f.webkitRelativePath || f.name);
  });
  toast(`Saving ${add.length} ${add.length === 1 ? "book" : "books"}…`);
  try {
    const { added, skipped } = await api("/library", {
      method: "POST",
      body: form,
    });
    savedLibrary = [...savedLibrary, ...added];
    renderLibrary();
    toast(
      added.length
        ? `${added.length} saved${skipped ? `, ${skipped} already in your library` : ""}`
        : "Those books are already in your library",
    );
    if (added.length === 1) openFile(added[0]);
  } catch (e) {
    toast(e.message);
  }
}

async function toggleFavorite(entry) {
  entry.favorite = !entry.favorite;
  renderLibrary();
  try {
    await send(`/library/${encodeURIComponent(entry.id)}`, "PATCH", {
      favorite: entry.favorite,
    });
  } catch (e) {
    entry.favorite = !entry.favorite;
    renderLibrary();
    toast(e.message);
  }
}

async function removeBook(entry) {
  const ok = await ask({
    title: "Remove this book?",
    text: `“${entry.name}” and its reading progress will be deleted from this computer.`,
    ok: "Remove",
    danger: true,
  });
  if (!ok) return;
  try {
    await api(`/library/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
    if (current && fileId(current) === entry.id) closeBook(false);
    savedLibrary = savedLibrary.filter((b) => b.id !== entry.id);
    delete progressRecords[entry.id];
    delete locks[entry.id];
    readingHistory = readingHistory.filter((h) => h.id !== entry.id);
    renderLibrary();
    toast("Book removed");
  } catch (e) {
    toast(e.message);
  }
}

function onGridClick(e) {
  const node = e.target.closest("[data-id]");
  const entry = node && savedLibrary.find((b) => b.id === node.dataset.id);
  if (!entry) return;
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "fav") toggleFavorite(entry);
  else if (act === "del") removeBook(entry);
  else openFile(entry);
}
