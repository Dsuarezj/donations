const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

export function emphasize(text: string): string {
  return escapeHtml(text).replace(/\*(.+?)\*/g, "<em>$1</em>");
}

export function withPlaceName(text: string, placeName: string): string {
  return text.replaceAll("{place}", placeName);
}
