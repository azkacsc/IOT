/*
 * Leanbot BLE Controller — offline service worker
 * ------------------------------------------------
 * The build injects a content-derived version into __BUILD_VERSION__.
 * Installing this file also installs /sw-manifest.json, which lists every
 * generated route and hashed static asset. Both / and /controller are
 * navigations served cache-first, so the controller keeps working with the
 * web server stopped or the device completely offline.
 */

const BUILD_VERSION = "__BUILD_VERSION__";
const CACHE_PREFIX = "leanbot-static-";
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_VERSION}`;
const MANIFEST_URL = "/sw-manifest.json";

const CORE_URLS = [
  "/",
  "/index.html",
  "/controller",
  "/controller.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

const OFFLINE_FALLBACK = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Leanbot — Offline</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;background:#f4f3ee;color:#111;font-family:"Space Grotesk",system-ui,-apple-system,monospace}
  body{display:grid;place-items:center;padding:24px;text-align:center}
  .card{max-width:520px;background:#fff;border:3px solid #111;box-shadow:4px 4px 0 #111;padding:28px}
  .tag{display:inline-block;border:3px solid #111;background:#ffdf00;padding:6px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.16em;margin-bottom:18px}
  h1{font-size:26px;line-height:1;text-transform:uppercase;margin:0 0 12px;letter-spacing:-.03em}
  p{font-size:13px;line-height:1.6;margin:0 0 20px;opacity:.65}
  a{display:inline-block;background:#ffdf00;color:#111;border:3px solid #111;box-shadow:4px 4px 0 #111;padding:14px 20px;font-weight:800;text-transform:uppercase;font-size:12px;text-decoration:none}
</style>
</head>
<body>
  <div class="card">
    <div class="tag">Leanbot / Offline</div>
    <h1>Controller belum tersimpan.</h1>
    <p>Buka halaman controller satu kali saat online agar service worker dapat mem-precache semua aset. Setelah itu, halaman ini bekerja penuh tanpa server.</p>
    <a href="/controller">Coba buka /controller</a>
  </div>
</body>
</html>`;

async function readPrecacheList() {
  try {
    const response = await fetch(`${MANIFEST_URL}?v=${BUILD_VERSION}`, {
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.files) ? data.files : [];
  } catch {
    return [];
  }
}

async function precacheAll(urls) {
  const cache = await caches.open(CACHE_NAME);
  const unique = Array.from(new Set(urls));
  await Promise.all(
    unique.map(async (url) => {
      try {
        const response = await fetch(new Request(url, { cache: "reload" }), {
          credentials: "same-origin",
        });
        if (response && response.ok) {
          await cache.put(new Request(url), response);
        }
      } catch {
        // A single missing asset must not abort the whole installation.
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const manifestFiles = await readPrecacheList();
      await precacheAll([...CORE_URLS, ...manifestFiles]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function findNavigation(cache, url) {
  const pathname = url.pathname.replace(/\/{2,}/g, "/");
  const candidates = [pathname];

  if (pathname === "/" || pathname === "/index.html") {
    candidates.push("/", "/index.html");
  } else if (pathname.startsWith("/controller")) {
    candidates.push("/controller", "/controller.html");
  } else {
    candidates.push(pathname.replace(/\/$/, ""), `${pathname.replace(/\/$/, "")}.html`);
  }

  candidates.push("/", "/index.html", "/controller", "/controller.html");

  for (const candidate of Array.from(new Set(candidates))) {
    if (!candidate) continue;
    const hit = await cache.match(candidate, { ignoreSearch: true });
    if (hit) return hit;
  }
  return null;
}

async function refreshNavigation(cache, request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const pathname = new URL(request.url).pathname;
      await cache.put(new Request(pathname), response.clone());
    }
  } catch {
    // Offline: the cached navigation already served the request.
  }
}

async function handleNavigation(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await findNavigation(cache, new URL(event.request.url));

  if (cached) {
    event.waitUntil(refreshNavigation(cache, event.request));
    return cached;
  }

  try {
    const response = await fetch(event.request);
    if (response && response.ok) {
      const pathname = new URL(event.request.url).pathname;
      event.waitUntil(cache.put(new Request(pathname), response.clone()));
    }
    return response;
  } catch {
    const fallback = await cache.match("/controller.html", { ignoreSearch: true });
    if (fallback) return fallback;
    return new Response(OFFLINE_FALLBACK, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function handleAsset(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const response = await fetch(event.request);
    if (
      response &&
      response.ok &&
      (response.type === "basic" || response.type === "default")
    ) {
      event.waitUntil(cache.put(event.request, response.clone()));
    }
    return response;
  } catch {
    return new Response("Offline", {
      status: 504,
      statusText: "Offline",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || url.pathname === MANIFEST_URL) return;
  if (request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event));
    return;
  }

  event.respondWith(handleAsset(event));
});
