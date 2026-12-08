const CACHE_NAME = "ayuda-que-llega-__CACHE_VERSION__";
const APP_SHELL = __APP_SHELL__;
const NETWORK_PROBE_TIMEOUT_MS = 350;
const NETWORK_PROBE_TTL_MS = 5000;
let networkStatus;
let networkStatusCheckedAt = 0;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((path) => new Request(path, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

async function matchCached(cache, request) {
  const cachedResponse = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
  if (cachedResponse || request.mode !== "navigate") {
    return cachedResponse;
  }
  return cache.match("./");
}

async function isNetworkAvailable() {
  if (!self.navigator.onLine) {
    networkStatus = false;
    return false;
  }
  if (Date.now() - networkStatusCheckedAt < NETWORK_PROBE_TTL_MS) {
    return networkStatus;
  }

  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), NETWORK_PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(`./manifest.webmanifest?ping=${Date.now()}`, {
      cache: "no-store",
      signal: abortController.signal
    });
    networkStatus = response.ok;
  } catch (networkError) {
    networkStatus = false;
  } finally {
    clearTimeout(timeoutId);
    networkStatusCheckedAt = Date.now();
  }
  return networkStatus;
}

async function networkFirst(request, event) {
  const cache = await caches.open(CACHE_NAME);
  if (!(await isNetworkAvailable())) {
    const cachedResponse = await matchCached(cache, request);
    if (cachedResponse) {
      return cachedResponse;
    }
  }

  try {
    const freshResponse = await fetch(request, { cache: "no-store" });
    if (freshResponse.ok) {
      event.waitUntil(cache.put(request, freshResponse.clone()));
    }
    return freshResponse;
  } catch (networkError) {
    const cachedResponse = await matchCached(cache, request);
    if (!cachedResponse) {
      throw networkError;
    }
    return cachedResponse;
  }
}

async function cacheFirst(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  const freshResponse = await fetch(request);
  if (freshResponse.ok) {
    event.waitUntil(cache.put(request, freshResponse.clone()));
  }
  return freshResponse;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.searchParams.has("ping")) {
    return;
  }
  const isFingerprinted = url.pathname.includes("/_astro/");
  event.respondWith(isFingerprinted ? cacheFirst(request, event) : networkFirst(request, event));
});
