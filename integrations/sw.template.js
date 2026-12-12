const CACHE_NAME = "help-ecuador-__CACHE_VERSION__";
const APP_SHELL = __APP_SHELL__;
const NETWORK_TIMEOUT_MS = 3000;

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

async function networkFirst(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), NETWORK_TIMEOUT_MS);
  try {
    const freshResponse = await fetch(request, { cache: "no-store", signal: abortController.signal });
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
  } finally {
    clearTimeout(timeoutId);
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
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }
  const isFingerprinted = url.pathname.includes("/_astro/");
  event.respondWith(isFingerprinted ? cacheFirst(request, event) : networkFirst(request, event));
});
