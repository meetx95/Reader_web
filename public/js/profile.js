const FALLBACK_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23252d42'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23a78bfa'/%3E%3Cpath d='M16 92c3-22 16-32 34-32s31 10 34 32' fill='%23a78bfa'/%3E%3C/svg%3E";
const avatarSrc = () => profile.avatar || FALLBACK_AVATAR;

function renderChrome() {
  $("navAvatar").src = avatarSrc();
  $("navName").textContent = profile.displayName || "Profile";
}

function renderStats() {
  const done = (id) => progressRecords[id]?.completed;
  $("statBooks").textContent = savedLibrary.length;
  $("statReading").textContent = savedLibrary.filter(
    (b) => progressRecords[b.id] && !done(b.id),
  ).length;
  $("statDone").textContent = savedLibrary.filter((b) => done(b.id)).length;
  $("statFav").textContent = savedLibrary.filter((b) => b.favorite).length;
  const items = readingHistory.filter((h) =>
    savedLibrary.some((b) => b.id === h.id),
  );
  $("historyList").innerHTML = items.length
    ? items
        .slice(0, 30)
        .map(
          (h) =>
            `<button data-id="${esc(h.id)}"><span>${esc(h.name)}</span><small>${h.completed ? "Finished" : `Page ${h.page}${h.totalPages ? ` of ${h.totalPages}` : ""}`} · ${fmtDate(h.lastReadAt)}</small></button>`,
        )
        .join("")
    : '<p class="muted">Books you read will appear here.</p>';
}

function renderProfile() {
  renderChrome();
  $("profileAvatar").src = avatarSrc();
  $("profileName").textContent = profile.displayName;
  $("profileHandle").textContent = `@${profile.username}`;
  $("removeAvatar").hidden = !profile.avatar;
  $("displayName").value = profile.displayName || "";
  $("username").value = profile.username || "";
  $("bio").value = profile.bio || "";
  if (storageInfo) {
    const rows = [
      ...storageInfo.files,
      storageInfo.booksDir,
      storageInfo.avatarDir,
    ];
    $("paths").innerHTML =
      rows.map((p) => `<div><code>${esc(p)}</code></div>`).join("") +
      `<div><span class="muted">Project folder</span><code>${esc(storageInfo.root)}</code></div>`;
  }
  renderStats();
}

async function saveProfile(extra = {}) {
  const payload = {
    displayName: $("displayName").value.trim(),
    username: $("username").value.trim(),
    bio: $("bio").value.trim(),
    ...extra,
  };
  if (!payload.displayName || !/^[a-zA-Z0-9_.]{3,24}$/.test(payload.username))
    return toast(
      "Enter a name and a username (3–24 letters, numbers, dots or underscores).",
    );
  try {
    profile = await send("/profile", "PUT", payload);
    renderProfile();
    toast("Profile saved");
  } catch (e) {
    toast(e.message);
  }
}

$("saveProfile").onclick = () => saveProfile();
$("removeAvatar").onclick = () => saveProfile({ removeAvatar: true });
$("avatarInput").onchange = (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (
    !/^image\/(png|jpeg|webp|gif)$/.test(file.type) ||
    file.size > 2 * 1024 * 1024
  )
    return toast("Choose a PNG, JPG, WEBP or GIF under 2 MB");
  const reader = new FileReader();
  reader.onload = () => saveProfile({ avatar: reader.result });
  reader.readAsDataURL(file);
};
$("clearHistory").onclick = async () => {
  if (
    !(await ask({
      title: "Clear reading history?",
      text: "Your saved page positions stay.",
      ok: "Clear history",
      danger: true,
    }))
  )
    return;
  try {
    readingHistory = await api("/history", { method: "DELETE" });
    renderStats();
    renderResume();
    toast("Reading history cleared");
  } catch (e) {
    toast(e.message);
  }
};
$("historyList").onclick = (e) => {
  const row = e.target.closest("[data-id]");
  const entry = row && savedLibrary.find((b) => b.id === row.dataset.id);
  if (entry) openFile(entry);
};
