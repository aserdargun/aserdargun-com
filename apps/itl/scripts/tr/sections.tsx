const trigger = document.querySelector<HTMLButtonElement>(
  ".section-disclosure__trigger",
);
const panel = document.querySelector<HTMLElement>(".section-disclosure__panel");
if (trigger && panel) {
  const show = (open: boolean) => {
    trigger.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  };
  trigger.addEventListener("click", () => show(Boolean(panel.hidden)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      show(false);
      trigger.focus();
    }
  });
  const closeOutside = (event: Event) => {
    if (
      event.target instanceof Node &&
      !trigger.contains(event.target) &&
      !panel.contains(event.target)
    )
      show(false);
  };
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
}
