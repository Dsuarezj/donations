import { requiresConsent } from "@services/consent";

const CONSENT_KEY = "aql-social-consent";
export const CONSENT_EVENT = "aql:consent";

export type ConsentState = "granted" | "denied" | null;

export function isEuropeanVisitor(): boolean {
  try {
    return requiresConsent(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return true;
  }
}

export function currentConsent(): ConsentState {
  if (!isEuropeanVisitor()) {
    return "granted";
  }
  try {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    return null;
  }
}

export function saveConsent(state: "granted" | "denied") {
  try {
    window.localStorage.setItem(CONSENT_KEY, state);
  } catch {}
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: state }));
}

export function clearConsent() {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}

export function mountConsentBanner() {
  const banner = document.querySelector<HTMLElement>("[data-consent-banner]");
  if (!banner) {
    return;
  }
  const sync = () => {
    banner.hidden = currentConsent() !== null;
  };
  banner.querySelector("[data-consent-accept]")?.addEventListener("click", () => saveConsent("granted"));
  banner.querySelector("[data-consent-deny]")?.addEventListener("click", () => saveConsent("denied"));
  window.addEventListener(CONSENT_EVENT, sync);
  sync();
}

export function mountConsentReset() {
  const button = document.querySelector<HTMLButtonElement>("[data-consent-reset]");
  if (!button || !isEuropeanVisitor()) {
    return;
  }
  button.closest("p")?.removeAttribute("hidden");
  button.addEventListener("click", () => clearConsent());
}
