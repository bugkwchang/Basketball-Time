/* Basketball Time Offline Service Worker (PWA Stage 14 — 3D Papercraft Intro) */
const CACHE_NAME = "bt-cache-v20.10";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ui-refactor.css?v=20261206v20p6",
  "./ui-refactor.js?v=20261207v20p9",
  "./intro-papercraft.js?v=20261202v19intro",
  "./assets/video/intro_poster.jpg",
  "./manifest.json",
  "./assets/icon.svg",
  "./i18n/zh-Hant.json",
  "./data/leagues.json",
  "./data/sample_mod.json",
  "./data/skills.json",
  "./data/cutins.json",
  "./data/actions.json",
  "./data/origins.json",
  "./data/events.json",
  "./assets/audio/intro_theme.mp3",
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
  "./assets/images/cover_title.webp",
  "./assets/images/court_25d_horizontal.webp?v=20261205v20p20",
  "./assets/images/chibi_home_5x2.webp?v=20261205v20p20",
  "./assets/images/chibi_away_5x2.webp?v=20261205v20p20",
  "./assets/images/pos_bg_pg.webp?v=20261205v20p20",
  "./assets/images/pos_bg_sg.webp?v=20261205v20p20",
  "./assets/images/pos_bg_sf.webp?v=20261205v20p20",
  "./assets/images/pos_bg_pf.webp?v=20261205v20p20",
  "./assets/images/pos_bg_c.webp?v=20261205v20p20",
  "./assets/images/train_bg_shoot.webp?v=20261205v20p20",
  "./assets/images/train_bg_finish.webp?v=20261205v20p20",
  "./assets/images/train_bg_def.webp?v=20261205v20p20",
  "./assets/images/train_bg_iq.webp?v=20261205v20p20",
  "./assets/images/train_bg_recover.webp?v=20261205v20p20",
  "./assets/images/train_bg_playmake.webp?v=20261205v20p20",
  "./assets/images/train_bg_phys.webp?v=20261205v20p20",
  "./assets/images/cover_season_hub.webp",
  "./assets/images/splash_swish.webp",
  "./assets/images/splash_steal.webp",
  "./assets/images/splash_assist.webp",
  "./assets/images/splash_rebound.webp",
  "./assets/images/splash_charge.webp",
  "./assets/images/splash_clank.webp",
  "./assets/images/cutin_ankle_crossover_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_ankle_crossover_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_chasedown_reject_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_chasedown_reject_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_corner_sniper_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_corner_sniper_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_court_general_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_court_general_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_dream_shake_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_dream_shake_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_fadeaway_phantom_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_fadeaway_phantom_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_floater_touch_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_floater_touch_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_foul_craft_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_foul_craft_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_glove_steal_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_glove_steal_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_grit_willpower_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_grit_willpower_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_home_roar_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_home_roar_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_ice_clutch_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_ice_clutch_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_logo_deadeye_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_logo_deadeye_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_magic_pass_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_magic_pass_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_brick_cold_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_brick_cold_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_def_blown_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_def_blown_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_fatigue_pain_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_fatigue_pain_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_foul_tilt_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_foul_tilt_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_turnover_tunnel_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_neg_turnover_tunnel_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_perimeter_closeout_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_perimeter_closeout_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_physical_aura_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_physical_aura_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_putback_beast_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_putback_beast_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_rebound_boxout_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_rebound_boxout_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_stamina_motor_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_stamina_motor_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_tomahawk_poster_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_tomahawk_poster_p2.webp?v=20261206v20p5",
  "./assets/images/cutin_zone_awakening_p1.webp?v=20261206v20p5",
  "./assets/images/cutin_zone_awakening_p2.webp?v=20261206v20p5"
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
      }).catch(() => caches.match(event.request).then((c) => c || caches.match("./index.html")))
    );
    return;
  }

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
