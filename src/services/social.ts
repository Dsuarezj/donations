import type { CommonsImage } from "../gateways/wikimedia-commons.ts";

export const HIGHLIGHT_SEVERITIES = ["critical", "high"] as const;
const RECENT_PHOTO_DAYS = 21;
const DAY_MS = 86400000;
const FLOOD_WORDS = /flood|inundaci|aluvi|desbord|anegad/i;

function shiftDate(isoDate: string, days: number): string {
  return new Date(Date.parse(isoDate) + days * DAY_MS).toISOString().slice(0, 10);
}

export function selectEventImages(images: CommonsImage[], eventDate: string): CommonsImage[] {
  const earliest = shiftDate(eventDate, -RECENT_PHOTO_DAYS);
  return images.filter((image) => Boolean(image.takenOn && image.takenOn >= earliest) && FLOOD_WORDS.test(`${image.title} ${image.description}`));
}
