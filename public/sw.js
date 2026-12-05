/*
 * Leanbot BLE Controller — controller-only offline service worker
 * ---------------------------------------------------------------
 * The landing page (/) is intentionally online-only: it is never cached and
 * every request for it goes straight to the network.
 *
 * The controller (/controller) is the offline surface. On install this worker
 * caches the controller document plus its own static dependencies, and at
 * runtime it serves controller navigations cache-first with a background
 * network revalidation, so Back / Forward keep working when the signal drops.
 */

const CACHE_NAME = "leanbot-controller-v5";
const CACHE_PREFIX = "leanbot-";
const MANIFEST_URL = "/manifest.json";
const CONTROLLER_PATH = "/controller";
const CONTROLLER_ALIASES = [
  "/controller",
  "/controller/",
  "/controller.html",
  "/controller/index.html",
];

const OFFLINE_FALLBACK = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Leanbot — Offline</title>
<style>
  *{box-sizing:border-box}
  :root{--paper:#f4f3ee;--surface:#fff;--ink:#111}
  @media (prefers-color-scheme: dark){:root{--paper:#0f0f0f;--surface:#1a1a1a;--ink:#f5f5f5}}
  html,body{margin:0;height:100%;background:var(--paper);color:var(--ink);font-family:"Space Grotesk",system-ui,-apple-system,monospace}
  body{display:grid;place-items:center;padding:24px;text-align:center}
  .card{max-width:520px;background:var(--surface);border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);padding:28px}
  .tag{display:inline-block;border:3px solid var(--ink);background:#ffdf00;color:#111;padding:6px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.16em;margin-bottom:18px}
  h1{font-size:26px;line-height:1;text-transform:uppercase;margin:0 0 12px;letter-spacing:-.03em}
  p{font-size:13px;line-height:1.6;margin:0 0 20px;opacity:.65}
  a{display:inline-block;background:#ffdf00;color:#111;border:3px solid #111;box-shadow:4px 4px 0 #111;padding:14px 20px;font-weight:800;text-transform:uppercase;font-size:12px;text-decoration:none}
</style>
</head>
<body>
  <div class="card">
    <div class="tag">Leanbot / Offline</div>
    <h1>Controller isn't cached yet.</h1>
    <p>Open the controller page once while online so the service worker can store all of its assets. After that, this page works fully without a server.</p>
    <a href="/controller">Try opening /controller</a>
  </div>
</body>
</html>`;

function isControllerPath(pathname) {
  const path = pathname.replace(/\/{2,}/g, "/");
  return (
    path === "/controller" ||
    path === "/controller/" ||
    path === "/controller.html" ||
    path === "/controller/index.html"
  );
}

function isStaticAsset(pathname) {
  if (pathname.startsWith("/_next/static/")) return true;
  if (pathname.startsWith("/icons/")) return true;
  return /\.(?:css|js|mjs|json|webmanifest|woff2?|ttf|otf|eot|png|jpe?g|gif|svg|webp|avif|ico)$/i.test(
    pathname,
  );
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

async function cacheRequest(cache, url) {
  const response = await fetch(
    new Request(url, { cache: "reload", credentials: "same-origin" }),
  );
  if (!response || !response.ok) return null;
  if (response.type !== "basic" && response.type !== "default") return null;
  await cache.put(new Request(url), response.clone());
  return response;
}

/* Pull same-origin script / link targets out of the exported controller HTML. */
function collectHtmlAssets(html, base) {
  const assets = new Set();
  const pattern = /(?:src|href)=["']([^"']+)["']/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    try {
      const url = new URL(match[1], base);
      if (!isSameOrigin(url)) continue;
      if (
        url.pathname.startsWith("/_next/static/") ||
        url.pathname.startsWith("/icons/")
      ) {
        assets.add(url.pathname);
      }
    } catch {
      // Ignore malformed attributes in the exported markup.
    }
  }
  return assets;
}

/* Self-hosted fonts are only referenced from CSS, so parse one level deeper. */
function collectCssAssets(css, base) {
  const assets = new Set();
  const pattern = /url\((["']?)([^)"']+)\1\)/g;
  let match;
  while ((match = pattern.exec(css)) !== null) {
    try {
      const url = new URL(match[2], base);
      if (!isSameOrigin(url)) continue;
      if (url.protocol === "data:") continue;
      assets.add(url.pathname);
    } catch {
      // Skip data URIs and malformed URLs.
    }
  }
  return assets;
}

async function precacheController(cache) {
  let html = null;

  for (const alias of CONTROLLER_ALIASES) {
    try {
      const response = await fetch(
        new Request(alias, { cache: "reload", credentials: "same-origin" }),
      );
      if (!response || !response.ok) continue;
      html = await response.text();
      const contentType =
        response.headers.get("content-type") ?? "text/html; charset=utf-8";
      const headers = { "Content-Type": contentType };
      await cache.put(new Request(alias), new Response(html, { headers }));
      if (alias !== CONTROLLER_PATH) {
        await cache.put(
          new Request(CONTROLLER_PATH),
          new Response(html, { headers }),
        );
      }
      break;
    } catch {
      // Try the next alias (clean URL, trailing slash, .html, ...).
    }
  }

  if (!html) return;

  const queue = Array.from(
    collectHtmlAssets(html, new URL(CONTROLLER_PATH, self.location.origin)),
  );
  const seen = new Set();

  while (queue.length > 0) {
    const path = queue.shift();
    if (!path || seen.has(path)) continue;
    seen.add(path);

    try {
      const response = await cacheRequest(cache, path);
      if (response && path.endsWith(".css")) {
        const css = await response.clone().text();
        for (const dependency of collectCssAssets(
          css,
          new URL(path, self.location.origin),
        )) {
          if (!seen.has(dependency)) queue.push(dependency);
        }
      }
    } catch {
      // One missing asset must not abort the installation.
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        await cacheRequest(cache, MANIFEST_URL);
      } catch {
        // Manifest is nice to have; the controller document still installs.
      }
      try {
        await precacheController(cache);
      } catch {
        // Keep the worker installable even if the shell cannot be fetched.
      }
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

async function matchController(cache) {
  for (const alias of CONTROLLER_ALIASES) {
    const hit = await cache.match(alias, { ignoreSearch: true });
    if (hit) return hit;
  }
  return null;
}

async function revalidateController(cache, request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (
      response &&
      response.ok &&
      (response.type === "basic" || response.type === "default")
    ) {
      await cache.put(new Request(CONTROLLER_PATH), response.clone());
    }
  } catch {
    // Offline: the cached controller already answered the navigation.
  }
}

async function handleControllerNavigation(event) {
  const request = event.request;
  const url = new URL(request.url);
  const isRsc = url.searchParams.has("_rsc");
  const cache = await caches.open(CACHE_NAME);

  const cached = await matchController(cache);
  if (cached) {
    if (!isRsc) event.waitUntil(revalidateController(cache, request));
    return cached;
  }

  try {
    const response = await fetch(request);
    if (
      response &&
      response.ok &&
      (response.type === "basic" || response.type === "default")
    ) {
      if (!isRsc) {
        event.waitUntil(
          cache.put(new Request(CONTROLLER_PATH), response.clone()),
        );
      }
    }
    return response;
  } catch {
    const fallback = await matchController(cache);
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
  if (!isSameOrigin(url)) return;

  const pathname = url.pathname.replace(/\/{2,}/g, "/");
  if (pathname === "/sw.js" || pathname === "/sw-manifest.json") return;
  if (request.headers.has("range")) return;

  if (request.mode === "navigate") {
    if (isControllerPath(pathname)) {
      // Controller navigations: cache-first with network revalidate.
      event.respondWith(handleControllerNavigation(event));
      return;
    }
    // Landing and any other document: network-only, never written to cache.
    event.respondWith(fetch(request));
    return;
  }

  // React Server Component navigation payloads (_rsc) are left untouched: they
  // must never be answered with the cached controller HTML document. Online
  // they go straight to the network; offline the router falls back to a hard
  // navigation, which the handler above serves from cache.
  if (url.searchParams.has("_rsc")) return;

  if (isStaticAsset(pathname)) {
    event.respondWith(handleAsset(event));
  }
});
