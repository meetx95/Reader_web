/* EPUB reader */
function applyEpubTheme() {
  const night = settings.theme === "night",
    sepia = settings.theme === "sepia";
  const bg = night ? "#161616" : sepia ? "#f8f0dc" : "#ffffff",
    fg = night ? "#d3d0c8" : sepia ? "#4a3b27" : "#222";
  $("epub").style.background = bg;
  rendition.themes.override("color", fg);
  rendition.themes.override("background", bg);
  rendition.themes.override("font-family", settings.font);
  rendition.themes.override("line-height", String(settings.lineHeight));
  rendition.themes.fontSize(settings.size + "px");
}

async function openEpub(f) {
  const buf = await f.arrayBuffer();
  book = ePub(buf);
  $("epubWrap").style.display = "block";
  $("prev").style.display = $("next").style.display = "flex";
  rendition = book.renderTo("epub", {
    width: "100%",
    height: "100%",
    flow: "paginated",
    spread: "none",
  });
  rendition.hooks.content.register((c) => {
    c.document.body.style.padding = "0 6%";
  });
  applyEpubTheme();
  rendition.on("relocated", (loc) => {
    const displayedPage = loc.start.displayed?.page || 1;
    const totalPages = loc.start.displayed?.total || 0;
    saveProgress(f, displayedPage, totalPages, loc.start.cfi);
    const pct =
      book.locations && book.locations.length()
        ? book.locations.percentageFromCfi(loc.start.cfi)
        : null;
    if (pct != null) $("bar").style.width = pct * 100 + "%";
  });
  rendition.on("keyup", keyNav);
  const saved = getSavedProgress(f);
  await rendition.display(saved?.locator || undefined);
  const nav = await book.loaded.navigation;
  buildToc(nav.toc);
  book.locations.generate(1200).then(() => {
    try {
      const c = rendition.currentLocation();
      if (c && c.start)
        $("bar").style.width =
          book.locations.percentageFromCfi(c.start.cfi) * 100 + "%";
    } catch {}
  });
  const md = await book.loaded.metadata;
  if (md.title)
    $("title").textContent = md.title + (md.creator ? " — " + md.creator : "");
}
