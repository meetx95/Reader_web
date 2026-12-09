const $ = (id) => document.getElementById(id);
const ext = (name) => (name.split(".").pop() || "").toLowerCase();
const ic = (name) =>
  `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
const fmtSize = (bytes) =>
  bytes > 1048576
    ? `${(bytes / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
const fmtDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not read yet";
const hue = (text) =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

const SUPPORTED = [
  "epub",
  "pdf",
  "cbz",
  "docx",
  "txt",
  "md",
  "markdown",
  "html",
  "htm",
  "rtf",
  "log",
  "json",
  "csv",
  "xml",
  "text",
  "fb2",
];

let settings = {
  theme: "night",
  size: 19,
  font: "Newsreader,Georgia,serif",
  lineHeight: 1.85,
};
let profile = {
  displayName: "Reader",
  username: "reader",
  bio: "",
  avatar: "",
};
let storageInfo = null;
let savedLibrary = [];
let progressRecords = {};
let readingHistory = [];
let locks = {};
let unlockedIds = new Set();
let current = null;
let rendition = null;
let book = null;
let pdfDoc = null;
let pdfObs = null;
let mangaPages = [];
let mangaPageIndex = 0;
let mangaObjectUrls = [];
const libraryView = { q: "", sort: "recent", filter: "all" };

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
}

function ask({ title, text = "", fields = [], ok = "OK", danger = false }) {
  const dlg = $("dlg");
  const box = $("dlgFields");
  $("dlgTitle").textContent = title;
  $("dlgText").textContent = text;
  $("dlgText").hidden = !text;
  box.replaceChildren();
  fields.forEach((f) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.textContent = f.label;
    Object.assign(input, {
      type: f.type || "text",
      name: f.name,
      required: true,
      minLength: f.min || 0,
      autocomplete: "off",
    });
    label.append(input);
    box.append(label);
  });
  $("dlgOk").textContent = ok;
  $("dlgOk").classList.toggle("danger", danger);
  return new Promise((resolve) => {
    const finish = (value) => {
      dlg.close();
      resolve(value);
    };
    $("dlgForm").onsubmit = (e) => {
      e.preventDefault();
      finish(Object.fromEntries(new FormData($("dlgForm"))));
    };
    $("dlgCancel").onclick = () => finish(null);
    dlg.oncancel = (e) => {
      e.preventDefault();
      finish(null);
    };
    dlg.showModal();
    box.querySelector("input")?.focus();
  });
}
