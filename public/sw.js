const CACHE_NAME = "local-market-v9";
const APP_CACHE_PREFIX = "local-market-";
const STATIC_ASSETS = [
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/catalog.json",
  "/catalog-thumbnails.svg",
  "/offline.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith(APP_CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch Supabase / Google

  // Navigation stays network-first so authentication and new deployments never use stale HTML.
  // Use only the small public shell as a fallback when the network is unavailable.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match("/offline.html")) || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }));
    return;
  }

  // Static files only: cache-first. Next.js hashes /_next/static names, so this is safe.
  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/services/") ||
    url.pathname === "/catalog.json" ||
    url.pathname === "/catalog-thumbnails.svg" ||
    STATIC_ASSETS.includes(url.pathname);
  if (!isStatic) return;

  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "A customer placed an order." };
  }
  const title = payload.title || "New Local Market order";
  const options = {
    body: payload.body || "A customer placed an order. Tap to review it.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: payload.tag || "local-market-order",
    renotify: false,
    data: { url: payload.url || "/shop/orders?tab=new" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requested = event.notification.data && event.notification.data.url;
  let target = new URL(requested || "/shop/orders?tab=new", self.location.origin);
  if (target.origin !== self.location.origin) target = new URL("/shop/orders?tab=new", self.location.origin);
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      if ("focus" in client) {
        return client.navigate(target.href).then(() => client.focus());
      }
    }
    return self.clients.openWindow(target.href);
  }));
});
