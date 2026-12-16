/* 籃球時光 Offline Service Worker (PWA V3.0.5 — Modular 3-File Engine + 18x8-Frame 144-Frame Library) */
const CACHE_NAME = "bt-cache-v2.5.10";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ui-refactor.css?v=2.5.9",
  "./ui-refactor.js?v=2.5.9",
  "./intro-papercraft.js?v=2.5.9",
  "./js/match-v3-vfx.js?v=2.5.9",
  "./js/match-v3-qte.js?v=2.5.9",
  "./js/match-v3-director.js?v=2.5.9",
  "./js/bt-i18n.js?v=2.5.9",
  "./js/legends-leaderboard.js?v=2.5.9",
  "./js/legends-cup.js?v=2.5.9",
  "./assets/audio/sfx_dribble.mp3?v=3.1.3",
  "./assets/audio/sfx_pass.mp3?v=3.1.3",
  "./assets/audio/sfx_lock.mp3?v=3.1.3",
  "./assets/audio/sfx_perfect.mp3?v=3.1.3",
  "./assets/audio/sfx_swish.mp3?v=3.1.3",
  "./assets/audio/sfx_clank.mp3?v=3.1.3",
  "./assets/audio/sfx_dunk.mp3?v=3.1.3",
  "./assets/audio/sfx_squeak.mp3?v=3.1.3",
  "./assets/audio/sfx_block.mp3?v=3.1.3",
  "./assets/video/intro_poster.jpg?v=3.0.4",
  "./manifest.json",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-512-maskable.png",
  "./i18n/zh-Hant.json",
  "./data/leagues.json",
  "./data/legends_league.json",
  "./data/sample_mod.json",
  "./data/skills.json",
  "./data/cutins.json",
  "./data/actions.json",
  "./data/origins.json",
  "./data/events.json",
  "./assets/images/cover_title.webp",
  "./assets/images/cover_season_hub.webp?v=3.0.4",
  "./assets/v30/court_v30_bare_rims.webp?v=3.1.3",
  "./assets/v30/anime_ball.webp?v=3.1.3",
  "./assets/v30/player_heads_10x1.webp?v=3.1.3",
  "./assets/v30/home_shot_8x1.webp?v=3.1.3",
  "./assets/v30/home_pass_8x1.webp?v=3.1.3",
  "./assets/v30/home_layup_8x1.webp?v=3.1.3",
  "./assets/v30/home_dunk_8x1.webp?v=3.1.3",
  "./assets/v30/home_dribble_8x1.webp?v=3.1.3",
  "./assets/v30/home_run_8x1.webp?v=3.1.3",
  "./assets/v30/home_steal_8x1.webp?v=3.1.3",
  "./assets/v30/home_rebound_8x1.webp?v=3.1.3",
  "./assets/v30/home_block_8x1.webp?v=3.1.3",
  "./assets/v30/home_defense_slide_8x1.webp?v=3.1.3",
  "./assets/v30/home_celebrate_8x1.webp?v=3.1.3",
  "./assets/v30/away_contest_8x1.webp?v=3.1.3",
  "./assets/v30/away_run_slide_8x1.webp?v=3.1.3",
  "./assets/v30/away_shot_8x1.webp?v=3.1.3",
  "./assets/v30/away_dribble_8x1.webp?v=3.1.3",
  "./assets/v30/away_pass_8x1.webp?v=3.1.3",
  "./assets/v30/away_layup_8x1.webp?v=3.1.3",
  "./assets/v30/away_rebound_8x1.webp?v=3.1.3",
  "./assets/v30/home_pg_8x1.webp?v=3.1.3",
  "./assets/v30/home_sg_8x1.webp?v=3.1.3",
  "./assets/v30/home_pf_8x1.webp?v=3.1.3",
  "./assets/v30/home_c_8x1.webp?v=3.1.3",
  "./assets/v30/away_pg_8x1.webp?v=3.1.3",
  "./assets/v30/away_sg_8x1.webp?v=3.1.3",
  "./assets/v30/away_pf_8x1.webp?v=3.1.3",
  "./assets/v30/away_c_8x1.webp?v=3.1.3"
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
