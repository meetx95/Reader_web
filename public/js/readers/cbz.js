async function openCBZ(f) {
  if (!window.JSZip) throw new Error("CBZ support library did not load");
  const archive = await JSZip.loadAsync(await f.arrayBuffer());
  const entries = Object.values(archive.files)
    .filter(
      (entry) => !entry.dir && /\.(png|jpe?g|webp|gif|avif)$/i.test(entry.name),
    )
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (!entries.length)
    throw new Error("No supported images found in this CBZ archive");
  for (const entry of entries) {
    const blob = await entry.async("blob");
    const url = URL.createObjectURL(blob);
    mangaObjectUrls.push(url);
    mangaPages.push({ name: entry.name, url });
  }
  $("imageReader").style.display = "flex";
  const saved = getSavedProgress(f);
  mangaPageIndex = Math.min(
    mangaPages.length - 1,
    Math.max(0, (saved?.page || 1) - 1),
  );
  showMangaPage();
}

function showMangaPage() {
  if (!mangaPages.length) return;
  const page = mangaPages[mangaPageIndex];
  $("mangaPage").src = page.url;
  $("mangaPage").alt = `Page ${mangaPageIndex + 1} — ${page.name}`;
  $("pageStatus").textContent =
    `Page ${mangaPageIndex + 1} / ${mangaPages.length}`;
  $("bar").style.width = ((mangaPageIndex + 1) / mangaPages.length) * 100 + "%";
  saveProgress(current, mangaPageIndex + 1, mangaPages.length, page.name);
  $("prev").style.display = $("next").style.display = "flex";
}

function changeMangaPage(delta) {
  if (!mangaPages.length) return false;
  mangaPageIndex = Math.min(
    mangaPages.length - 1,
    Math.max(0, mangaPageIndex + delta),
  );
  showMangaPage();
  return true;
}
