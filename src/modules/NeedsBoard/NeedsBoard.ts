// Shows the first `placesLimit` places and a "Load more" button that shows
// as many again on each click. Without JavaScript every place stays visible.
export function mountNeedsBoard() {
  for (const list of document.querySelectorAll<HTMLElement>("[data-needs-places]")) {
    mountPlaceList(list);
  }
}

function mountPlaceList(list: HTMLElement) {
  const batch = Number(list.dataset.batch);
  const items = [...list.querySelectorAll<HTMLElement>("[data-needs-place]")];
  const button = list.parentElement?.querySelector<HTMLButtonElement>("[data-needs-more]");
  if (!button || !batch || items.length <= batch) return;

  let shown = batch;
  const update = () => {
    for (const [i, item] of items.entries()) {
      item.hidden = i >= shown;
    }
    button.hidden = shown >= items.length;
  };
  button.addEventListener("click", () => {
    const firstNewItem = items[shown];
    shown += batch;
    update();
    firstNewItem?.querySelector("a")?.focus();
  });
  update();
}
