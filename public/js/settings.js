const saveSettings = debounce(
  () =>
    send("/settings", "PUT", settings).catch(() =>
      toast("Could not save settings"),
    ),
  400,
);

function applySettings(save = true) {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.style.setProperty("--read-size", `${settings.size}px`);
  root.style.setProperty("--read-font", settings.font);
  root.style.setProperty("--read-lh", settings.lineHeight);
  document
    .querySelectorAll("[data-theme-btn]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.themeBtn === settings.theme),
    );
  $("font").value = settings.font;
  $("lineHeight").value = String(settings.lineHeight);
  if (rendition) applyEpubTheme();
  if (save) saveSettings();
}
