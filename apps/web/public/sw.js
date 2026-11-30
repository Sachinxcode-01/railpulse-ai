/* global self, caches, fetch, Response, URL */
const SHELL_CACHE = "railpulse-shell-v1";
const REF_CACHE = "railpulse-ref-v1";

const APP_SHELL_URLS = [
  "/",
  "/dashboard",
  "/planner",
  "/demo",
  "/auth",
  "/manifest.webmanifest",
  "/icons/railpulse-mark.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

// Non-sensitive static railway reference endpoints only
const STATIC_REFERENCE_PATHS = new Set(["/v1/lines", "/v1/stations"]);

// Never cache live crowd observations, auth, admin, or mutations
function isLiveOrSensitivePath(pathname) {
  return (
    pathname.startsWith("/v1/auth") ||
    pathname.startsWith("/v1/admin") ||
    pathname.startsWith("/v1/reports") ||
    pathname.startsWith("/v1/scanner") ||
    pathname.includes("/dashboard") ||
    pathname.includes("/coaches") ||
    pathname.includes("/heatmap") ||
    pathname.includes("/predictions") ||
    pathname.includes("/recommendations")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== REF_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (isLiveOrSensitivePath(url.pathname)) {
    // Strictly network-only: never serve cached crowd observations as live data
    return;
  }

  if (STATIC_REFERENCE_PATHS.has(url.pathname)) {
    event.respondWith(
      caches.open(REF_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => undefined);
        return cached ?? (await networkPromise) ?? Response.error();
      }),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && (request.mode === "navigate" || url.pathname.startsWith("/_next/static"))) {
            const clone = res.clone();
            void caches.open(SHELL_CACHE).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === "navigate") {
            return (await caches.match("/dashboard")) ?? (await caches.match("/")) ?? Response.error();
          }
          return Response.error();
        }),
    );
  }
});
