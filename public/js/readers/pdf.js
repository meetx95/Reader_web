/* PDF reader */

let workerReady = null;

function initPdfWorker() {
  if (!workerReady)
    workerReady = fetch(
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
    )
      .then((r) => r.text())
      .then((t) => {
        pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
          new Blob([t], { type: "text/javascript" }),
        );
      });
  return workerReady;
}

async function openPdf(f) {
  await initPdfWorker();
  pdfDoc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
  $("pdf").style.display = "flex";
  await renderPdf(false);
  const saved = getSavedProgress(current);
  requestAnimationFrame(() => {
    if (saved?.page) {
      const pageNode = $("pdf").children[saved.page - 1];
      if (pageNode) pageNode.scrollIntoView({ block: "start" });
    }
    updatePdfPage();
  });
}

function updatePdfPage() {
  if (!pdfDoc || !$("pdf").children.length) return;
  const viewTop = $("view").getBoundingClientRect().top;
  let currentPage = 1;
  [...$("pdf").children].some((node, index) => {
    if (node.getBoundingClientRect().bottom > viewTop + 80) {
      currentPage = index + 1;
      return true;
    }
    return false;
  });
  saveProgress(current, currentPage, pdfDoc.numPages);
}

async function renderPdf(keepPos) {
  if (!pdfDoc) return;
  const v = $("view"),
    ratio =
      v.scrollHeight > v.clientHeight
        ? v.scrollTop / (v.scrollHeight - v.clientHeight)
        : 0;
  if (pdfObs) pdfObs.disconnect();
  const host = $("pdf");
  host.innerHTML = "";
  const scale = Math.min(3, Math.max(0.6, (settings.size / 19) * 1.3));
  const first = await pdfDoc.getPage(1);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const holders = [];
  pdfObs = new IntersectionObserver(
    (es) =>
      es.forEach((en) => {
        if (en.isIntersecting && !en.target._done) {
          en.target._done = true;
          drawPage(en.target, scale, dpr);
        }
      }),
    { root: v, rootMargin: "800px 0px" },
  );
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const vp = first.getViewport({ scale });
    const c = document.createElement("canvas");
    c._n = i;
    c.width = vp.width * dpr;
    c.height = vp.height * dpr;
    c.style.width = vp.width + "px";
    c.style.height = vp.height + "px";
    host.append(c);
    pdfObs.observe(c);
  }
  if (keepPos)
    requestAnimationFrame(
      () => (v.scrollTop = ratio * (v.scrollHeight - v.clientHeight)),
    );
}

async function drawPage(c, scale, dpr) {
  const p = await pdfDoc.getPage(c._n),
    vp = p.getViewport({ scale });
  c.width = vp.width * dpr;
  c.height = vp.height * dpr;
  c.style.width = vp.width + "px";
  c.style.height = vp.height + "px";
  await p.render({
    canvasContext: c.getContext("2d"),
    viewport: vp,
    transform: [dpr, 0, 0, dpr, 0, 0],
  }).promise;
}

$("view").addEventListener("scroll", () => {
  if (pdfDoc) {
    clearTimeout(updatePdfPage.t);
    updatePdfPage.t = setTimeout(updatePdfPage, 350);
  }
});
