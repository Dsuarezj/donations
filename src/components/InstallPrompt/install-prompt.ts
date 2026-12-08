const INSTALL_RECORD_KEY = "aql-install-prompt";
const DAY_MS = 86400000;
const OFFER_DAYS = 7;

const InstallRoute = Object.freeze({
  NATIVE: "native",
  IOS_HINT: "ios-hint"
});

type InstallRouteName = (typeof InstallRoute)[keyof typeof InstallRoute];

interface InstallRecord {
  firstVisitAt: number;
  installed?: boolean;
  dismissedOn?: string;
}

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

function saveInstallRecord(record: InstallRecord) {
  localStorage.setItem(INSTALL_RECORD_KEY, JSON.stringify(record));
}

function readInstallRecord(): InstallRecord {
  const storedRecord = localStorage.getItem(INSTALL_RECORD_KEY);
  if (storedRecord) {
    return JSON.parse(storedRecord);
  }
  const firstRecord = { firstVisitAt: Date.now() };
  saveInstallRecord(firstRecord);
  return firstRecord;
}

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isRunningInstalled(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isOfferDue(): boolean {
  const record = readInstallRecord();
  if (record.installed || isRunningInstalled()) {
    return false;
  }
  const daysSinceFirstVisit = Math.floor((Date.now() - record.firstVisitAt) / DAY_MS);
  if (daysSinceFirstVisit >= OFFER_DAYS) {
    return false;
  }
  return record.dismissedOn !== todayKey();
}

function isAppleMobile(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

export function prepareInstallPrompt(): () => Promise<void> {
  const promptElement = document.getElementById("installPrompt") as HTMLElement;
  const inviteText = document.getElementById("installInvite") as HTMLElement;
  const iosHintText = document.getElementById("installIosHint") as HTMLElement;
  const installButton = document.getElementById("installAction") as HTMLButtonElement;
  const closeButton = document.getElementById("installClose") as HTMLButtonElement;

  function hidePrompt() {
    promptElement.hidden = true;
  }

  function markInstalled() {
    saveInstallRecord({ ...readInstallRecord(), installed: true });
  }

  function showPrompt(route: InstallRouteName, installEvent?: InstallEvent) {
    inviteText.hidden = route !== InstallRoute.NATIVE;
    installButton.hidden = route !== InstallRoute.NATIVE;
    iosHintText.hidden = route !== InstallRoute.IOS_HINT;
    installButton.onclick = () => {
      installEvent?.prompt();
      hidePrompt();
    };
    promptElement.hidden = false;
  }

  if (isRunningInstalled()) {
    markInstalled();
  }
  window.addEventListener("appinstalled", () => {
    markInstalled();
    hidePrompt();
  });
  closeButton.addEventListener("click", () => {
    saveInstallRecord({ ...readInstallRecord(), dismissedOn: todayKey() });
    hidePrompt();
  });

  const nativeInstallReady = new Promise<InstallEvent>((resolve) => {
    window.addEventListener(
      "beforeinstallprompt",
      (installEvent) => {
        installEvent.preventDefault();
        resolve(installEvent as InstallEvent);
      },
      { once: true }
    );
  });

  return async function offerInstall() {
    if (!isOfferDue()) {
      return;
    }
    if (isAppleMobile()) {
      showPrompt(InstallRoute.IOS_HINT);
      return;
    }
    const installEvent = await nativeInstallReady;
    if (isOfferDue()) {
      showPrompt(InstallRoute.NATIVE, installEvent);
    }
  };
}
