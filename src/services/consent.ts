const EUROPEAN_ATLANTIC_ZONES = new Set(["Atlantic/Canary", "Atlantic/Azores", "Atlantic/Madeira", "Atlantic/Faroe"]);

export function requiresConsent(timeZone: string | undefined): boolean {
  if (!timeZone) {
    return true;
  }
  return timeZone.startsWith("Europe/") || EUROPEAN_ATLANTIC_ZONES.has(timeZone);
}
