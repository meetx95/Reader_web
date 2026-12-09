// animation
function bindUI() {
  document.querySelectorAll("[data-theme-btn]").forEach((b) => (b.onclick = () => {
    settings.theme = b.dataset.themeBtn;
    applySettings();
  }));
  $("font").onchange = (e) => {
    settings.font = e.target.value;
    applySettings();
  };
  $("lineHeight").onchange = (e) => {
    settings.lineHeight = Number(e.target.value);
    applySettings();
  };
  const resize = (delta) => {
    settings.size = Math.min(40, Math.max(12, settings.size + delta));
    applySettings();
    if (pdfDoc) renderPdf(true);
  };
  $("sm").onclick = () => resize(-1);
  $("lg").onclick = () => resize(1);
  $("backBtn").onclick = () => go("library");
  $("fsBtn").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

  $("q").oninput = (e) => {
    libraryView.q = e.target.value;
    renderLibrary();
  };
  $("sort").onchange = (e) => {
    libraryView.sort = e.target.value;
    renderLibrary();
  };
  $("filters").onclick = (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    libraryView.filter = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    renderLibrary();
  };
  $("grid").onclick = onGridClick;
  $("resume").onclick = onGridClick;
  $("grid").onkeydown = (e) => e.key === "Enter" && e.target.matches(".card") && onGridClick(e);
  $("fileIn").onchange = (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  };
  $("dirIn").onchange = (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  ["dragenter", "dragover"].forEach((type) => addEventListener(type, (e) => {
    e.preventDefault();
    document.body.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach((type) => addEventListener(type, (e) => {
    e.preventDefault();
    document.body.classList.remove("dragging");
  }));
  addEventListener("drop", (e) => addFiles(e.dataTransfer.files));
  addEventListener("keydown", (e) => e.key === "Escape" && ($("toc").hidden = true));
}

async function loadAll() {
  const jobs = [
    api("/settings").then((s) => (settings = { ...settings, ...s })),
    api("/profile").then((p) => (profile = { ...profile, ...p })),
    api("/library").then((l) => (savedLibrary = l)),
    api("/progress").then((p) => (progressRecords = p)),
    api("/history").then((h) => (readingHistory = h)),
    api("/locks").then((l) => (locks = l)),
    api("/storage").then((s) => (storageInfo = s)),
  ];
  const results = await Promise.allSettled(jobs);
  if (results.some((r) => r.status === "rejected")) toast("Some data could not be loaded. Is the server running?");
  applySettings(false);
  renderChrome();
}

async function boot() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  applySettings(false);
  bindUI();
  const minimum = new Promise((resolve) => setTimeout(resolve, reduced ? 0 : 1200));
  await Promise.all([loadAll(), minimum]);
  const start = location.hash.slice(2);
  go(start === "profile" ? "profile" : "library", false);
  document.body.classList.add("ready");
  setTimeout(() => $("splash")?.remove(), 1400);
}

boot();
