/* Text, HTML and DOCX reader */

function showText() {
  const t = $("text");
  t.style.display = "block";
  applySettings();
  return t;
}

async function openText(f) {
  const raw = await f.text();
  const t = $("text");
  t.className = "";
  t.textContent = raw.replace(/\r\n?/g, "\n");
  showText();
  restoreScroll();
}

async function openHtml(f) {
  const doc = new DOMParser().parseFromString(await f.text(), "text/html");
  doc
    .querySelectorAll("script,style,iframe,object,link,meta")
    .forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((n) =>
    [...n.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value))
        n.removeAttribute(a.name);
    }),
  );
  const t = $("text");
  t.className = "html";
  t.innerHTML = DOMPurify.sanitize(doc.body.innerHTML, {
    USE_PROFILES: { html: true },
  });
  showText();
  restoreScroll();
}

async function openDocx(f) {
  const r = await mammoth.convertToHtml({
    arrayBuffer: await f.arrayBuffer(),
  });
  const t = $("text");
  t.className = "html";
  t.innerHTML = DOMPurify.sanitize(r.value, {
    USE_PROFILES: { html: true },
  });
  showText();
  restoreScroll();
}

function restoreScroll() {
  const saved = getSavedProgress(current);
  const p = saved ? saved.percent : 0;
  requestAnimationFrame(() => {
    const v = $("view");
    v.scrollTop = p * (v.scrollHeight - v.clientHeight);
    const page =
      saved?.page ||
      Math.max(
        1,
        Math.ceil(
          p * Math.max(1, v.scrollHeight / Math.max(1, v.clientHeight)),
        ) + 1,
      );
    saveProgress(
      current,
      page,
      saved?.totalPages ||
        Math.max(1, Math.ceil(v.scrollHeight / Math.max(1, v.clientHeight))),
    );
  });
}

$("view").addEventListener("scroll", () => {
  if (!current || pdfDoc || mangaPages.length || $("epubWrap").style.display === "block") return;
  const v = $("view"),
    max = v.scrollHeight - v.clientHeight,
    p = max > 0 ? v.scrollTop / max : 0;
  $("bar").style.width = p * 100 + "%";
  clearTimeout(restoreScroll.t);
  restoreScroll.t = setTimeout(() => {
    const pages = Math.max(
      1,
      Math.ceil(v.scrollHeight / Math.max(1, v.clientHeight)),
    );
    saveProgress(current, Math.min(pages, Math.floor(p * pages) + 1), pages);
  }, 500);
});
