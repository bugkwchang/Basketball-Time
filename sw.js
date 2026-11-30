/* Basketball Time Offline Service Worker (PWA Stage 4) */
const CACHE_NAME = "bt-offline-v12-20261130";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ui-refactor.css?v=20261129s6b",
  "./ui-refactor.js?v=20261129s6b",
  "./manifest.json",
  "./assets/icon.svg",
  "./i18n/zh-Hant.json",
  "./data/leagues.json",
  "./data/skills.json",
  "./data/cutins.json",
  "./data/actions.json",
  "./data/origins.json",
  "./data/events.json",
  "./assets/images/chasedown_reject.webp",
  "./assets/images/corner_sniper.webp",
  "./assets/images/def_perimeter_contest.webp",
  "./assets/images/default.webp",
  "./assets/images/fadeaway_phantom.webp",
  "./assets/images/result_assist.webp",
  "./assets/images/result_charge.webp",
  "./assets/images/result_clank.webp",
  "./assets/images/result_rebound.webp",
  "./assets/images/result_steal.webp",
  "./assets/images/result_swish.webp",
  "./assets/images/tomahawk_poster.webp",
  "./assets/images/zone_awakening.webp",
  "./assets/audio/bgm_court.mp3",
  "./assets/audio/bgm_clutch.mp3",
  "./assets/audio/crowd_ambience.mp3",
  "./assets/audio/sfx_swish.mp3",
  "./assets/audio/sfx_dunk.mp3",
  "./assets/audio/sfx_clank.mp3",
  "./assets/audio/sfx_squeak.mp3",
  "./assets/audio/sfx_whistle.mp3",
  "./assets/audio/sfx_buzzer.mp3",
  "./assets/audio/sfx_cheer.mp3",
  "./assets/audio/sfx_block.mp3",
  "./assets/images/cutin_tomahawk_poster_p1.webp",
  "./assets/images/cutin_tomahawk_poster_p2.webp",
  "./assets/images/cutin_corner_sniper_p1.webp",
  "./assets/images/cutin_corner_sniper_p2.webp",
  "./assets/images/cutin_logo_deadeye_p1.webp",
  "./assets/images/cutin_logo_deadeye_p2.webp",
  "./assets/images/cutin_fadeaway_phantom_p1.webp",
  "./assets/images/cutin_fadeaway_phantom_p2.webp",
  "./assets/images/cutin_dream_shake_p1.webp",
  "./assets/images/cutin_dream_shake_p2.webp",
  "./assets/images/cutin_magic_pass_p1.webp",
  "./assets/images/cutin_magic_pass_p2.webp",
  "./assets/images/cutin_chasedown_reject_p1.webp",
  "./assets/images/cutin_chasedown_reject_p2.webp",
  "./assets/images/cutin_perimeter_closeout_p1.webp",
  "./assets/images/cutin_perimeter_closeout_p2.webp",
  "./assets/images/cutin_glove_steal_p1.webp",
  "./assets/images/cutin_glove_steal_p2.webp",
  "./assets/images/cutin_putback_beast_p1.webp",
  "./assets/images/cutin_putback_beast_p2.webp",
  "./assets/images/cutin_zone_awakening_p1.webp",
  "./assets/images/cutin_zone_awakening_p2.webp"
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
  const url = new URL(event.request.url);
  const isCodeOrData = event.request.mode === "navigate"
    || /\.(html|js|css|json)$/i.test(url.pathname)
    || url.pathname.endsWith("/");

  if (isCodeOrData) {
    // Network-First for HTML/JS/CSS/JSON: uploaded updates take effect immediately when online, offline cache when in Airplane Mode
    event.respondWith(
      fetch(event.request, { cache: "no-cache" }).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      }).catch(() => caches.match(event.request).then((c) => c || caches.match("./index.html")))
    );
    return;
  }

  // Cache-First for static binary images & audio
  event.respondWith(
    caches.match(event.request).then((cached) => {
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
