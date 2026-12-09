function resetViews() {
  if (rendition) {
    try {
      rendition.destroy();
    } catch {}
    rendition = null;
  }
  if (book) {
    try {
      book.destroy();
    } catch {}
    book = null;
  }
  if (pdfObs) {
    pdfObs.disconnect();
    pdfObs = null;
  }
  pdfDoc = null;
  mangaObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  mangaObjectUrls = [];
  mangaPages = [];
  mangaPageIndex = 0;
  pdfDoc = null;
  $("text").style.display =
    $("pdf").style.display =
    $("imageReader").style.display =
    $("epubWrap").style.display =
      "none";
  $("prev").style.display = $("next").style.display = "none";
  $("tocBtn").style.display = "none";
  $("pdf").innerHTML = "";
  $("text").innerHTML = "";
  $("view").scrollTop = 0;
  $("bar").style.width = "0";
}

function keyNav(e) {
  if (document.body.dataset.view !== "reader") return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
  if (mangaPages.length && $("imageReader").style.display === "flex") {
    if (e.key === "ArrowRight" || e.key === "PageDown") changeMangaPage(1);
    if (e.key === "ArrowLeft" || e.key === "PageUp") changeMangaPage(-1);
    return;
  }
  if (!rendition || $("epubWrap").style.display !== "block") return;
  if (e.key === "ArrowRight" || e.key === "PageDown") rendition.next();
  if (e.key === "ArrowLeft" || e.key === "PageUp") rendition.prev();
}

$("prev").onclick = () => {
  if (!changeMangaPage(-1) && rendition) rendition.prev();
};

$("next").onclick = () => {
  if (!changeMangaPage(1) && rendition) rendition.next();
};

addEventListener("keyup", keyNav);

// open & close
async function loadStoredFile(entry) {
  const res = await fetch(
    `${API}/library/${encodeURIComponent(entry.id)}/content`,
  );
  if (!res.ok) throw new Error("Could not load the saved book file.");
  const blob = await res.blob();
  const file = new File([blob], entry.name, {
    type: entry.mimeType || blob.type,
    lastModified: entry.lastModified || Date.now(),
  });
  file._vaultId = entry.id;
  return file;
}

async function openFile(entry) {
  if (isLocked(entry.id) && !(await unlockEntry(entry))) return;
  let file;
  try {
    file = await loadStoredFile(entry);
  } catch (e) {
    return toast(e.message);
  }
  current = file;
  resetViews();
  $("toc").hidden = true;
  go("reader");
  $("title").textContent = entry.name;
  document.title = `${entry.name} — Reader`;
  updateLockBtn();
  try {
    const type = ext(file.name);
    if (type === "epub") await openEpub(file);
    else if (type === "pdf") await openPdf(file);
    else if (type === "cbz") await openCBZ(file);
    else if (type === "docx") await openDocx(file);
    else if (type === "html" || type === "htm") await openHtml(file);
    else await openText(file);
  } catch (err) {
    console.error(err);
    toast(`Could not open: ${err.message || err}`);
  }
}

function closeBook(navigate = true) {
  resetViews();
  current = null;
  $("toc").hidden = true;
  $("title").textContent = "No book open";
  document.title = "Reader";
  updateLockBtn();
  if (navigate) go("library");
}

function buildToc(toc) {
  const flat = [];
  (function walk(items, depth) {
    items.forEach((item) => {
      flat.push([item, depth]);
      if (item.subitems) walk(item.subitems, depth + 1);
    });
  })(toc, 0);
  $("tocBtn").style.display = flat.length ? "" : "none";
  const list = $("tocList");
  list.replaceChildren();
  flat.forEach(([item, depth]) => {
    const row = document.createElement("button");
    row.className = "toc-item ghost";
    row.style.paddingLeft = `${14 + depth * 16}px`;
    row.textContent = item.label.trim();
    row.onclick = () => {
      rendition.display(item.href);
      $("toc").hidden = true;
    };
    list.append(row);
  });
}
$("tocBtn").onclick = () => ($("toc").hidden = !$("toc").hidden);
$("tocClose").onclick = () => ($("toc").hidden = true);
