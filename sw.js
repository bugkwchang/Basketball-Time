/* 籃球時光 Offline Service Worker (PWA V2.0.17 — Lean Precache + Runtime Cache + PNG Icons) */
const CACHE_NAME = "bt-cache-v2.0.17";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ui-refactor.css?v=20261209v20p13",
  "./ui-refactor.js?v=20261209v20p13",
  "./intro-papercraft.js?v=20261209v20p13",
  "./assets/video/intro_poster.jpg?v=20261209v20p13",
  "./manifest.json",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-512-maskable.png",
  "./i18n/zh-Hant.json",
  "./data/leagues.json",
  "./data/sample_mod.json",
  "./data/skills.json",
  "./data/cutins.json",
  "./data/actions.json",
  "./data/origins.json",
  "./data/events.json",
  "./assets/images/cover_title.webp",
  "./assets/images/cover_season_hub.webp?v=20261209v20p13",
  "./assets/images/court_25d_horizontal.webp?v=20261209v20p13",
  "./assets/images/chibi_home_5x2.webp?v=20261209v20p13",
  "./assets/images/chibi_away_5x2.webp?v=20261209v20p13",
  "./assets/v30/court_v30_bare_rims.webp?v=20261213v30p22",
  "./assets/v30/anime_ball.webp?v=20261213v30p22",
  "./assets/v30/home_shot_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_pass_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_layup_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_dunk_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_dribble_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_run_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_steal_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_rebound_8x1.webp?v=20261213v30p22",
  "./assets/v30/home_block_8x1.webp?v=20261213v30p22",
  "./assets/v30/away_contest_8x1.webp?v=20261213v30p22",
  "./assets/v30/away_run_slide_8x1.webp?v=20261213v30p22"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.headers.has("range")) return;
  const url = new URL(event.request.url);
  const isCodeOrData = event.request.mode === "navigate"
    || /\.(html|js|css|json)$/i.test(url.pathname)
    || url.pathname.endsWith("/");

  if (isCodeOrData) {
    event.respondWith(
      fetch(event.request, { cache: "no-cache" }).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      }).catch(() => caches.match(event.request, { ignoreSearch: true }).then((c) => c || caches.match("./index.html", { ignoreSearch: true })))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      });
    })
  );
});
