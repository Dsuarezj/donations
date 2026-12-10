export function canShareNatively(): boolean {
  return typeof navigator.share === "function";
}

export function shareNatively(text: string, url: string): void {
  navigator.share({ title: document.title, text, url }).catch(() => {});
}

export async function copyLink(url: string, label: Element | null, copiedText: string): Promise<void> {
  await navigator.clipboard.writeText(url);
  if (label) {
    label.textContent = copiedText;
  }
}
