const isLocked = (id) => !!locks[id]?.locked && !unlockedIds.has(id);

async function unlockEntry(entry) {
  const answer = await ask({
    title: "This book is locked",
    text: entry.name,
    fields: [{ name: "password", type: "password", label: "Password" }],
    ok: "Unlock",
  });
  if (!answer) return false;
  try {
    await send(`/locks/${encodeURIComponent(entry.id)}/unlock`, "POST", {
      password: answer.password,
    });
    unlockedIds.add(entry.id);
    toast("Book unlocked");
    return true;
  } catch (e) {
    toast(e.message);
    return false;
  }
}

function updateLockBtn() {
  const btn = $("lockBtn");
  btn.disabled = !current;
  if (current)
    btn.querySelector("span").textContent = locks[fileId(current)]?.locked
      ? "Re-lock"
      : "Lock";
}

$("lockBtn").onclick = async () => {
  if (!current) return;
  const id = fileId(current);
  if (locks[id]?.locked) {
    unlockedIds.delete(id);
    closeBook();
    return toast("Locked again for this session");
  }
  const answer = await ask({
    title: "Lock this book",
    text: "You will need this password every time you open it.",
    fields: [
      {
        name: "password",
        type: "password",
        label: "Password (8+ characters)",
        min: 8,
      },
      { name: "confirm", type: "password", label: "Confirm password", min: 8 },
    ],
    ok: "Lock book",
  });
  if (!answer) return;
  if (answer.password !== answer.confirm)
    return toast("Passwords do not match");
  try {
    await send("/locks", "POST", {
      id,
      name: current.name,
      password: answer.password,
    });
    locks = await api("/locks");
    unlockedIds.delete(id);
    closeBook();
    toast("Book locked");
  } catch (e) {
    toast(e.message);
  }
};
