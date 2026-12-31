// All application anchors and both views work without this enhancement.
(() => {
  const map = document.getElementById("mind-map");
  if (!map) return;

  const links = new Map([...map.querySelectorAll("[data-learning-app]")].map(link => [link.dataset.learningApp, link]));
  const tips = new Map([...map.querySelectorAll("[data-tip]")].map(path => [path.dataset.tip, path]));
  let selected = null;

  function highlight(codes) {
    const current = new Set(codes);
    for (const [code, link] of links) {
      link.classList.toggle("is-connected", current.has(code));
      tips.get(code)?.classList.toggle("is-connected", current.has(code));
    }
  }

  function showRoute(topic) {
    if (selected) {
      selected.setAttribute("aria-expanded", "false");
      const panel = document.getElementById(selected.getAttribute("aria-controls"));
      panel.hidden = true;
      panel.querySelector("ol").replaceChildren();
    }
    selected = topic;
    if (!topic) {
      highlight([]);
      return;
    }

    // Some pointer clicks leave focus on the document in WebKit. Keep
    // Escape and Tab local to the newly opened path on every platform.
    topic.focus({ preventScroll: true });
    const panel = document.getElementById(topic.getAttribute("aria-controls"));
    const codes = panel.dataset.trail.split(" ");
    const list = panel.querySelector("ol");
    // Use the exact same localized URLs, names, owners and new-tab hints.
    list.replaceChildren(...codes.map(code => {
      const item = document.createElement("li");
      const original = links.get(code);
      const link = document.createElement("a");
      link.href = original.href;
      link.target = original.target;
      link.rel = original.rel;
      link.title = original.title;
      link.append(...[...original.querySelector(".mind-caption").children].map(child => child.cloneNode(true)));
      for (const text of original.querySelectorAll(".sr-only")) link.append(text.cloneNode(true));
      item.append(link);
      return item;
    }));
    topic.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    highlight(codes);
    panel.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  for (const button of map.querySelectorAll(".mind-topic")) {
    button.disabled = false;
    button.addEventListener("click", () => showRoute(selected === button ? null : button));
  }
  function closeRoute() {
    const previous = selected;
    showRoute(null);
    previous.focus({ preventScroll: true });
    previous.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  for (const button of map.querySelectorAll(".mind-trail button")) button.addEventListener("click", closeRoute);
  map.addEventListener("keydown", event => {
    if (event.key === "Escape" && selected) closeRoute();
  });

  // With no pinned question, preview the catalog's direct neighbours.
  for (const [code, link] of links) {
    function preview() {
      if (!selected) highlight([code, ...link.dataset.related.split(" ")]);
    }
    function reset() { if (!selected) highlight([]); }
    link.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") preview(); });
    link.addEventListener("pointerleave", reset);
    link.addEventListener("focus", () => { if (link.matches(":focus-visible")) preview(); });
    link.addEventListener("blur", reset);
  }
})();
