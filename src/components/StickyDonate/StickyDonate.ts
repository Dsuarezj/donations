import { canShareNatively, shareNatively } from "@components/Share/share-link";

const TOP_SECTION_SELECTOR = "[data-hero], [data-module='place-header'], [data-module='page-header']";

export function mountStickyDonate() {
  const bar = document.querySelector<HTMLElement>("[data-sticky-donate]");
  if (!bar) return;

  const button = bar.querySelector<HTMLButtonElement>("[data-sticky-share-button]");
  const panel = bar.querySelector<HTMLElement>("[data-sticky-share-panel]");
  const text = bar.dataset.shareText ?? "";

  const setOpen = (open: boolean) => {
    if (!panel || !button) return;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };

  if (button && panel) {
    button.addEventListener("click", () => {
      if (canShareNatively()) {
        shareNatively(text, location.href);
        return;
      }
      setOpen(Boolean(panel.hidden));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        setOpen(false);
        button.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!panel.hidden && !bar.contains(event.target as Node)) {
        setOpen(false);
      }
    });
  }

  const topSection = document.querySelector(TOP_SECTION_SELECTOR);
  const targets = topSection ? [topSection] : [...document.querySelectorAll("[data-donate-primary]")];

  if (targets.length === 0 || !("IntersectionObserver" in window)) {
    bar.hidden = false;
    return;
  }

  const visible = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        visible.add(entry.target);
      } else {
        visible.delete(entry.target);
      }
    }
    const shouldHide = visible.size > 0;
    bar.hidden = shouldHide;
    if (shouldHide) setOpen(false);
  });

  for (const target of targets) {
    observer.observe(target);
  }
}
