const VIEWS = ["library", "reader", "profile"];

function go(name, updateHash = true) {
  if (!VIEWS.includes(name) || (name === "reader" && !current))
    name = "library";
  document.body.dataset.view = name;
  VIEWS.forEach((v) => ($(`page-${v}`).hidden = v !== name));
  document
    .querySelectorAll("[data-nav]")
    .forEach((a) =>
      a.setAttribute("aria-current", a.dataset.nav === name ? "page" : "false"),
    );
  $("navReader").setAttribute("aria-disabled", String(!current));
  if (name === "library") renderLibrary();
  if (name === "profile") renderProfile();
  if (name !== "reader" && !current) document.title = "Reader";
  if (updateHash && location.hash !== `#/${name}`)
    history.replaceState(null, "", `#/${name}`);
}

addEventListener("hashchange", () => go(location.hash.slice(2), false));
