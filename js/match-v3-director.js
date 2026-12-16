/* Basketball Time v3.1.0 — Calibrated Court Geometry, 3-Stage Assist Choreography, QTE-Synced Sprites & Live Plays */
(function (global) {
  "use strict";

  const VER = "?v=3.1.3";
  const ASSET_URLS = {
    court:       "assets/v30/court_v30_bare_rims.webp",
    ball:        "assets/v30/anime_ball.webp",
    heads:       "assets/v30/player_heads_10x1.webp",
    // Home (11 sheets x 8 frames = 88 frames)
    h_shot:      "assets/v30/home_shot_8x1.webp",
    h_pass:      "assets/v30/home_pass_8x1.webp",
    h_layup:     "assets/v30/home_layup_8x1.webp",
    h_dunk:      "assets/v30/home_dunk_8x1.webp",
    h_dribble:   "assets/v30/home_dribble_8x1.webp",
    h_run:       "assets/v30/home_run_8x1.webp",
    h_steal:     "assets/v30/home_steal_8x1.webp",
    h_rebound:   "assets/v30/home_rebound_8x1.webp",
    h_block:     "assets/v30/home_block_8x1.webp",
    h_def_slide: "assets/v30/home_defense_slide_8x1.webp",
    h_celebrate: "assets/v30/home_celebrate_8x1.webp",
    // Away (7 sheets x 8 frames = 56 frames)
    a_cont:      "assets/v30/away_contest_8x1.webp",
    a_slide:     "assets/v30/away_run_slide_8x1.webp",
    a_shot:      "assets/v30/away_shot_8x1.webp",
    a_dribble:   "assets/v30/away_dribble_8x1.webp",
    a_pass:      "assets/v30/away_pass_8x1.webp",
    a_layup:     "assets/v30/away_layup_8x1.webp",
    a_rebound:   "assets/v30/away_rebound_8x1.webp",
    // Native per-position full-body sheets (8 sheets x 8 frames = 64 native frames)
    hp_pg:       "assets/v30/home_pg_8x1.webp",
    hp_sg:       "assets/v30/home_sg_8x1.webp",
    hp_pf:       "assets/v30/home_pf_8x1.webp",
    hp_c:        "assets/v30/home_c_8x1.webp",
    ap_pg:       "assets/v30/away_pg_8x1.webp",
    ap_sg:       "assets/v30/away_sg_8x1.webp",
    ap_pf:       "assets/v30/away_pf_8x1.webp",
    ap_c:        "assets/v30/away_c_8x1.webp"
  };

  const IMGS = {};
  Object.entries(ASSET_URLS).forEach(([k, u]) => {
    const im = new Image();
    im.src = u + VER;
    IMGS[k] = im;
  });
  const isReady = k => IMGS[k] && IMGS[k].complete && IMGS[k].naturalWidth > 0;

  // =========================================================================
  // CALIBRATED COURT GEOMETRY (Pixel-Measured from court_v30_bare_rims.webp)
  // =========================================================================
  const RIGHT_ARC_LUT = [
    [0.076, 0.796],
    [0.134, 0.742],
    [0.191, 0.715],
    [0.307, 0.696],
    [0.364, 0.696],
    [0.422, 0.701],
    [0.479, 0.709],
    [0.537, 0.720],
    [0.594, 0.736],
    [0.652, 0.752],
    [0.710, 0.773],
    [0.767, 0.799],
    [0.825, 0.833]
  ];

  function arcXRight(ny) {
    if (ny <= RIGHT_ARC_LUT[0][0]) return RIGHT_ARC_LUT[0][1];
    const last = RIGHT_ARC_LUT[RIGHT_ARC_LUT.length - 1];
    if (ny >= last[0]) return last[1];
    for (let i = 0; i < RIGHT_ARC_LUT.length - 1; i++) {
      const a = RIGHT_ARC_LUT[i], b = RIGHT_ARC_LUT[i + 1];
      if (ny >= a[0] && ny <= b[0]) {
        const t = (ny - a[0]) / Math.max(1e-5, b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return 0.709;
  }

  function visibleBoundsAtDepth(ny) {
    const depth = Math.max(0.05, Math.min(0.89, ny));
    const leftU = 0.165 + depth * (-0.380);
    const rightU = 0.835 + depth * (0.380);
    const span = Math.max(0.2, rightU - leftU);
    const minNx = Math.max(0.055, (0.055 - leftU) / span);
    const maxNx = Math.min(0.945, (0.945 - leftU) / span);
    return { minNx, maxNx, ny: depth };
  }

  function clampVisibleCourt(nx, ny) {
    const b = visibleBoundsAtDepth(ny);
    return {
      x: Math.max(b.minNx, Math.min(b.maxNx, Number.isFinite(nx) ? nx : 0.5)),
      y: b.ny
    };
  }

  function getCourtZone(nx, ny, attackRight) {
    const rx = attackRight ? nx : (1 - nx);
    const y = Math.max(0.04, Math.min(0.94, ny));
    if (rx >= 0.785 && y >= 0.25 && y <= 0.62) return "PAINT";
    if ((y <= 0.088 && rx >= 0.75) || (y >= 0.832 && rx >= 0.75)) return "THREE";
    const arcX = arcXRight(y);
    if (rx < arcX - 0.012) return "THREE";
    return "MID";
  }

  function getShotSpotForZone(curX, curY, zone, attackRight, opts) {
    const o = opts || {};
    const y0 = Number.isFinite(curY) ? curY : 0.48;
    const rx0 = attackRight ? (Number.isFinite(curX) ? curX : 0.70) : (1 - (Number.isFinite(curX) ? curX : 0.30));
    let rx = rx0, ry = y0;

    if (zone === "THREE") {
      if (o.logo) {
        ry = Math.max(0.32, Math.min(0.58, y0));
        rx = 0.585;
      } else if (o.corner || y0 <= 0.14) {
        ry = 0.072;
        rx = 0.835;
      } else if (y0 >= 0.79) {
        ry = 0.855;
        rx = 0.815;
      } else {
        ry = Math.max(0.16, Math.min(0.75, y0));
        const arc = arcXRight(ry);
        // Step clearly behind white 3PT arc (0.040 margin so shoes never touch/cross arc!)
        rx = Math.min(rx0, arc - 0.042);
        rx = Math.max(0.565, Math.min(arc - 0.036, rx));
      }
    } else if (zone === "MID") {
      ry = Math.max(0.18, Math.min(0.74, y0));
      const arc = arcXRight(ry);
      // Clearly INSIDE the 3PT arc (+0.045..+0.075) and OUTSIDE the deep paint
      const minMid = arc + 0.046;
      const maxMid = (ry >= 0.28 && ry <= 0.58) ? 0.778 : 0.835;
      rx = Math.max(minMid, Math.min(maxMid, Math.max(rx0, minMid + 0.012)));
    } else if (zone === "PAINT") {
      ry = Math.max(0.34, Math.min(0.58, y0));
      rx = Math.max(0.805, Math.min(0.855, rx0 < 0.79 ? 0.815 : rx0));
    }

    const rawX = attackRight ? rx : (1 - rx);
    return clampVisibleCourt(rawX, ry);
  }

  const CourtGeo = {
    RIGHT_ARC_LUT,
    arcXRight,
    visibleBoundsAtDepth,
    clampVisibleCourt,
    getCourtZone,
    getShotSpotForZone
  };

  // Pixel-audited per-frame hand anchors (280x336 frame, foot baseline v = 326/336)
  const HANDS = {
    h_shot:      [[0.64,0.60],[0.70,0.52],[0.71,0.34],[0.66,0.29],[0.72,0.14],[0.73,0.18],[0.65,0.58],[0.64,0.60]],
    h_pass:      [[0.65,0.54],[0.61,0.55],[0.76,0.46],[0.83,0.40],[0.85,0.44],[0.84,0.44],[0.68,0.55],[0.63,0.59]],
    h_layup:     [[0.71,0.52],[0.72,0.51],[0.73,0.48],[0.72,0.42],[0.75,0.25],[0.77,0.16],[0.74,0.33],[0.66,0.56]],
    h_dunk:      [[0.83,0.57],[0.74,0.50],[0.80,0.24],[0.12,0.27],[0.85,0.56],[0.74,0.68],[0.72,0.62],[0.78,0.68]],
    h_dribble:   [[0.69,0.58],[0.69,0.72],[0.67,0.91],[0.75,0.62],[0.76,0.50],[0.76,0.68],[0.66,0.91],[0.70,0.60]],
    h_rebound:   [[0.62,0.55],[0.58,0.58],[0.60,0.24],[0.58,0.14],[0.56,0.12],[0.58,0.43],[0.54,0.54],[0.54,0.54]],
    h_steal:     [[0.66,0.56],[0.66,0.56],[0.84,0.48],[0.60,0.54],[0.78,0.50],[0.56,0.58],[0.62,0.55],[0.62,0.55]],
    h_run:       [[0.64,0.54],[0.62,0.55],[0.64,0.54],[0.64,0.54],[0.64,0.54],[0.62,0.55],[0.64,0.54],[0.64,0.54]],
    h_block:     [[0.62,0.56],[0.64,0.52],[0.72,0.22],[0.74,0.14],[0.78,0.20],[0.72,0.46],[0.62,0.56],[0.62,0.56]],
    h_def_slide: [[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56]],
    h_celebrate: [[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56],[0.56,0.56]],
    a_shot:      [[0.66,0.55],[0.67,0.53],[0.67,0.34],[0.68,0.29],[0.72,0.18],[0.74,0.20],[0.66,0.55],[0.64,0.58]],
    a_pass:      [[0.66,0.55],[0.66,0.54],[0.75,0.42],[0.82,0.42],[0.84,0.42],[0.84,0.42],[0.66,0.54],[0.64,0.58]],
    a_layup:     [[0.68,0.54],[0.67,0.54],[0.72,0.44],[0.78,0.24],[0.78,0.22],[0.75,0.22],[0.68,0.54],[0.66,0.56]],
    a_dribble:   [[0.70,0.60],[0.72,0.72],[0.74,0.91],[0.76,0.62],[0.72,0.54],[0.74,0.70],[0.74,0.91],[0.70,0.60]],
    a_rebound:   [[0.62,0.56],[0.62,0.58],[0.70,0.24],[0.72,0.14],[0.68,0.16],[0.66,0.34],[0.64,0.52],[0.64,0.54]],
    a_cont:      [[0.58,0.56],[0.58,0.54],[0.62,0.36],[0.64,0.20],[0.66,0.18],[0.64,0.36],[0.58,0.54],[0.58,0.56]],
    a_slide:     [[0.66,0.58],[0.66,0.74],[0.66,0.91],[0.66,0.64],[0.50,0.56],[0.50,0.56],[0.66,0.91],[0.66,0.62]],
    hp_pg:       [[0.61,0.65],[0.65,0.56],[0.65,0.56],[0.75,0.62],[0.78,0.34],[0.54,0.90],[0.80,0.55],[0.71,0.30]],
    hp_sg:       [[0.61,0.65],[0.65,0.56],[0.65,0.56],[0.75,0.62],[0.78,0.34],[0.54,0.90],[0.80,0.55],[0.71,0.30]],
    hp_pf:       [[0.61,0.64],[0.65,0.54],[0.65,0.54],[0.75,0.60],[0.78,0.30],[0.54,0.90],[0.79,0.50],[0.73,0.23]],
    hp_c:        [[0.61,0.64],[0.65,0.54],[0.65,0.54],[0.75,0.60],[0.78,0.30],[0.54,0.90],[0.79,0.50],[0.73,0.23]],
    ap_pg:       [[0.61,0.65],[0.65,0.56],[0.65,0.56],[0.75,0.62],[0.78,0.34],[0.54,0.90],[0.80,0.55],[0.71,0.30]],
    ap_sg:       [[0.61,0.65],[0.65,0.56],[0.65,0.56],[0.75,0.62],[0.78,0.34],[0.54,0.90],[0.80,0.55],[0.71,0.30]],
    ap_pf:       [[0.61,0.64],[0.65,0.54],[0.65,0.54],[0.75,0.60],[0.78,0.30],[0.54,0.90],[0.79,0.50],[0.73,0.23]],
    ap_c:        [[0.61,0.64],[0.65,0.54],[0.65,0.54],[0.75,0.60],[0.78,0.30],[0.54,0.90],[0.79,0.50],[0.73,0.23]]
  };

  const HEAD_ANCHORS = {"a_cont":[[0.45,0.396,0.095],[0.361,0.393,0.096],[0.375,0.401,0.094],[0.525,0.357,0.113],[0.557,0.294,0.119],[0.557,0.363,0.113],[0.471,0.353,0.103],[0.446,0.386,0.097]],"a_dribble":[[0.514,0.409,0.093],[0.561,0.415,0.091],[0.568,0.418,0.09],[0.546,0.363,0.101],[0.514,0.356,0.1],[0.561,0.364,0.097],[0.575,0.39,0.092],[0.593,0.356,0.1]],"a_layup":[[0.589,0.406,0.094],[0.543,0.434,0.089],[0.529,0.363,0.101],[0.475,0.325,0.102],[0.482,0.29,0.105],[0.446,0.297,0.106],[0.482,0.354,0.101],[0.532,0.374,0.097]],"a_pass":[[0.507,0.429,0.09],[0.514,0.457,0.085],[0.493,0.39,0.095],[0.461,0.361,0.1],[0.461,0.327,0.104],[0.464,0.327,0.104],[0.468,0.403,0.093],[0.507,0.393,0.095]],"a_rebound":[[0.529,0.406,0.094],[0.596,0.434,0.089],[0.471,0.334,0.105],[0.493,0.271,0.111],[0.479,0.248,0.112],[0.464,0.295,0.108],[0.496,0.377,0.097],[0.529,0.367,0.099]],"a_slide":[[0.457,0.403,0.094],[0.443,0.399,0.093],[0.429,0.396,0.095],[0.461,0.408,0.093],[0.4,0.362,0.094],[0.375,0.353,0.097],[0.461,0.372,0.095],[0.461,0.371,0.094]],"a_shot":[[0.516,0.444,0.087],[0.521,0.467,0.083],[0.511,0.362,0.1],[0.518,0.33,0.101],[0.432,0.29,0.106],[0.457,0.286,0.111],[0.482,0.415,0.091],[0.518,0.408,0.093]],"h_block":[[0.575,0.424,0.091],[0.6,0.397,0.094],[0.511,0.348,0.107],[0.518,0.313,0.114],[0.493,0.247,0.107],[0.486,0.282,0.104],[0.539,0.304,0.102],[0.568,0.353,0.097]],"h_celebrate":[[0.536,0.425,0.089],[0.55,0.43,0.088],[0.536,0.364,0.099],[0.486,0.333,0.104],[0.543,0.365,0.1],[0.575,0.439,0.088],[0.586,0.34,0.105],[0.554,0.436,0.088]],"h_def_slide":[[0.532,0.439,0.088],[0.543,0.451,0.085],[0.504,0.47,0.083],[0.586,0.476,0.08],[0.614,0.436,0.085],[0.65,0.425,0.089],[0.45,0.372,0.098],[0.525,0.449,0.086]],"h_dribble":[[0.55,0.398,0.095],[0.589,0.387,0.095],[0.629,0.42,0.089],[0.6,0.407,0.092],[0.557,0.354,0.095],[0.6,0.35,0.097],[0.607,0.385,0.09],[0.557,0.379,0.093]],"h_dunk":[[0.654,0.398,0.092],[0.618,0.406,0.094],[0.489,0.289,0.111],[0.475,0.286,0.09],[0.618,0.285,0.097],[0.55,0.29,0.088],[0.536,0.301,0.102],[0.561,0.382,0.094]],"h_layup":[[0.629,0.358,0.102],[0.621,0.332,0.106],[0.557,0.325,0.107],[0.493,0.294,0.112],[0.496,0.284,0.114],[0.479,0.261,0.118],[0.457,0.289,0.114],[0.618,0.355,0.102]],"h_pass":[[0.554,0.358,0.102],[0.571,0.368,0.1],[0.546,0.37,0.1],[0.518,0.345,0.104],[0.543,0.342,0.104],[0.596,0.342,0.104],[0.589,0.345,0.104],[0.55,0.345,0.104]],"h_rebound":[[0.507,0.406,0.094],[0.568,0.424,0.091],[0.511,0.337,0.105],[0.493,0.281,0.114],[0.518,0.271,0.11],[0.514,0.323,0.103],[0.543,0.379,0.097],[0.525,0.371,0.097]],"h_run":[[0.621,0.356,0.1],[0.561,0.391,0.096],[0.625,0.361,0.099],[0.589,0.327,0.098],[0.625,0.335,0.1],[0.571,0.373,0.096],[0.636,0.34,0.099],[0.593,0.303,0.097]],"h_shot":[[0.55,0.388,0.097],[0.521,0.393,0.096],[0.461,0.33,0.106],[0.464,0.34,0.105],[0.454,0.258,0.118],[0.414,0.309,0.11],[0.504,0.342,0.104],[0.536,0.373,0.099]],"h_steal":[[0.568,0.421,0.091],[0.6,0.413,0.091],[0.55,0.399,0.093],[0.589,0.39,0.095],[0.546,0.35,0.094],[0.571,0.347,0.094],[0.554,0.33,0.097],[0.561,0.317,0.1]]};

  const HEADLESS_CACHE = {};
  function getHeadlessSheet(animKey) {
    if (HEADLESS_CACHE[animKey]) return HEADLESS_CACHE[animKey];
    if (!isReady(animKey) || !HEAD_ANCHORS[animKey]) return null;
    const src = IMGS[animKey];
    const c = document.createElement("canvas");
    c.width = src.naturalWidth || 2240;
    c.height = src.naturalHeight || 336;
    const g = c.getContext("2d");
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "destination-out";
    const ancs = HEAD_ANCHORS[animKey];
    for (let f = 0; f < 8; f++) {
      const [hxn, hyn, hrn] = ancs[f] || [0.52, 0.38, 0.095];
      const hx = f * 280 + hxn * 280;
      const hy = hyn * 336;
      const hr = hrn * 336;
      g.save();
      g.beginPath();
      g.rect(f * 280, 0, 280, hy + hr * 0.88);
      g.clip();
      g.beginPath();
      g.ellipse(hx, hy - hr * 0.26, hr * 1.55, hr * 1.24, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
    HEADLESS_CACHE[animKey] = c;
    return c;
  }

  const POS_SLOT = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
  function getPlayerHeadIdx(p, teamLineup) {
    const base = p.team === "HOME" ? 0 : 5;
    if (p.isUser) return 2;
    if (p.isRival && p.team !== "HOME") return 7;
    if (typeof p._headSlot === "number") return base + p._headSlot;
    const slot = POS_SLOT[p.pos];
    if (slot !== undefined) {
      if (p.team === "HOME" && slot === 2 && !p.isUser) {
        const idx = Math.max(0, (teamLineup || []).indexOf(p));
        return base + [0, 1, 3, 4][idx % 4];
      }
      if (p.team !== "HOME" && slot === 2 && !p.isRival) {
        const idx = Math.max(0, (teamLineup || []).indexOf(p));
        return base + [0, 1, 3, 4][idx % 4];
      }
      return base + slot;
    }
    const idx = Math.max(0, (teamLineup || []).indexOf(p));
    return base + (idx % 5);
  }

  const NATIVE_ROLES = ["pg", "sg", "pf", "c"];
  function buildTeamNativeRoleMap(teamLineup, isHome) {
    const map = new Map();
    const prefix = isHome ? "hp_" : "ap_";
    const used = new Set();
    const unassigned = [];
    for (const p of (teamLineup || [])) {
      if (isHome && p.isUser) { map.set(p, null); continue; }
      if (!isHome && p.isRival) { map.set(p, null); continue; }
      const posL = String(p.pos || "").toLowerCase();
      if (NATIVE_ROLES.includes(posL) && !used.has(posL)) {
        used.add(posL);
        map.set(p, prefix + posL);
      } else {
        unassigned.push(p);
      }
    }
    const remaining = NATIVE_ROLES.filter(r => !used.has(r));
    unassigned.forEach((p, idx) => {
      if (idx < remaining.length) {
        map.set(p, prefix + remaining[idx]);
      } else if (!isHome && !Array.from(map.values()).includes(null)) {
        map.set(p, null);
      } else {
        map.set(p, prefix + NATIVE_ROLES[idx % NATIVE_ROLES.length]);
      }
    });
    return map;
  }

  const FOOT_R = 326 / 336;
  const POS_ACCENT = { PG: "#38bdf8", SG: "#facc15", SF: "#f472b6", PF: "#fb923c", C: "#a78bfa" };
  let dropBall = null;
  let celebrateT = 0;
  let focusAlpha = 0;
  let prevHolderRef = null;
  let prevHolderHand = null;
  let livePass = null;
  let lastDribSfxMs = 0;
  let lastSqueakSfxMs = 0;
  const ballTrail = [];

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(t) { const x = 1 - clamp01(t); return 1 - x * x * x; }
  function easeInOutQuad(t) { const x = clamp01(t); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  function evalParabola(x0, y0, x1, y1, peakAbove, u) {
    const t = clamp01(u);
    const inv = 1 - t;
    const yApex = Math.min(y0, y1) - Math.max(4, peakAbove);
    const yCtrl = 2 * yApex - 0.5 * (y0 + y1);
    return {
      x: x0 + (x1 - x0) * t,
      y: inv * inv * y0 + 2 * inv * t * yCtrl + t * t * y1
    };
  }

  function triggerCelebration(sec) {
    celebrateT = Math.max(celebrateT, sec || 1.15);
  }
  function setPlayerMood(pl, type, sec) {
    if (!pl) return;
    pl._mood = { type, t: sec || 1.05 };
  }

  function drawPlayerSprite(ctx, animKey, frame, px, py, jumpLift, facing, breathSy, drawW, drawH, headIdx, alpha) {
    const isNativeRole = animKey.startsWith("hp_") || animKey.startsWith("ap_");
    const useSwap = !isNativeRole && isReady("heads") && HEAD_ANCHORS[animKey] && (headIdx !== 2) && (headIdx !== 7 || animKey.startsWith("h_"));
    const bodyImg = useSwap ? (getHeadlessSheet(animKey) || IMGS[animKey]) : IMGS[animKey];
    if (!bodyImg) return;
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(px, py - jumpLift);
    ctx.scale(facing, breathSy);
    ctx.drawImage(bodyImg, frame * 280, 0, 280, 336, -drawW * 0.5, -drawH * FOOT_R, drawW, drawH);
    if (useSwap && isReady("heads")) {
      const [hxn, hyn, hrn] = HEAD_ANCHORS[animKey][frame] || [0.52, 0.38, 0.095];
      const hx = (hxn - 0.5) * drawW;
      const hy = (hyn - FOOT_R) * drawH;
      const hSize = hrn * drawH * 2.82;
      ctx.drawImage(IMGS.heads, headIdx * 128, 0, 128, 128, hx - hSize * 0.50, hy - hSize * 0.45, hSize, hSize);
    }
    ctx.restore();
  }

  function renderCourt(ctx, w, h, dt, Match, activeLineup, drawFittedText) {
    const VFX = global.MatchV3VFX;
    const QTE = global.MatchV3QTE;
    const SFX = global.SoundFX;
    const rawStep = Math.min(0.05, dt || 0.016);

    if (VFX && VFX.state.hitstop > 0) {
      VFX.state.hitstop = Math.max(0, VFX.state.hitstop - rawStep);
      return;
    }
    const stepDt = rawStep;
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - stepDt);

    if (Match._bulletGlideT > 0) {
      Match._bulletGlideT = Math.max(0, Match._bulletGlideT - stepDt);
    }
    if (Match._preShotGlideT > 0) {
      Match._preShotGlideT = Math.max(0, Match._preShotGlideT - stepDt);
    }

    ctx.save();
    ctx.fillStyle = "#161922";
    ctx.fillRect(0, 0, w, h);

    if (VFX && VFX.state.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * VFX.state.shake, (Math.random() - 0.5) * VFX.state.shake);
      VFX.state.shake = Math.max(0, VFX.state.shake - stepDt * 28);
    }

    const imgReady = isReady("court");
    const imgR = imgReady ? (IMGS.court.naturalWidth / IMGS.court.naturalHeight) : (16 / 9);
    const isBullet = (Match.phase === "BULLET");
    const isQte = (Match.phase === "QTE");
    const isGliding = (isBullet && Match._bulletGlideT > 0.01) || (isQte && Match._preShotGlideT > 0.01);
    const isFrozen = (isBullet || isQte) && !isGliding;
    const worldDt = isFrozen ? 0 : stepDt;

    const targetFocus = (isBullet || isQte) ? 1.0 : 0.0;
    focusAlpha += (targetFocus - focusAlpha) * Math.min(1, stepDt * ((isBullet || isQte) ? 7.5 : 8.5));

    const punchAdd = (VFX && VFX.state.punchZoom) ? VFX.state.punchZoom : 0;
    const targetZoom = (isQte ? 1.66 : (isBullet ? 1.50 : 1.06)) + punchAdd;
    if (typeof Match._camZoom !== "number" || !Number.isFinite(Match._camZoom)) Match._camZoom = 1.06;
    Match._camZoom += (targetZoom - Match._camZoom) * Math.min(1, stepDt * 7.0);

    const baseDh = h * Match._camZoom;
    const dw = Math.max(w * Match._camZoom, baseDh * imgR);
    const dh = dw / imgR;
    const maxPanX = Math.max(0, dw - w);
    const maxPanY = Math.max(0, dh - h);

    let focusNx = 0.5, focusNy = 0.56;
    if (Match.shotAnim) {
      const s = Match.shotAnim;
      const u = clamp01(s.t / Math.max(0.1, s.dur));
      if (s.kind === "pass" && s.made && s.targetActor) {
        if (u < 0.46) {
          focusNx = Math.max(0.08, Math.min(0.92, s.sx + ((s.catchX || s.targetActor.x) - s.sx) * easeInOutQuad(u / 0.46)));
        } else if (u < 0.72) {
          focusNx = Math.max(0.08, Math.min(0.92, (s.catchX || s.targetActor.x) * 0.65 + 0.92 * 0.35));
        } else {
          focusNx = 0.92;
        }
      } else if (s.blocked && (s.kind === "steal" || s.kind === "charge" || s.kind === "block")) {
        focusNx = Math.max(0.08, Math.min(0.92, s.sx));
      } else {
        focusNx = s.ex > 0.5 ? 0.92 : 0.08;
      }
      focusNy = 0.52;
    } else if ((isBullet || isQte) && Match.userPlayer) {
      const u = Match.userPlayer;
      const depth = Math.max(0.03, Math.min(0.97, u.y));
      const leftU = 0.165 + depth * (-0.380);
      const rightU = 0.835 + depth * (0.380);
      const userU = leftU + Math.max(0.02, Math.min(0.98, u.x)) * (rightU - leftU);
      const userV = 0.4578 + depth * (0.9400 - 0.4578) - 0.075;
      focusNx = maxPanX > 1 ? Math.max(0, Math.min(1, (userU * dw - w * 0.5) / maxPanX)) : 0.5;
      focusNy = maxPanY > 1 ? Math.max(0, Math.min(1, (userV * dh - h * 0.54) / maxPanY)) : 0.56;
    } else if (Match.bgShotAnim) {
      focusNx = Match.bgShotAnim.ex > 0.5 ? 0.88 : 0.12;
      focusNy = 0.54;
    } else if (Match.ballHolder) {
      const atkBias = Match.ballHolder.team === "HOME" ? 0.14 : -0.14;
      focusNx = Math.max(0.04, Math.min(0.96, Match.ballHolder.x + atkBias));
      focusNy = 0.56;
    } else if (Match.userPlayer) {
      focusNx = Match.userPlayer.x;
      focusNy = 0.56;
    }

    if (typeof Match._camNx !== "number" || !Number.isFinite(Match._camNx)) Match._camNx = focusNx;
    if (typeof Match._camNy !== "number" || !Number.isFinite(Match._camNy)) Match._camNy = focusNy;
    const panLerp = 1 - Math.pow(1 - ((isBullet || isQte) ? 0.16 : 0.10), Math.min(2.5, stepDt * 60));
    Match._camNx += (focusNx - Match._camNx) * panLerp;
    Match._camNy += (focusNy - Match._camNy) * panLerp;

    const dx = -maxPanX * Math.max(0, Math.min(1, Match._camNx));
    const dy = -maxPanY * Math.max(0, Math.min(1, Match._camNy));

    if (imgReady) {
      ctx.drawImage(IMGS.court, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = "#D8AE7A";
      ctx.fillRect(dx + dw * 0.05, dy + dh * 0.48, dw * 0.90, dh * 0.44);
    }

    if (VFX) {
      VFX.stepNet(VFX.state.netR, worldDt);
      VFX.stepNet(VFX.state.netL, worldDt);
      VFX.drawNetLayer(ctx, VFX.state.netR, dx, dy, dw, dh, "back");
      VFX.drawNetLayer(ctx, VFX.state.netL, dx, dy, dw, dh, "back");
    }

    function proj(nx, ny) {
      const lat = Math.max(0.02, Math.min(0.98, nx));
      const depth = Math.max(0.03, Math.min(0.97, ny));
      const leftX = dx + dw * (0.165 + depth * (-0.380));
      const rightX = dx + dw * (0.835 + depth * (0.380));
      const px = leftX + lat * (rightX - leftX);
      const py = dy + dh * (0.4578 + depth * (0.9400 - 0.4578));
      const sc = 0.78 + depth * 0.38;
      const meterPx = dh * 0.072 * sc;
      return { x: px, y: py, sc, depth, meterPx };
    }

    const nowMs = performance.now();
    const nowS = nowMs * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.008);

    // Tactical floor arrow during Bullet-Time
    if (Match.phase === "BULLET" && Match.activeScenario && Match.userPlayer) {
      const u = Match.userPlayer, bh = Match.ballHolder;
      let pA = null, pB = null;
      if (Match.activeScenario.arrow === "PG_TO_USER" && bh) { pA = proj(bh.x, bh.y); pB = proj(u.x, u.y); }
      else if (Match.activeScenario.arrow === "USER_TO_RIM") { pA = proj(u.x, u.y); pB = proj(0.91, 0.42); }
      else if (bh) { pA = proj(bh.x, bh.y); pB = proj(0.09, 0.42); }
      if (pA && pB) {
        ctx.save();
        ctx.setLineDash([7, 5]); ctx.lineDashOffset = -(nowMs * 0.04);
        ctx.strokeStyle = Match.activeScenario.side === "OFFENSE" ? "#38BDF8" : "#EF4444";
        ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
        ctx.setLineDash([]); ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.moveTo(pB.x, pB.y);
        ctx.lineTo(pB.x - Math.cos(ang - 0.45) * 10, pB.y - Math.sin(ang - 0.45) * 10);
        ctx.lineTo(pB.x - Math.cos(ang + 0.45) * 10, pB.y - Math.sin(ang + 0.45) * 10);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }

    if (VFX) VFX.stepAndDrawFloorFX(ctx, worldDt);

    const homeLineup = activeLineup(Match.homeTeam);
    const awayLineup = activeLineup(Match.awayTeam);
    const activePlayers = [...homeLineup, ...awayLineup];
    const homeRoleMap = buildTeamNativeRoleMap(homeLineup, true);
    const awayRoleMap = buildTeamNativeRoleMap(awayLineup, false);

    // Live possession chest-pass flight
    if (!Match.shotAnim && !Match.bgShotAnim && Match.ballHolder && prevHolderRef && prevHolderRef !== Match.ballHolder && prevHolderHand) {
      const dist = Math.hypot((Match.ballHolder.x || 0) - (prevHolderRef.x || 0), (Match.ballHolder.y || 0) - (prevHolderRef.y || 0));
      if (dist > 0.05 && dist < 0.85) {
        livePass = {
          from: prevHolderRef,
          to: Match.ballHolder,
          sx: prevHolderHand.u,
          sy: prevHolderHand.v,
          sFloorX: prevHolderRef.x,
          sFloorY: prevHolderRef.y,
          t: 0,
          dur: Math.max(0.22, Math.min(0.42, dist * 0.56))
        };
        if (SFX && SFX.pass && Match.phase === "PLAYING") SFX.pass(0.32);
      }
    }
    if (livePass) {
      livePass.t += stepDt;
      if (livePass.t >= livePass.dur || Match.shotAnim || Match.bgShotAnim) livePass = null;
    }
    if (Match.ballHolder) prevHolderRef = Match.ballHolder;

    if (!isFrozen) {
      const glideGain = isGliding ? 0.28 : 0.14;
      const pLerp = 1 - Math.pow(1 - glideGain, Math.min(2.5, worldDt * 60));
      for (const p of activePlayers) {
        const prevX = p.x, prevY = p.y;
        const prevVx = p._vx || 0;
        const clampedT = clampVisibleCourt(Number.isFinite(p.tx) ? p.tx : p.x, Number.isFinite(p.ty) ? p.ty : p.y);
        p.tx = clampedT.x; p.ty = clampedT.y;
        p.x += (p.tx - p.x) * pLerp;
        p.y += (p.ty - p.y) * pLerp;
        const ivx = (p.x - prevX) / Math.max(worldDt, 0.008);
        const ivy = (p.y - prevY) / Math.max(worldDt, 0.008);
        p._vx = (p._vx || 0) + (ivx - (p._vx || 0)) * Math.min(1, worldDt * 12);
        p._vy = (p._vy || 0) + (ivy - (p._vy || 0)) * Math.min(1, worldDt * 12);
        p._spd = Math.hypot(p._vx, p._vy);
        // Trigger subtle sneaker skid + squeak on sharp direction change
        if (Match.phase === "PLAYING" && Math.abs(prevVx) > 0.12 && (prevVx * p._vx < -0.005)) {
          const skPt = proj(p.x, p.y);
          if (VFX && VFX.spawnSkidMark) VFX.spawnSkidMark(skPt.x, skPt.y, prevVx);
          if (SFX && SFX.squeak && (nowMs - lastSqueakSfxMs) > 950) {
            lastSqueakSfxMs = nowMs;
            SFX.squeak(0.28);
          }
        }
        if (!p._moving && p._spd > 0.032) p._moving = true;
        if (p._moving && p._spd < 0.014) p._moving = false;
      }
    }
    activePlayers.sort((a, b) => a.y - b.y);

    let closestDef = null, closestDist = 99;
    if (Match.userPlayer) {
      for (const p of awayLineup) {
        const d = Math.hypot(p.x - Match.userPlayer.x, p.y - Match.userPlayer.y);
        if (d < closestDist) { closestDist = d; closestDef = p; }
      }
    }

    const homeHasBall = !!(Match.ballHolder && Match.ballHolder.team === "HOME");
    const bwx = Match.ballHolder ? Match.ballHolder.x : (Match.ball ? Match.ball.x : 0.5);
    const projectedPlayers = [];
    let userPt = null;
    let userHeroDraw = null;
    let userHeldBall = null;
    if (Match.shotAnim) Match.shotAnim.t += stepDt;
    if (Match.bgShotAnim) Match.bgShotAnim.t += stepDt;
    let heldBall = null;

    function getAnimCourtPos(p, s, u) {
      let ax = p.x, ay = p.y;
      const k = s.kind || "shot";
      const toRight = (s.ex > 0.5);
      const appF = Number.isFinite(s.approachFrac) ? s.approachFrac : 0;
      const tx0 = Number.isFinite(s.takeoffX) ? s.takeoffX : s.sx;
      const ty0 = Number.isFinite(s.takeoffY) ? s.takeoffY : s.sy;
      if (s.actor === p) {
        if (appF > 0 && u < appF) {
          const e = easeOutCubic(u / appF);
          ax = s.sx + (tx0 - s.sx) * e;
          ay = s.sy + (ty0 - s.sy) * e;
        } else {
          const au = appF > 0 ? clamp01((u - appF) / Math.max(0.05, 1 - appF)) : u;
          if (k === "dunk") {
            const rimFootX = toRight ? 0.878 : 0.122;
            const rimLandX = toRight ? 0.904 : 0.096;
            const rimY = 0.435;
            if (au < 0.52) {
              const e = easeOutCubic(au / 0.52);
              ax = tx0 + (rimFootX - tx0) * e;
              ay = ty0 + (rimY - ty0) * e;
            } else {
              const e = easeOutCubic(clamp01((au - 0.52) / 0.48));
              ax = rimFootX + (rimLandX - rimFootX) * e;
              ay = rimY;
            }
          } else if (k === "layup") {
            const rimTakeoffX = toRight ? 0.850 : 0.150;
            const rimY = 0.452;
            const e = easeOutCubic(Math.min(1, au / 0.54));
            ax = tx0 + (rimTakeoffX - tx0) * e;
            ay = ty0 + (rimY - ty0) * e;
          } else if (k === "shot") {
            const drift = (s.fadeaway && au >= 0.22 && au <= 0.72) ? Math.sin(((au - 0.22) / 0.50) * Math.PI) * 0.022 : 0;
            ax = tx0 + (toRight ? -drift : drift);
            ay = ty0;
          } else if (k === "steal" && s.made) {
            if (au > 0.34) {
              const e = easeOutCubic((au - 0.34) / 0.56);
              ax = tx0 + (0.855 - tx0) * e;
              ay = ty0 + (0.455 - ty0) * e;
            }
          } else if (k === "rebound") {
            const rebX = toRight ? 0.855 : 0.145;
            const e = easeOutCubic(Math.min(1, au / 0.45));
            ax = tx0 + (rebX - tx0) * e;
            ay = ty0 + (0.455 - ty0) * e;
          } else if (k === "dreb_rebound") {
            // Box-out in paint early (u 0..0.42), then rise vertically at rebound spot
            const rebX = 0.156, rebY = 0.456;
            const e = easeOutCubic(Math.min(1, au / 0.40));
            ax = tx0 + (rebX - tx0) * e;
            ay = ty0 + (rebY - ty0) * e;
          } else if (k === "oreb_putback") {
            // Crash the offensive glass during teammate's shot (u 0..0.38), then explode to rim
            const crashX = s.putbackDunk ? 0.876 : 0.858;
            const crashY = s.putbackDunk ? 0.436 : 0.450;
            const e = easeOutCubic(Math.min(1, au / 0.42));
            ax = tx0 + (crashX - tx0) * e;
            ay = ty0 + (crashY - ty0) * e;
          } else if (k === "block" && s.oppActor) {
            // Blocker closes in fast toward shooter's takeoff spot to meet at apex!
            const blkX = Math.max(0.11, Math.min(0.42, s.oppActor.x - 0.025));
            const blkY = s.oppActor.y;
            const e = easeOutCubic(Math.min(1, au / 0.36));
            ax = tx0 + (blkX - tx0) * e;
            ay = ty0 + (blkY - ty0) * e;
          }
        }
      } else if ((k === "dreb_rebound" || k === "oreb_putback") && s.oppActor === p && s.shooterActor !== p) {
        const dx0 = Number.isFinite(s.defStartX) ? s.defStartX : p.x;
        const dy0 = Number.isFinite(s.defStartY) ? s.defStartY : p.y;
        const tgtX = k === "oreb_putback" ? 0.884 : 0.185;
        const tgtY = k === "oreb_putback" ? 0.466 : 0.468;
        const e = easeOutCubic(Math.min(1, u / 0.44));
        ax = dx0 + (tgtX - dx0) * e;
        ay = dy0 + (tgtY - dy0) * e;
      } else if (s.oppActor === p && appF > 0 && k !== "charge") {
        // Defender smoothly closes out / chases during post-QTE approach phase!
        const defTargetX = toRight ? Math.min(0.90, tx0 + 0.052) : Math.max(0.10, tx0 - 0.052);
        const defTargetY = ty0;
        const e = easeOutCubic(Math.min(1, u / Math.max(0.25, appF + 0.16)));
        const dx0 = Number.isFinite(s.defStartX) ? s.defStartX : p.x;
        const dy0 = Number.isFinite(s.defStartY) ? s.defStartY : p.y;
        ax = dx0 + (defTargetX - dx0) * e;
        ay = dy0 + (defTargetY - dy0) * e;
      } else if (s.targetActor === p && k === "pass" && s.made) {
        // 3-Stage Assist / True Mid-Air Alley-Oop Receiver Movement
        const rx0 = Number.isFinite(s.rx0) ? s.rx0 : p.x;
        const ry0 = Number.isFinite(s.ry0) ? s.ry0 : p.y;
        const cx = Number.isFinite(s.catchX) ? s.catchX : rx0;
        const cy = Number.isFinite(s.catchY) ? s.catchY : ry0;
        if (s.isAlleyOop) {
          // Alley-Oop: sprint to takeoff by u=0.28, then soar airborne right beside rim (u 0.28..0.64) and land!
          const takeoffX = 0.855, takeoffY = 0.442;
          const rimLandX = 0.902, rimLandY = 0.435;
          if (u < 0.28) {
            const e = easeOutCubic(u / 0.28);
            ax = rx0 + (takeoffX - rx0) * e;
            ay = ry0 + (takeoffY - ry0) * e;
          } else if (u < 0.64) {
            const e = easeOutCubic((u - 0.28) / 0.36);
            ax = takeoffX + (0.878 - takeoffX) * e;
            ay = takeoffY + (0.435 - takeoffY) * e;
          } else {
            const e = easeOutCubic((u - 0.64) / 0.36);
            ax = 0.878 + (rimLandX - 0.878) * e;
            ay = 0.435 + (rimLandY - 0.435) * e;
          }
        } else if (u < 0.46) {
          const e = easeOutCubic(u / 0.46);
          ax = rx0 + (cx - rx0) * e;
          ay = ry0 + (cy - ry0) * e;
        } else if (s.finishKind === "dunk") {
          const dEndX = 0.892, dEndY = 0.44;
          const e = easeOutCubic(Math.min(1, (u - 0.46) / 0.32));
          ax = cx + (dEndX - cx) * e;
          ay = cy + (dEndY - cy) * e;
        } else if (s.finishKind === "layup") {
          const lEndX = 0.855, lEndY = 0.455;
          const e = easeOutCubic(Math.min(1, (u - 0.46) / 0.28));
          ax = cx + (lEndX - cx) * e;
          ay = cy + (lEndY - cy) * e;
        } else {
          // Catch-and-shoot jumper: planted cleanly at legal 3PT or MID catch spot!
          ax = cx;
          ay = cy;
        }
      } else if ((s.oppActor === p || s.defActor === p) && k === "charge") {
        if (s.oppActor === p && s.actor) {
          const hitX = s.actor.x + (p.x >= s.actor.x ? 0.04 : -0.04);
          if (u < 0.35) {
            const e = u / 0.35;
            ax = p.x + (hitX - p.x) * e;
            ay = p.y + (s.actor.y - p.y) * e;
          } else {
            const e = easeOutCubic((u - 0.35) / 0.65);
            ax = hitX + (p.x >= s.actor.x ? 0.09 : -0.09) * e;
          }
        }
      }
      return clampVisibleCourt(ax, ay);
    }

    function commitAnimEndPositions(s) {
      if (!s) return;
      [s.actor, s.targetActor, s.shooterActor, s.oppActor, s.defActor].forEach(pl => {
        if (!pl) return;
        const fin = getAnimCourtPos(pl, s, 1.0);
        pl.x = fin.x; pl.y = fin.y;
        pl.tx = fin.x; pl.ty = fin.y;
      });
    }

    for (const p of activePlayers) {
      const sAnim = Match.shotAnim;
      const uAnim = sAnim ? clamp01(sAnim.t / Math.max(0.1, sAnim.dur)) : 0;
      const effPos = sAnim ? getAnimCourtPos(p, sAnim, uAnim) : { x: p.x, y: p.y };
      const pt = proj(effPos.x, effPos.y);
      let px = pt.x, py = pt.y, sc = pt.sc;
      const hScale = p.heightCm
        ? Math.max(0.92, Math.min(1.13, 0.93 + ((p.heightCm - 175) / 30) * 0.18))
        : (p.pos === "C" ? 1.11 : (p.pos === "PF" ? 1.05 : (p.pos === "PG" ? 0.94 : 1.0)));
      const drawH = pt.meterPx * 2.688 * 1.08 * hScale;
      const drawW = drawH * (280 / 336);

      const isHome = p.team === "HOME";
      const headIdx = getPlayerHeadIdx(p, isHome ? homeLineup : awayLineup);
      const isHolder = (Match.ballHolder === p);
      const isShotActor = !!(sAnim && (sAnim.actor === p || (isHolder && !sAnim.actor)));
      const isPassReceiver = !!(sAnim && sAnim.kind === "pass" && sAnim.made && sAnim.targetActor === p);
      const isRebShooter = !!(sAnim && (sAnim.kind === "dreb_rebound" || sAnim.kind === "oreb_putback") && sAnim.shooterActor === p && sAnim.actor !== p);
      const isShotOpp = !!(sAnim && !isRebShooter && (sAnim.oppActor === p || sAnim.defActor === p));
      const isBgShooter = !!(Match.bgShotAnim && Match.bgShotAnim.actor === p);
      const isTeamOffense = (isHome && homeHasBall) || (!isHome && !homeHasBall);

      let animKey = isHome ? (isTeamOffense ? "h_run" : "h_def_slide") : "a_slide";
      let frame = 0;
      let facing = (p._facing !== undefined) ? p._facing : (isHome ? 1 : -1);
      let jumpLift = 0;
      let squashSy = 1.0;

      // Featured highlight actors, pass receivers & rebound shooters ALWAYS use full 8-frame action sheets + seamless head-swap!
      const forceFull8Frame = Boolean(isShotActor || isPassReceiver || isRebShooter || (isShotOpp && sAnim && (sAnim.kind === "block" || sAnim.kind === "oreb_putback" || sAnim.kind === "dreb_rebound")));

      if ((isShotActor || isShotOpp || isPassReceiver || isRebShooter) && sAnim) {
        const s = sAnim;
        const u = uAnim;
        const k = s.kind || "shot";
        if (isRebShooter) {
          // Stage 1 shooter takes the initial missed jumper toward the rim!
          const shootDur = k === "oreb_putback" ? 0.34 : 0.40;
          const su = clamp01(u / shootDur);
          animKey = isHome ? "h_shot" : "a_shot";
          frame = Math.min(7, Math.floor(su * 8));
          facing = isHome ? 1 : -1;
          jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.72) : 0;
        } else if (isPassReceiver) {
          if (s.isAlleyOop) {
            if (u < 0.28) {
              animKey = "h_run";
              frame = Math.floor(u * 22) % 8;
              facing = 1;
            } else {
              // Airborne Alley-Oop leap: rises F0->F3 while lob flies, catches in mid-air at u=0.54, slams F4 at u=0.64!
              const su = clamp01((u - 0.28) / 0.68);
              animKey = "h_dunk";
              frame = Math.min(7, Math.floor(su * 8));
              facing = 1;
              if (frame === 1 || frame === 7) squashSy = 0.91;
            }
          } else if (u < 0.46) {
            // Stage 1: Active off-ball cut / pop-out toward catch spot!
            const movingToCatch = Math.hypot((s.catchX || effPos.x) - (s.rx0 || effPos.x), (s.catchY || effPos.y) - (s.ry0 || effPos.y)) > 0.025;
            animKey = "h_run";
            frame = movingToCatch ? (Math.floor(u * 18) % 8) : 0;
            facing = movingToCatch ? ((s.catchX >= (s.rx0 || effPos.x)) ? 1 : -1) : ((s.sx >= effPos.x) ? 1 : -1);
          } else {
            // Stage 2 & 3: Complete 8-frame Catch -> Gather -> Jump -> Release -> Follow-through -> Landing!
            const su = clamp01((u - 0.46) / 0.54);
            animKey = s.finishKind === "dunk" ? "h_dunk" : (s.finishKind === "layup" ? "h_layup" : "h_shot");
            frame = Math.min(7, Math.floor(su * 8));
            facing = 1;
            if (animKey === "h_dunk") {
              jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.5) / 5.0) * Math.PI) * (pt.meterPx * 1.48) : 0;
              if (frame === 1 || frame === 7) squashSy = 0.91;
            } else if (animKey === "h_layup") {
              jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.8) / 4.5) * Math.PI) * (pt.meterPx * 1.08) : 0;
              if (frame === 1 || frame === 7) squashSy = 0.93;
            } else {
              jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.78) : 0;
              if (frame === 0 || frame === 1 || frame === 6) squashSy = 0.94;
            }
          }
        } else if (isShotActor) {
          const appF = Number.isFinite(s.approachFrac) ? s.approachFrac : 0;
          const inApproach = (appF > 0 && u < appF);
          const au = appF > 0 ? clamp01((u - appF) / Math.max(0.05, 1 - appF)) : u;
          if (inApproach) {
            animKey = isHome ? "h_dribble" : "a_dribble";
            frame = Math.floor((u / Math.max(0.05, appF)) * 10) % 8;
            const dtx = (Number.isFinite(s.takeoffX) ? s.takeoffX : s.ex) - s.sx;
            facing = Math.abs(dtx) > 0.01 ? (dtx >= 0 ? 1 : -1) : (isHome ? 1 : -1);
            if (!s._approachSqueakFired && u >= appF * 0.72) {
              s._approachSqueakFired = true;
              if (SFX && SFX.squeak) SFX.squeak(0.36);
              if (VFX && VFX.spawnSkidMark) VFX.spawnSkidMark(px, py + 1, facing * 14, 0);
              if (VFX && VFX.spawnDust) VFX.spawnDust(px, py + 1, 5, -facing * 0.35);
            }
          } else {
            if (isHome) {
              if (k === "dunk") {
                animKey = "h_dunk"; frame = Math.min(7, Math.floor(au * 8));
              } else if (k === "layup") {
                animKey = "h_layup"; frame = Math.min(7, Math.floor(au * 8));
              } else if (k === "pass") {
                animKey = "h_pass"; frame = Math.min(7, Math.floor(Math.min(1, au / 0.34) * 8));
              } else if (k === "rebound") {
                animKey = "h_rebound"; frame = Math.min(7, Math.floor(au * 8));
              } else if (k === "dreb_rebound") {
                // Stage 1 (u < 0.44): box-out in paint; Stage 2-3 (u >= 0.44): explosive vertical rebound leap!
                if (au < 0.44) {
                  animKey = "h_def_slide"; frame = Math.floor((au / 0.44) * 4) % 4;
                } else {
                  const ru = clamp01((au - 0.44) / 0.56);
                  animKey = "h_rebound"; frame = Math.min(7, Math.floor(ru * 8));
                }
              } else if (k === "oreb_putback") {
                if (au < 0.36) {
                  animKey = "h_run"; frame = Math.floor((au / 0.36) * 8) % 8;
                } else if (s.made && s.putbackDunk) {
                  const du = clamp01((au - 0.36) / 0.58);
                  animKey = "h_dunk"; frame = Math.min(7, Math.floor(du * 8));
                } else if (s.made) {
                  if (au < 0.60) {
                    animKey = "h_rebound"; frame = Math.min(4, Math.floor(((au - 0.36) / 0.24) * 5));
                  } else {
                    animKey = "h_layup"; frame = Math.min(7, 2 + Math.floor(((au - 0.60) / 0.40) * 6));
                  }
                } else {
                  const ru = clamp01((au - 0.36) / 0.56);
                  animKey = "h_rebound"; frame = Math.min(7, Math.floor(ru * 8));
                }
              } else if (k === "block") {
                animKey = "h_block"; frame = Math.min(7, Math.floor(au * 8));
              } else if (k === "charge") {
                animKey = "h_def_slide"; frame = au < 0.35 ? 0 : 1;
              } else if (k === "steal") {
                if (s.made && au > 0.34) {
                  animKey = "h_layup"; frame = Math.min(7, Math.floor(((au - 0.34) / 0.66) * 8));
                } else {
                  animKey = "h_steal"; frame = Math.min(7, Math.floor(Math.min(1, au / (s.made ? 0.34 : 0.85)) * 8));
                }
              } else {
                animKey = "h_shot"; frame = Math.min(7, Math.floor(au * 8));
              }
            } else {
              animKey = k === "layup" ? "a_layup" : (k === "pass" ? "a_pass" : (k === "rebound" ? "a_rebound" : ((k === "shot" || k === "opp_shot" || k === "contest") ? "a_shot" : "a_cont")));
              frame = Math.min(7, Math.floor(au * 8));
            }
            if (k === "pass" && s.targetActor) facing = ((s.catchX || s.targetActor.x) >= effPos.x) ? 1 : -1;
            else if (k === "charge" && s.oppActor) facing = (s.oppActor.x >= effPos.x) ? 1 : -1;
            else facing = (s.ex >= effPos.x) ? 1 : -1;
          }
        } else {
          const appF = Number.isFinite(s.approachFrac) ? s.approachFrac : 0;
          const inApproach = (appF > 0 && u < appF);
          const au = appF > 0 ? clamp01((u - appF) / Math.max(0.05, 1 - appF)) : u;
          if (inApproach) {
            animKey = isHome ? "h_def_slide" : "a_slide";
            frame = Math.floor((u / Math.max(0.05, appF)) * 8) % 6;
          } else {
            if (isHome) {
              animKey = (k === "opp_shot" || k === "shot" || k === "contest") ? "h_block" : "h_def_slide";
            } else {
              if (k === "rebound") animKey = "a_rebound";
              else if (k === "oreb_putback" || k === "dreb_rebound") {
                animKey = (au < 0.40) ? "a_slide" : "a_rebound";
              }
              else if (k === "block") animKey = "a_shot";
              else if (k === "pass" || k === "steal" || k === "charge") animKey = "a_slide";
              else animKey = "a_cont";
            }
            if ((k === "oreb_putback" || k === "dreb_rebound") && au >= 0.40) {
              frame = Math.min(7, Math.floor(((au - 0.40) / 0.56) * 8));
            } else {
              frame = Math.min(7, Math.floor(au * 8));
            }
          }
          facing = (s.actor ? (s.actor.x >= effPos.x ? 1 : -1) : (s.sx >= effPos.x ? 1 : -1));
        }
        if (!isPassReceiver) {
          if (animKey === "h_shot" || animKey === "a_shot" || animKey === "a_cont") {
            jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.76) : 0;
            if (frame === 1 || frame === 6) squashSy = 0.94;
          } else if (animKey === "h_dunk") {
            // Dunk jumpLift is solved via exact Inverse Kinematics below to lock Frame 4 hand onto Rim!
            if (frame === 1 || frame === 7) squashSy = 0.91;
          } else if (animKey === "h_layup" || animKey === "a_layup" || animKey === "h_rebound" || animKey === "a_rebound" || animKey === "h_block") {
            jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.8) / 4.5) * Math.PI) * (pt.meterPx * 1.08) : 0;
            if (frame === 1 || frame === 7) squashSy = 0.94;
          }
        }
      } else if (isQte && p.isUser) {
        // Poised Pre-Action Ready Stance during QTE (NO premature jumping or running!)
        const sel = Match.selectedAction || {};
        if (sel.side === "DEFENSE") {
          animKey = "h_def_slide"; frame = 0;
          facing = (Match.rivalPlayer && Match.rivalPlayer.x < p.x) ? -1 : 1;
        } else if (sel.statType === "ASSIST" || sel.statType === "PASS") {
          animKey = "h_pass"; frame = 0; facing = 1;
        } else if (sel.statType === "OREB_PUTBACK") {
          animKey = "h_rebound"; frame = 0; facing = 1;
        } else {
          const curZ = getCourtZone(p.x, p.y, true);
          const willDrive = (sel.zone === "PAINT") || (sel.zone && curZ !== sel.zone);
          animKey = willDrive ? "h_dribble" : "h_shot";
          frame = 0;
          facing = 1;
        }
        jumpLift = 0;
        squashSy = 0.955 + 0.014 * Math.sin(nowS * 5.8);
      } else if (isBgShooter && Match.bgShotAnim) {
        const bu = clamp01(Match.bgShotAnim.t / Math.max(0.1, Match.bgShotAnim.dur));
        animKey = isHome ? (Match.bgShotAnim.kind === "layup" ? "h_layup" : "h_shot") : (Match.bgShotAnim.kind === "layup" ? "a_layup" : "a_shot");
        frame = Math.min(7, Math.floor(bu * 8));
        facing = isHome ? 1 : -1;
        jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.68) : 0;
      } else if (livePass && livePass.from === p && livePass.t < livePass.dur * 0.75) {
        animKey = isHome ? "h_pass" : "a_pass";
        frame = Math.min(7, Math.floor((livePass.t / (livePass.dur * 0.75)) * 8));
        facing = (livePass.to && livePass.to.x >= p.x) ? 1 : -1;
      } else if (p.isUser && celebrateT > 0 && !sAnim) {
        animKey = "h_celebrate";
        frame = Math.min(7, Math.floor(((1.15 - Math.min(1.15, celebrateT)) / 1.15) * 8));
        facing = 1;
      } else if (isHolder && !sAnim && !livePass && !Match.bgShotAnim) {
        animKey = isHome ? "h_dribble" : "a_dribble";
        if (isFrozen) {
          frame = 0;
        } else {
          p._dribT = (p._dribT || 0) + worldDt * 8.8;
          frame = Math.floor(p._dribT) % 8;
        }
        if (Math.abs(p._vx) > 0.028) facing = p._vx > 0 ? 1 : -1;
        else facing = isHome ? 1 : -1;
      } else if (p._moving && (Match.phase === "PLAYING" || isGliding)) {
        p._stride = (p._stride || 0) + p._spd * stepDt * 38;
        if (isHome) {
          if (isTeamOffense) {
            animKey = "h_run";
            frame = Math.floor(p._stride) % 8;
            if (Math.abs(p._vx) > 0.025) facing = p._vx > 0 ? 1 : -1;
          } else {
            animKey = "h_def_slide";
            const movingAway = (p._vx * (bwx - p.x) < -0.002);
            if (p._spd > 0.105 || movingAway) {
              frame = [4, 5][Math.floor(p._stride * 0.9) % 2];
              if (Math.abs(p._vx) > 0.02) facing = p._vx > 0 ? 1 : -1;
            } else {
              const sf = [0, 1, 2, 3, 6, 7];
              frame = sf[Math.floor(p._stride * 0.85) % sf.length];
              if (Math.abs(bwx - p.x) > 0.035) facing = bwx > p.x ? 1 : -1;
            }
          }
        } else {
          animKey = "a_slide";
          const movingAway = (p._vx * (bwx - p.x) < -0.002);
          if (isTeamOffense || p._spd > 0.105 || movingAway) {
            frame = [4, 5][Math.floor(p._stride * 0.9) % 2];
            if (Math.abs(p._vx) > 0.02) facing = p._vx > 0 ? -1 : 1;
          } else {
            const sf = [0, 1, 2, 3, 6, 7];
            frame = sf[Math.floor(p._stride * 0.85) % sf.length];
            if (Math.abs(bwx - p.x) > 0.035) facing = bwx > p.x ? 1 : -1;
          }
        }
      } else {
        animKey = isHome ? (isTeamOffense ? "h_run" : "h_def_slide") : "a_slide";
        frame = 0;
        const lookX = isTeamOffense ? (isHome ? 0.94 : 0.06) : bwx;
        if (Math.abs(lookX - p.x) > 0.04) facing = lookX > p.x ? 1 : -1;
      }

      // Native per-position full-body sheet for off-ball / routine movement ONLY.
      // Featured highlight actors & assist receivers keep full 8-frame action sheets!
      const nativeRoleKey = (!forceFull8Frame && !isBgShooter) ? ((isHome ? homeRoleMap : awayRoleMap).get(p) || null) : null;
      if (nativeRoleKey && isReady(nativeRoleKey)) {
        animKey = nativeRoleKey;
        if (isShotOpp && sAnim) {
          const u = uAnim;
          const k = sAnim.kind || "shot";
          if (k === "rebound") {
            frame = (u >= 0.20 && u < 0.78) ? 7 : 0;
            jumpLift = (frame === 7) ? Math.sin(((u - 0.20) / 0.58) * Math.PI) * (pt.meterPx * 1.02) : 0;
          } else if (k === "block" || k === "opp_shot" || k === "shot" || k === "contest" || k === "layup" || k === "dunk") {
            frame = (u >= 0.18 && u < 0.78) ? 4 : 3;
            jumpLift = (frame === 4) ? Math.sin(((u - 0.18) / 0.60) * Math.PI) * (pt.meterPx * 0.62) : 0;
          } else {
            frame = 3;
          }
        } else if (livePass && livePass.from === p && livePass.t < livePass.dur * 0.75) {
          frame = 6;
          facing = (livePass.to && livePass.to.x >= p.x) ? 1 : -1;
        } else if (isHolder && !sAnim && !livePass && !Match.bgShotAnim) {
          if (isFrozen) {
            frame = 0;
          } else {
            p._dribT = (p._dribT || 0) + worldDt * 6.4;
            frame = (Math.floor(p._dribT) % 2 === 1) ? 5 : 0;
          }
          if (Math.abs(p._vx) > 0.028) facing = p._vx > 0 ? 1 : -1;
          else facing = isHome ? 1 : -1;
        } else if (p._moving && (Match.phase === "PLAYING" || isGliding)) {
          const movingAway = (p._vx * (bwx - p.x) < -0.002);
          if (isTeamOffense || p._spd > 0.105 || movingAway) {
            frame = [1, 2][Math.floor((p._stride || 0) * 0.45) % 2];
            if (Math.abs(p._vx) > 0.02) facing = p._vx > 0 ? 1 : -1;
          } else {
            frame = [3, 4][Math.floor((p._stride || 0) * 0.32) % 2];
            if (Math.abs(bwx - p.x) > 0.035) facing = bwx > p.x ? 1 : -1;
          }
        } else {
          frame = isTeamOffense ? 0 : 3;
          const lookX = isTeamOffense ? (isHome ? 0.94 : 0.06) : bwx;
          if (Math.abs(lookX - p.x) > 0.04) facing = lookX > p.x ? 1 : -1;
        }
      }
      p._facing = facing;
      // Exact Inverse-Kinematics Rim Lock for Dunk (solo & assist):
      // Guarantees Frame 4 smashing hand [0.85, 0.56] lands DEAD-CENTER on the orange rim (RIM_R / RIM_L)!
      if (animKey === "h_dunk" && VFX) {
        const isRightDunk = (sAnim && sAnim.kind === "pass") ? true : (!sAnim || sAnim.ex > 0.5);
        const tRim = isRightDunk ? VFX.RIM_R : VFX.RIM_L;
        const rimPxX = dx + tRim.u * dw;
        const rimPxY = dy + tRim.v * dh;
        const slamHandU = HANDS.h_dunk[4][0];
        const slamHandV = HANDS.h_dunk[4][1];
        const slamPxX = rimPxX - facing * (slamHandU - 0.5) * drawW;
        const slamLift = Math.max(pt.meterPx * 0.92, (py - rimPxY) + (slamHandV - FOOT_R) * drawH);
        let dunkPhase = 0;
        if (sAnim) {
          if (isPassReceiver) {
            dunkPhase = sAnim.isAlleyOop ? clamp01((uAnim - 0.28) / 0.68) : clamp01((uAnim - 0.46) / 0.54);
          } else if (sAnim.kind === "oreb_putback") {
            dunkPhase = clamp01((uAnim - 0.36) / 0.58);
          } else {
            const appF = Number.isFinite(sAnim.approachFrac) ? sAnim.approachFrac : 0;
            dunkPhase = appF > 0 ? clamp01((uAnim - appF) / Math.max(0.05, 1 - appF)) : uAnim;
          }
        }
        // Horizontal lock: glide smoothly onto slamPxX by Frame 4 (dunkPhase 0.52), hold on slam, then land
        if (dunkPhase >= 0.16 && dunkPhase <= 0.88) {
          const lockW = dunkPhase < 0.50
            ? easeOutCubic((dunkPhase - 0.16) / 0.34)
            : (dunkPhase <= 0.62 ? 1.0 : (1.0 - easeOutCubic((dunkPhase - 0.62) / 0.26) * 0.35));
          px = px + (slamPxX - px) * lockW;
        }
        // Vertical arc: crouch F0-1 -> explosive rise F2-3 -> EXACT rim height at F4 (0.50..0.58) -> smooth land F5-7
        if (dunkPhase < 0.18) {
          jumpLift = 0;
        } else if (dunkPhase < 0.50) {
          const tRise = (dunkPhase - 0.18) / 0.32;
          jumpLift = Math.sin(tRise * Math.PI * 0.5) * slamLift;
        } else if (dunkPhase <= 0.60) {
          jumpLift = slamLift;
        } else if (dunkPhase < 0.90) {
          const tFall = (dunkPhase - 0.60) / 0.30;
          jumpLift = Math.cos(tFall * Math.PI * 0.5) * slamLift;
        } else {
          jumpLift = 0;
        }
      }

      if (VFX && p._moving && p._spd > 0.14 && Math.random() < 0.10) {
        VFX.spawnDust(px, py);
      }

      projectedPlayers.push({ p, px, py, sc, sprH: drawH * 0.72, sprW: drawW });
      if (p.isUser) userPt = { px, py, sprH: drawH * 0.72 };

      // Ground shadow
      const shScale = Math.max(0.45, 1 - (jumpLift / Math.max(1, drawH * 0.65)));
      ctx.fillStyle = `rgba(14,10,6,${(0.36 * shScale).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(px, py + 1, drawW * 0.22 * shScale, drawW * 0.075 * shScale, 0, 0, Math.PI * 2); ctx.fill();

      // Floor ring
      if (p.isUser || isHolder || isPassReceiver || (p === closestDef && Match.phase === "BULLET")) {
        ctx.save();
        ctx.strokeStyle = p.isUser ? (Match.isZone ? "#FACC15" : "#38BDF8") : (isPassReceiver ? "#4ADE80" : (isHolder ? "#38BDF8" : "#EF4444"));
        ctx.lineWidth = (p.isUser || isPassReceiver) ? 2.2 : 1.7;
        ctx.beginPath();
        ctx.ellipse(px, py + 1, drawW * (0.25 + pulse * 0.03), drawW * (0.088 + pulse * 0.01), 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      } else if (isHome && POS_ACCENT[p.pos]) {
        ctx.save();
        ctx.strokeStyle = POS_ACCENT[p.pos] + "80";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(px, py + 1, drawW * 0.21, drawW * 0.072, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }

      const breathSy = ((!isFrozen && !p._moving && jumpLift === 0) ? (1 + Math.sin(nowS * 2.2 + (p.num || 1) * 1.3) * 0.008) : 1) * squashSy;
      if (p.isUser) userHeroDraw = { p, px, py, sc, drawW, drawH, animKey, frame, facing, jumpLift, breathSy, headIdx };

      // Motion-blur anime afterimage on explosive moves (including assist receiver dunk/layup!)
      if ((isShotActor || isPassReceiver) && sAnim && (sAnim.kind === "dunk" || sAnim.kind === "layup" || sAnim.kind === "block" || (isPassReceiver && (sAnim.finishKind === "dunk" || sAnim.finishKind === "layup")) || Match.isZone) && uAnim > 0.14 && uAnim < 0.84) {
        const prevPos = getAnimCourtPos(p, sAnim, Math.max(0, uAnim - 0.06));
        const ppt = proj(prevPos.x, prevPos.y);
        drawPlayerSprite(ctx, animKey, Math.max(0, frame - 1), ppt.x, ppt.y, jumpLift * 0.75, facing, breathSy, drawW, drawH, headIdx, 0.22);
      }

      if (p._mood && p._mood.t > 0) {
        p._mood.t = Math.max(0, p._mood.t - stepDt);
        if (p._mood.type === "sweat") squashSy *= 0.94;
      }
      const finalBreathSy = breathSy * (p._mood && p._mood.t > 0 && p._mood.type === "sweat" ? 0.95 : 1.0);
      const moodJitterX = (p._mood && p._mood.t > 0.65 && p._mood.type === "sweat") ? Math.sin(nowS * 52) * 1.6 : 0;

      if (isReady(animKey)) {
        drawPlayerSprite(ctx, animKey, frame, px + moodJitterX, py, jumpLift, facing, finalBreathSy, drawW, drawH, headIdx, 1.0);
      } else {
        ctx.fillStyle = isHome ? "#C81E1E" : "#FAF7F0";
        ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py - drawH * 0.35, drawW * 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (VFX && VFX.drawPlayerEmotion && p._mood && p._mood.t > 0) {
        const emoX = px + facing * drawW * 0.16;
        const emoY = py - jumpLift - drawH * 0.74;
        VFX.drawPlayerEmotion(ctx, emoX, emoY, p._mood.type, nowS);
      }

      // Pixel-locked hand basketball
      let showHeld = false;
      if (isHolder && !sAnim && !livePass && !Match.bgShotAnim) {
        showHeld = true;
      } else if (isBgShooter && Match.bgShotAnim) {
        const bu = clamp01(Match.bgShotAnim.t / Math.max(0.1, Match.bgShotAnim.dur));
        showHeld = (bu < 0.36);
      } else if (sAnim) {
        const k = sAnim.kind || "shot";
        const appF = Number.isFinite(sAnim.approachFrac) ? sAnim.approachFrac : 0;
        const auAnim = appF > 0 ? clamp01((uAnim - appF) / Math.max(0.05, 1 - appF)) : uAnim;
        if (k === "pass" && sAnim.made && sAnim.targetActor) {
          if (sAnim.isAlleyOop) {
            // Alley-Oop: passer holds until u=0.22 -> lob flies u 0.22..0.54 -> receiver catches IN MID-AIR u 0.54..0.64 -> slams at u=0.64!
            if (isShotActor && uAnim < 0.22) showHeld = true;
            else if (isPassReceiver && uAnim >= 0.54 && uAnim < 0.64) showHeld = true;
          } else {
            const rel2T = sAnim.finishKind === "dunk" ? 0.74 : (sAnim.finishKind === "layup" ? 0.72 : 0.68);
            if (isShotActor && uAnim < 0.24) showHeld = true;
            else if (isPassReceiver && uAnim >= 0.46 && uAnim < rel2T) showHeld = true;
          }
        } else if (k === "dreb_rebound") {
          // Shooter holds until release (u=0.14); rebounder holds AFTER mid-air snatch (u >= 0.68)!
          if (isRebShooter && uAnim < 0.14) showHeld = true;
          else if (isShotActor && uAnim >= 0.68) showHeld = true;
        } else if (k === "oreb_putback") {
          // Teammate shooter holds u < 0.12; after carom (u=0.54): putback dunker holds 0.54..0.66, layup 0.54..0.60, or opponent rebounder holds >= 0.56!
          if (isRebShooter && uAnim < 0.12) showHeld = true;
          else if (sAnim.made && isShotActor && uAnim >= 0.54 && uAnim < (sAnim.putbackDunk ? 0.66 : 0.60)) showHeld = true;
          else if (!sAnim.made && isShotOpp && uAnim >= 0.56) showHeld = true;
        } else if (appF > 0 && uAnim < appF && isShotActor) {
          showHeld = true;
        } else if (k === "dunk" && isShotActor) {
          showHeld = (auAnim < 0.52);
        } else if (k === "layup" && isShotActor) {
          showHeld = (auAnim < 0.52);
        } else if (k === "steal" && sAnim.made && isShotActor) {
          showHeld = (auAnim >= 0.20 && auAnim < 0.68);
        } else if ((k === "steal" || k === "charge" || k === "block") && sAnim.blocked) {
          if (isShotOpp && auAnim < 0.34) showHeld = true;
        } else if (isShotActor) {
          showHeld = (auAnim < 0.38);
        }
      }

      if (showHeld) {
        const anc = (HANDS[animKey] || HANDS.h_run)[frame] || [0.64, 0.56];
        const hx = px + facing * (anc[0] - 0.5) * drawW;
        const hy = (py - jumpLift) + (anc[1] - FOOT_R) * drawH * breathSy;
        const isBounce = ((animKey === "h_dribble" || animKey === "a_dribble") && (frame === 2 || frame === 6)) || ((animKey.startsWith("hp_") || animKey.startsWith("ap_")) && frame === 5);
        if (isBounce && p._lastBF !== frame) {
          p._lastBF = frame;
          if (VFX) VFX.spawnBounceRing(hx, py + 1);
          if (SFX && SFX.dribble && Match.phase === "PLAYING" && !isFrozen && (nowMs - lastDribSfxMs) > 290) {
            lastDribSfxMs = nowMs;
            SFX.dribble(0.24);
          }
        } else if (!isBounce) {
          p._lastBF = -1;
        }
        const bRad = pt.meterPx * 0.145;
        const finalHy = isBounce ? (py + 1 - bRad * 0.85) : hy;
        heldBall = { x: hx, y: finalHy, gy: py + 1, r: bRad, squash: isBounce };
        if (isHolder) prevHolderHand = { u: (hx - dx) / Math.max(1, dw), v: (finalHy - dy) / Math.max(1, dh) };
        if (p.isUser) userHeldBall = heldBall;
        if (sAnim) {
          if (isPassReceiver) {
            sAnim._rel2U = (hx - dx) / Math.max(1, dw);
            sAnim._rel2V = (finalHy - dy) / Math.max(1, dh);
          } else {
            sAnim._relU = (hx - dx) / Math.max(1, dw);
            sAnim._relV = (finalHy - dy) / Math.max(1, dh);
          }
        }
        if (isBgShooter && Match.bgShotAnim) {
          Match.bgShotAnim._relU = (hx - dx) / Math.max(1, dw);
          Match.bgShotAnim._relV = (finalHy - dy) / Math.max(1, dh);
        }
      }
      if (isPassReceiver && sAnim) {
        const cAnc = (HANDS[animKey] || HANDS.h_dunk)[frame] || [0.68, 0.34];
        const chx = px + facing * (cAnc[0] - 0.5) * drawW;
        const chy = sAnim.isAlleyOop
          ? ((py - jumpLift) + (cAnc[1] - FOOT_R) * drawH * breathSy)
          : (py - drawH * 0.48);
        sAnim._catchU = (chx - dx) / Math.max(1, dw);
        sAnim._catchV = (chy - dy) / Math.max(1, dh);
      }
      if (sAnim && (sAnim.kind === "dreb_rebound" || sAnim.kind === "oreb_putback")) {
        const rAnc = (HANDS[animKey] || HANDS.h_rebound)[frame] || [0.58, 0.16];
        const rhx = px + facing * (rAnc[0] - 0.5) * drawW;
        const rhy = (py - jumpLift) + (rAnc[1] - FOOT_R) * drawH * breathSy;
        if (isRebShooter && uAnim <= 0.15) {
          sAnim._shRelU = (rhx - dx) / Math.max(1, dw);
          sAnim._shRelV = (rhy - dy) / Math.max(1, dh);
        }
        if ((sAnim.kind === "dreb_rebound" && isShotActor)
            || (sAnim.kind === "oreb_putback" && sAnim.made && isShotActor)
            || (sAnim.kind === "oreb_putback" && !sAnim.made && isShotOpp)) {
          sAnim._rebU = (rhx - dx) / Math.max(1, dw);
          sAnim._rebV = (rhy - dy) / Math.max(1, dh);
          sAnim._rebFloorX = effPos.x;
          sAnim._rebFloorY = effPos.y;
        }
      }
      if (livePass && livePass.to === p) {
        livePass.ex = (px - dx) / Math.max(1, dw);
        livePass.ey = (py - drawH * 0.46 - dy) / Math.max(1, dh);
        livePass.eFloorX = effPos.x;
        livePass.eFloorY = effPos.y;
      }
    }

    // Sleek non-overlapping Nameplates
    for (const item of projectedPlayers) {
      const { p, px, py, sc, sprH } = item;
      const isAssistTarget = !!(Match.shotAnim && Match.shotAnim.targetActor === p);
      const showFull = p.isUser || p === Match.ballHolder || p.isRival || isAssistTarget;
      if (!showFull) continue;
      const numTxt = String(p.num ?? "");
      const fz = Math.max(8.5, Math.round(9 * sc));
      const aboveUser = !p.isUser && userPt && Math.abs(px - userPt.px) < 48 && py < userPt.py && (userPt.py - py) < userPt.sprH * 1.4;
      const ny = aboveUser ? (py - sprH * 0.98) : (py + 10);
      ctx.font = `900 ${fz}px "Noto Sans TC", sans-serif`;
      const isEnLoc = !!(global.BTI18n && global.BTI18n.isEn && global.BTI18n.isEn());
      const rawDispName = isEnLoc ? global.BTI18n.translateText(p.name || "") : (p.name || "");
      const dispName = isEnLoc
        ? (rawDispName.includes(" ") ? rawDispName.split(" ").pop() : rawDispName).slice(0, 12)
        : rawDispName.slice(0, 5);
      const tw = Math.min(82, ctx.measureText(dispName).width + 18);
      ctx.fillStyle = p.isUser ? "rgba(17,17,17,0.92)" : (isAssistTarget ? "rgba(6,78,59,0.92)" : "rgba(24,20,18,0.84)");
      ctx.fillRect(px - tw / 2, ny - 6, tw, 12);
      if (p.isUser || isAssistTarget) {
        ctx.strokeStyle = p.isUser ? "#FACC15" : "#4ADE80";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px - tw / 2, ny - 6, tw, 12);
      }
      ctx.fillStyle = p.isUser ? "#FACC15" : (p.team === "HOME" ? "#C81E1E" : "#1D4ED8");
      ctx.beginPath(); ctx.arc(px - tw / 2 + 6, ny, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.isUser ? "#111111" : "#FFFFFF";
      ctx.font = `900 ${Math.max(7.5, fz - 1)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(numTxt, px - tw / 2 + 6, ny + 0.5);
      ctx.fillStyle = p.isUser ? "#FACC15" : "#FAF7F0";
      ctx.font = `900 ${fz}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(dispName, px - tw / 2 + 13.5, ny + 0.5, Math.max(24, tw - 16));
    }

    function drawBallTrail(bx, by, br, rgb) {
      ballTrail.push({ x: bx, y: by });
      if (ballTrail.length > 7) ballTrail.shift();
      if (ballTrail.length < 2) return;
      const col = rgb || "251, 146, 60";
      ctx.save();
      for (let i = 1; i < ballTrail.length; i++) {
        const a = (i / ballTrail.length) * 0.50;
        ctx.strokeStyle = `rgba(${col}, ${a.toFixed(2)})`;
        ctx.lineWidth = br * 1.15 * (i / ballTrail.length);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ballTrail[i - 1].x, ballTrail[i - 1].y);
        ctx.lineTo(ballTrail[i].x, ballTrail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sync mid-air catch / rebound clank / rebound snatch beats BEFORE heldBall branch so they ALWAYS fire on exact frame!
    if (Match.shotAnim && VFX) {
      const _s = Match.shotAnim;
      const _u = clamp01(_s.t / Math.max(0.1, _s.dur));
      const _k = _s.kind || "shot";
      if (_k === "pass" && _s.made) {
        const _pRel = _s.isAlleyOop ? 0.22 : 0.24;
        const _pCatch = _s.isAlleyOop ? 0.54 : 0.46;
        if (!_s._passSfxFired && _u >= _pRel) {
          _s._passSfxFired = true;
          if (SFX && SFX.pass) SFX.pass(_s.isAlleyOop ? 0.62 : 0.55);
        }
        if (!_s._catchSfxFired && _u >= _pCatch) {
          _s._catchSfxFired = true;
          if (SFX && SFX.pass) SFX.pass(_s.isAlleyOop ? 0.72 : 0.62);
          if (_s.isAlleyOop && _s._catchU !== undefined && _s._catchV !== undefined) {
            const cxPx = dx + _s._catchU * dw, cyPx = dy + _s._catchV * dh;
            if (VFX.spawnImpactRing) VFX.spawnImpactRing(cxPx, cyPx, "#FACC15", 22);
            if (VFX.spawnComicSFX) VFX.spawnComicSFX(cxPx - 46, cyPx - 30, "接!!", "#FACC15", "#111827", 0.88);
          }
        }
      } else if (_k === "dreb_rebound" || _k === "oreb_putback") {
        const _isOreb = (_k === "oreb_putback");
        const _rRim = _isOreb ? VFX.RIM_R : VFX.RIM_L;
        const _rimX = dx + _rRim.u * dw, _rimY = dy + _rRim.v * dh;
        const _clankU = _isOreb ? 0.32 : 0.38;
        const _grabU = _isOreb ? (_s.made ? 0.54 : 0.56) : 0.68;
        const _rebX = _s._rebU !== undefined ? (dx + _s._rebU * dw) : (_isOreb ? _rimX - 28 : _rimX + 36);
        const _rebY = _s._rebV !== undefined ? (dy + _s._rebV * dh) : (_rimY + 12);
        if (_u >= _clankU && !_s._clankFired) {
          _s._clankFired = true;
          if (typeof _s.onRimClank === "function") _s.onRimClank();
          if (VFX.flashRim) VFX.flashRim(_isOreb, "#F8FAFC", 0.30);
          VFX.impulseNet(_isOreb, _isOreb ? 0.35 : -0.35, 0.45);
          if (VFX.spawnSparks) VFX.spawnSparks(_rimX, _rimY, 13, "#FDBA74", 1.25);
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(_rimX + (_isOreb ? -18 : 18), _rimY - 16, "鏘!!", "#CBD5E1", "#0F172A", 1.02);
        }
        if (_u >= _grabU && !_s._rebGrabFired) {
          _s._rebGrabFired = true;
          if (SFX && SFX.pass) SFX.pass(0.76);
          if (VFX.spawnImpactRing) VFX.spawnImpactRing(_rebX, _rebY, _isOreb ? (_s.made ? "#FACC15" : "#94A3B8") : "#38BDF8", 24);
          if (VFX.spawnComicSFX) {
            const grabTxt = _isOreb ? (_s.made ? "抓!! OREB!" : "失位...") : "抓!! REB!";
            const grabCol = _isOreb ? (_s.made ? "#FACC15" : "#CBD5E1") : "#38BDF8";
            VFX.spawnComicSFX(_rebX, _rebY - 22, grabTxt, grabCol, "#0F172A", 1.12);
          }
          if (!_isOreb) {
            triggerCelebration(0.95);
            setPlayerMood(_s.actor, "win", 1.15);
            setPlayerMood(_s.oppActor, "sweat", 1.15);
          } else if (!_s.made) {
            setPlayerMood(_s.actor, "sweat", 1.15);
            setPlayerMood(_s.oppActor, "win", 1.0);
          }
        }
      }
    }

    // Basketball: Held -> Live Pass -> Highlight ShotAnim -> Background Live Shot -> Rim Drop
    if (heldBall && VFX) {
      ballTrail.length = 0;
      VFX.drawBall(ctx, IMGS.ball, heldBall.x, heldBall.y, heldBall.gy, heldBall.r, nowS * 4, heldBall.squash);
      if (Match.shotAnim && Match.shotAnim.t >= Match.shotAnim.dur) {
        if (typeof Match.shotAnim.onRimImpact === "function" && !Match.shotAnim._rimImpactFired) {
          Match.shotAnim._rimImpactFired = true;
          Match.shotAnim.onRimImpact();
        }
        commitAnimEndPositions(Match.shotAnim);
        Match.shotAnim = null;
      }
    } else if (livePass && VFX && !Match.shotAnim && !Match.bgShotAnim) {
      const u = clamp01(livePass.t / Math.max(0.08, livePass.dur));
      const sx = dx + livePass.sx * dw, sy = dy + livePass.sy * dh;
      const ex = dx + (livePass.ex !== undefined ? livePass.ex : livePass.sx) * dw;
      const ey = dy + (livePass.ey !== undefined ? livePass.ey : livePass.sy) * dh;
      const pos = evalParabola(sx, sy, ex, ey, dh * 0.045, u);
      const fp = proj(
        livePass.sFloorX + ((livePass.eFloorX !== undefined ? livePass.eFloorX : livePass.sFloorX) - livePass.sFloorX) * u,
        livePass.sFloorY + ((livePass.eFloorY !== undefined ? livePass.eFloorY : livePass.sFloorY) - livePass.sFloorY) * u
      );
      const br = Math.max(5.5, fp.meterPx * 0.145);
      drawBallTrail(pos.x, pos.y, br);
      VFX.drawBall(ctx, IMGS.ball, pos.x, pos.y, fp.y + 1, br, nowS * 14, false);
    } else if (Match.shotAnim && VFX && !heldBall) {
      const s = Match.shotAnim;
      const u = clamp01(s.t / Math.max(0.1, s.dur));
      const k = s.kind || "shot";
      const sp = proj(s.sx, s.sy);
      const ep = proj(s.ex, s.ey);
      const targetRim = (k === "pass" && s.made) ? VFX.RIM_R : (s.ex > 0.5 ? VFX.RIM_R : VFX.RIM_L);
      const br = Math.max(5.5, dh * 0.0105);

      // Pass & Alley-Oop mid-air catch beats!
      const passRelU = s.isAlleyOop ? 0.22 : 0.24;
      const passCatchU = s.isAlleyOop ? 0.54 : 0.46;
      if (k === "pass" && s.made && !s._passSfxFired && u >= passRelU) {
        s._passSfxFired = true;
        if (SFX && SFX.pass) SFX.pass(s.isAlleyOop ? 0.62 : 0.55);
      }
      if (k === "pass" && s.made && !s._catchSfxFired && u >= passCatchU) {
        s._catchSfxFired = true;
        if (SFX && SFX.pass) SFX.pass(s.isAlleyOop ? 0.72 : 0.62);
        if (s.isAlleyOop && s._catchU !== undefined && s._catchV !== undefined) {
          const cxPx = dx + s._catchU * dw, cyPx = dy + s._catchV * dh;
          if (VFX.spawnImpactRing) VFX.spawnImpactRing(cxPx, cyPx, "#FACC15", 22);
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(cxPx - 18, cyPx - 18, "接!!", "#FACC15", "#111827", 1.0);
        }
      }

      // Mid-action contact beats (Block palm slap, Steal claw, Charge whistle, Pass intercept)
      if (!s._contactFired) {
        if (k === "block" && s.blocked && u >= 0.34) {
          s._contactFired = true;
          const cp = proj((s.sx + (s.oppActor ? s.oppActor.x : s.sx)) * 0.5, s.sy);
          const cy = cp.y - cp.meterPx * 1.9;
          if (VFX.spawnClashFX) VFX.spawnClashFX(cp.x, cy, "block");
          if (VFX.spawnSparks) VFX.spawnSparks(cp.x, cy, 12, "#E0F2FE", 1.25);
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(cp.x, cy - 22, "啪!! BLOCK!", "#38BDF8", "#0F172A", 1.14);
          VFX.triggerImpact(7.5, 0.055, 0.24, "rgba(56,189,248,0.45)", 0.07);
          if (SFX && SFX.block) SFX.block();
          setPlayerMood(s.actor, "win", 1.2);
          setPlayerMood(s.oppActor, "sweat", 1.25);
        } else if (k === "steal" && (s.made || s.blocked) && u >= 0.24) {
          s._contactFired = true;
          const cp = proj(s.sx, s.sy);
          const cy = cp.y - cp.meterPx * 1.1;
          if (VFX.spawnClashFX) VFX.spawnClashFX(cp.x, cy, "steal");
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(cp.x, cy - 20, "斷!! STEAL!", "#38BDF8", "#0F172A", 1.08);
          VFX.triggerImpact(4.5, 0.035, 0.18, "rgba(56,189,248,0.38)", 0.04);
          if (SFX && SFX.pass) SFX.pass(0.75);
          setPlayerMood(s.actor, "win", 1.15);
          setPlayerMood(s.oppActor, "sweat", 1.25);
        } else if (k === "charge" && s.blocked && u >= 0.34) {
          s._contactFired = true;
          const cp = proj(s.sx, s.sy);
          const cy = cp.y - cp.meterPx * 1.25;
          if (VFX.spawnClashFX) VFX.spawnClashFX(cp.x, cy, "charge");
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(cp.x, cy - 22, "嗶!! 進攻犯規!", "#FACC15", "#111827", 1.08);
          VFX.triggerImpact(5.5, 0.045, 0.18);
          if (SFX && SFX.whistle) SFX.whistle();
          setPlayerMood(s.actor, "win", 1.2);
          setPlayerMood(s.oppActor, "sweat", 1.25);
        } else if (k === "pass" && s.blocked && !s.made && u >= 0.36) {
          s._contactFired = true;
          const cp = proj((s.sx + s.ex) * 0.5, (s.sy + s.ey) * 0.5);
          const cy = cp.y - cp.meterPx * 1.2;
          if (VFX.spawnClashFX) VFX.spawnClashFX(cp.x, cy, "turnover");
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(cp.x, cy - 18, "✕ 被斷!", "#EF4444", "#111827", 1.08);
          VFX.triggerImpact(4.0, 0.03, 0.14, "rgba(239,68,68,0.35)");
          if (SFX && SFX.clank) SFX.clank();
          setPlayerMood(s.actor, "sweat", 1.25);
          setPlayerMood(s.oppActor, "win", 1.1);
        }
      }

      let startX, startY, endX, endY, flyU, peakAbove, floorPt;
      const isDeflected = Boolean(s.blocked || k === "charge");
      const isRightRim = (k === "pass" && s.made) ? true : (s.ex > 0.5);
      const rimTargetU = s.made ? targetRim.u : (targetRim.u + (isRightRim ? -0.011 : 0.011));
      const rimTargetV = s.made ? targetRim.v : (targetRim.v - 0.005);

      const appF = Number.isFinite(s.approachFrac) ? s.approachFrac : 0;
      const isDunkFinish = (k === "dunk" || (k === "pass" && s.made && s.finishKind === "dunk") || (k === "oreb_putback" && s.made && s.putbackDunk));
      const dunkSlamU = (k === "pass") ? (s.isAlleyOop ? 0.64 : 0.74) : (k === "oreb_putback" ? 0.66 : (appF + (1 - appF) * 0.52));
      let suppressFlightBall = false;

      if (k === "dreb_rebound" || k === "oreb_putback") {
        // True 3-Stage Rebound Physics: Shot -> Rim Clank -> Parabolic Carom -> Mid-Air Snatch (and optional Putback!)
        const isOreb = (k === "oreb_putback");
        const rRim = isOreb ? VFX.RIM_R : VFX.RIM_L;
        const rimX = dx + rRim.u * dw, rimY = dy + rRim.v * dh;
        const clankU = isOreb ? 0.32 : 0.38;
        const grabU = isOreb ? (s.made ? 0.54 : 0.56) : 0.68;
        const shRelU = isOreb ? 0.12 : 0.14;
        const rebTargetX = s._rebU !== undefined ? (dx + s._rebU * dw) : (isOreb ? rimX - 28 : rimX + 36);
        const rebTargetY = s._rebV !== undefined ? (dy + s._rebV * dh) : (rimY + 12);

        if (u >= clankU && !s._clankFired) {
          s._clankFired = true;
          if (typeof s.onRimClank === "function") s.onRimClank();
          if (VFX.flashRim) VFX.flashRim(isOreb, "#F8FAFC", 0.30);
          VFX.impulseNet(isOreb, isOreb ? 0.35 : -0.35, 0.45);
          if (VFX.spawnSparks) VFX.spawnSparks(rimX, rimY, 13, "#FDBA74", 1.25);
          if (VFX.spawnComicSFX) VFX.spawnComicSFX(rimX + (isOreb ? -18 : 18), rimY - 16, "鏘!!", "#CBD5E1", "#0F172A", 1.02);
        }
        if (u >= grabU && !s._rebGrabFired) {
          s._rebGrabFired = true;
          if (SFX && SFX.pass) SFX.pass(0.76);
          if (VFX.spawnImpactRing) VFX.spawnImpactRing(rebTargetX, rebTargetY, isOreb ? (s.made ? "#FACC15" : "#94A3B8") : "#38BDF8", 24);
          if (VFX.spawnComicSFX) {
            const grabTxt = isOreb ? (s.made ? "抓!! OREB!" : "失位...") : "抓!! REB!";
            const grabCol = isOreb ? (s.made ? "#FACC15" : "#CBD5E1") : "#38BDF8";
            VFX.spawnComicSFX(rebTargetX, rebTargetY - 20, grabTxt, grabCol, "#0F172A", 1.12);
          }
          if (!isOreb) {
            triggerCelebration(0.95);
            setPlayerMood(s.actor, "win", 1.15);
            setPlayerMood(s.oppActor, "sweat", 1.15);
          } else if (!s.made) {
            setPlayerMood(s.actor, "sweat", 1.15);
            setPlayerMood(s.oppActor, "win", 1.0);
          }
        }

        if (u < shRelU) {
          suppressFlightBall = true;
        } else if (u < clankU) {
          // Stage 1: Initial shot flying to rim
          flyU = clamp01((u - shRelU) / Math.max(0.05, clankU - shRelU));
          const shPt = proj(Number.isFinite(s.shX0) ? s.shX0 : s.sx, Number.isFinite(s.shY0) ? s.shY0 : s.sy);
          startX = s._shRelU !== undefined ? (dx + s._shRelU * dw) : shPt.x;
          startY = s._shRelV !== undefined ? (dy + s._shRelV * dh) : (shPt.y - shPt.meterPx * 1.6);
          endX = rimX; endY = rimY;
          peakAbove = dh * 0.165;
          floorPt = proj((s.shX0 || s.sx) + ((isOreb ? 0.91 : 0.09) - (s.shX0 || s.sx)) * flyU, (s.shY0 || s.sy) + (0.44 - (s.shY0 || s.sy)) * flyU);
        } else if (u < grabU) {
          // Stage 2: Realistic rim carom bouncing off rim into rebounder's mid-air hands!
          flyU = clamp01((u - clankU) / Math.max(0.05, grabU - clankU));
          startX = rimX; startY = rimY;
          endX = rebTargetX; endY = rebTargetY;
          peakAbove = isOreb ? dh * 0.095 : dh * 0.115;
          const rfX = Number.isFinite(s._rebFloorX) ? s._rebFloorX : (isOreb ? 0.86 : 0.16);
          const rfY = Number.isFinite(s._rebFloorY) ? s._rebFloorY : 0.455;
          floorPt = proj((isOreb ? 0.91 : 0.09) + (rfX - (isOreb ? 0.91 : 0.09)) * flyU, 0.44 + (rfY - 0.44) * flyU);
        } else if (isOreb && s.made && !s.putbackDunk && u >= 0.60 && u < 0.82) {
          // Stage 3b: Tip-in / Putback Layup soft arc into rim!
          flyU = clamp01((u - 0.60) / 0.22);
          startX = rebTargetX; startY = rebTargetY;
          endX = rimX; endY = rimY;
          peakAbove = dh * 0.055;
          floorPt = proj(0.87 + 0.04 * flyU, 0.445);
        } else {
          // Ball is either held in hands (DREB secured / OREB mid-air dunk carry / Boxed-out opponent secured) or already slammed through!
          endX = rimX; endY = rimY;
          suppressFlightBall = true;
        }
      } else if (k === "pass" && s.made && s.targetActor) {
        const rel2T = s.isAlleyOop ? 0.64 : (s.finishKind === "dunk" ? 0.74 : (s.finishKind === "layup" ? 0.72 : 0.68));
        if (u < passCatchU) {
          flyU = clamp01((u - passRelU) / Math.max(0.06, passCatchU - passRelU));
          startX = s._relU !== undefined ? (dx + s._relU * dw) : sp.x;
          startY = s._relV !== undefined ? (dy + s._relV * dh) : (sp.y - sp.meterPx * 1.4);
          endX = s._catchU !== undefined ? (dx + s._catchU * dw) : ep.x;
          endY = s._catchV !== undefined ? (dy + s._catchV * dh) : (ep.y - sp.meterPx * 1.3);
          // True Alley-Oop high lob arc soaring above the rim!
          peakAbove = s.isAlleyOop ? dh * 0.235 : (s.finishKind === "dunk" ? dh * 0.10 : dh * 0.048);
          const cx = Number.isFinite(s.catchX) ? s.catchX : s.ex;
          const cy = Number.isFinite(s.catchY) ? s.catchY : s.ey;
          floorPt = proj(s.sx + (cx - s.sx) * flyU, s.sy + (cy - s.sy) * flyU);
        } else {
          flyU = clamp01((u - rel2T) / Math.max(0.08, 1 - rel2T));
          startX = s._rel2U !== undefined ? (dx + s._rel2U * dw) : ep.x;
          startY = s._rel2V !== undefined ? (dy + s._rel2V * dh) : (ep.y - sp.meterPx * 1.6);
          endX = dx + VFX.RIM_R.u * dw;
          endY = dy + VFX.RIM_R.v * dh;
          peakAbove = s.finishKind === "dunk" ? dh * 0.01 : (s.finishKind === "layup" ? dh * 0.075 : dh * 0.175);
          const relFloor = getAnimCourtPos(s.targetActor, s, rel2T);
          floorPt = proj(relFloor.x + (0.91 - relFloor.x) * flyU, relFloor.y + (0.44 - relFloor.y) * flyU);
        }
      } else {
        const relBase = (k === "dunk") ? 0.52 : (k === "layup" ? 0.52 : (k === "steal" && s.made ? 0.68 : (s.blocked ? 0.34 : 0.38)));
        const relT = appF + (1 - appF) * relBase;
        flyU = clamp01((u - relT) / Math.max(0.08, 1 - relT));
        startX = s._relU !== undefined ? (dx + s._relU * dw) : sp.x;
        startY = s._relV !== undefined ? (dy + s._relV * dh) : (sp.y - sp.meterPx * 1.7);
        endX = isDeflected ? ep.x : (dx + rimTargetU * dw);
        endY = isDeflected ? (ep.y - sp.meterPx * 0.55) : (dy + rimTargetV * dh);
        peakAbove = isDeflected ? dh * 0.07 : (k === "dunk" ? dh * 0.01 : (k === "layup" || (k === "steal" && s.made) ? dh * 0.075 : dh * 0.175));
        const launchX = Number.isFinite(s.takeoffX) ? s.takeoffX : s.sx;
        const launchY = Number.isFinite(s.takeoffY) ? s.takeoffY : s.sy;
        const endFloorX = isDeflected ? s.ex : (s.ex > 0.5 ? 0.91 : 0.09);
        const endFloorY = isDeflected ? s.ey : 0.44;
        floorPt = proj(launchX + (endFloorX - launchX) * flyU, launchY + (endFloorY - launchY) * flyU);
      }

      // Draw in-flight ball ONLY when actively airborne (not held in hands, not already slammed through net!)
      if (!suppressFlightBall && !s._rimVfxFired && (!isDunkFinish || u < dunkSlamU)) {
        const bPos = evalParabola(startX, startY, endX, endY, peakAbove, flyU);
        const trailRGB = isDeflected
          ? (s.made === false && k === "pass" ? "239, 68, 68" : "125, 211, 252")
          : (s.isAlleyOop && u < passCatchU ? "250, 204, 21"
            : (s.made
              ? (isRightRim ? ((Match.isZone || Match.makeStreak >= 2 || isDunkFinish || s.pts === 3) ? "250, 204, 21" : "251, 146, 60") : "244, 63, 94")
              : "148, 163, 184"));
        drawBallTrail(bPos.x, bPos.y, br, trailRGB);
        VFX.drawBall(ctx, IMGS.ball, bPos.x, bPos.y, floorPt.y + 1, br, nowS * 14, false);
      }

      // Trigger rim impact IMMEDIATELY at Frame 4 for dunks (u >= dunkSlamU), at u >= 0.82 for OREB putback layup, or at s.t >= s.dur!
      // For pure defensive rebound (dreb_rebound) or failed OREB (boxed out), rim clank & rebound snatch ALREADY played in Stage 2/3!
      const isRebOnlyNoSecondRim = (k === "dreb_rebound" || (k === "oreb_putback" && !s.made));
      const isOrebPutbackLayupHit = (k === "oreb_putback" && s.made && !s.putbackDunk && u >= 0.82);
      const shouldFireRim = !s._rimVfxFired && !isRebOnlyNoSecondRim && ((isDunkFinish && u >= dunkSlamU) || isOrebPutbackLayupHit || s.t >= s.dur);
      if (shouldFireRim) {
        s._rimVfxFired = true;
        // EXACT RIM-CONTACT SYNCHRONIZATION: Commit deferred score + play synced swish/dunk/clank SFX right now!
        if (typeof s.onRimImpact === "function" && !s._rimImpactFired) {
          s._rimImpactFired = true;
          s.onRimImpact();
        }
        if (!isDeflected) {
          if (s.made) {
            const rimCol = isRightRim ? "#FACC15" : "#EF4444";
            if (VFX.flashRim) VFX.flashRim(isRightRim, rimCol, 0.48);
            VFX.impulseNet(isRightRim, isRightRim ? 1.45 : -1.45, isDunkFinish ? 5.6 : 3.4);
            if (VFX.spawnClashFX) VFX.spawnClashFX(endX, endY + 8, "swish");
            if (VFX.spawnSparks) VFX.spawnSparks(endX, endY, isDunkFinish ? 16 : 9, isRightRim ? "#FDE047" : "#FDA4AF", 1.0);
            const ptsNum = s.pts || (s.zone === "THREE" ? 3 : 2);
            let sfxTxt;
            if (isRightRim) {
              sfxTxt = s.and1 ? (isDunkFinish ? "轟!! 2+1!" : "唰!! 2+1!")
                : (k === "oreb_putback" ? (s.putbackDunk ? "補扣!! +2" : "補籃!! +2")
                : (isDunkFinish ? (k === "pass" ? `空接暴扣!! +${ptsNum}` : `轟!! DUNK +${ptsNum}`)
                : (k === "pass" ? `妙傳!! +${ptsNum}`
                : (ptsNum === 3 ? "唰!! 3PT +3" : `唰!! +${ptsNum}`))));
            } else {
              sfxTxt = ptsNum === 3 ? "失分 -3" : "失分 -2";
            }
            if (VFX.spawnComicSFX) {
              VFX.spawnComicSFX(
                endX + (isRightRim ? -22 : 22), endY - 14, sfxTxt,
                isRightRim ? "#FACC15" : "#F87171",
                isRightRim ? "#111827" : "#1E1B4B",
                (isDunkFinish || s.and1 || ptsNum === 3) ? 1.22 : 1.08
              );
            }
            if (isDunkFinish && isRightRim) VFX.triggerImpact(9.5, 0.06, 0.30, null, 0.11);
            else if (ptsNum === 3 && isRightRim) VFX.triggerImpact(3.5, 0.025, 0.18, null, 0.06);
            dropBall = {
              x: endX, y: endY,
              gy: dy + dh * 0.6145,
              vx: isRightRim ? -12 : 12,
              vy: isDunkFinish ? 245 : 125,
              r: br, life: 0.95
            };
            if (isRightRim) {
              if ((s.actor && s.actor.isUser) || (s.targetActor && s.targetActor.isUser)) triggerCelebration(1.15);
              setPlayerMood(s.actor, "win", 1.25);
              setPlayerMood(s.targetActor, "win", 1.25);
              setPlayerMood(s.oppActor, "sweat", 1.25);
            } else {
              setPlayerMood(s.actor, "win", 1.1);
              setPlayerMood(s.defActor || Match.userPlayer, "sweat", 1.3);
            }
          } else {
            if (VFX.flashRim) VFX.flashRim(isRightRim, "#F8FAFC", 0.28);
            VFX.impulseNet(isRightRim, isRightRim ? 0.25 : -0.25, 0.35);
            if (VFX.spawnSparks) VFX.spawnSparks(endX, endY, 14, "#FDBA74", 1.3);
            const isDefWin = (!isRightRim) && (k === "contest" || k === "rebound");
            const missTxt = isDunkFinish ? "框!! 扣飛!"
              : (k === "contest" ? "鏘!! 守住!"
              : (k === "rebound" ? (isRightRim ? "失位..." : "抓!! REB!") : "鏘!! 打鐵"));
            if (VFX.spawnComicSFX) {
              VFX.spawnComicSFX(
                endX + (isRightRim ? -20 : 20), endY - 14, missTxt,
                isDefWin ? "#38BDF8" : "#CBD5E1", "#0F172A", 1.06
              );
            }
            dropBall = {
              x: endX, y: endY,
              gy: dy + dh * 0.6145,
              vx: isRightRim ? -168 : 168,
              vy: -210,
              r: br, life: 1.05
            };
            if (isDefWin) {
              if ((s.defActor && s.defActor.isUser) || (s.actor && s.actor.isUser)) triggerCelebration(0.95);
              setPlayerMood(s.defActor || s.actor, "win", 1.15);
              setPlayerMood(k === "contest" ? s.actor : s.oppActor, "sweat", 1.2);
            } else {
              setPlayerMood(s.actor, "sweat", 1.25);
              setPlayerMood(s.oppActor, "win", 1.0);
            }
          }
        } else {
          dropBall = {
            x: endX, y: endY,
            gy: floorPt.y + 1,
            vx: (s.ex >= s.sx ? 1 : -1) * 115,
            vy: -95,
            r: br, life: 0.75
          };
          if (s.actor && s.actor.isUser && k !== "pass") triggerCelebration(1.0);
        }
        VFX.spawnImpactRing(endX, endY, isDeflected ? "#38BDF8" : (s.made ? (isRightRim ? "#FACC15" : "#EF4444") : "#FDBA74"), s.made ? (isDunkFinish ? 48 : 36) : 26);
        ballTrail.length = 0;
      }
      if (s.t >= s.dur) {
        commitAnimEndPositions(s);
        Match.shotAnim = null;
        ballTrail.length = 0;
      }
    } else if (Match.bgShotAnim && VFX) {
      // Lightweight Live Background Play shot arc during normal 5v5 simulation
      const bs = Match.bgShotAnim;
      const bu = clamp01(bs.t / Math.max(0.1, bs.dur));
      const flyU = clamp01((bu - 0.36) / 0.64);
      const isRightRim = bs.ex > 0.5;
      const targetRim = isRightRim ? VFX.RIM_R : VFX.RIM_L;
      const sp = proj(bs.sx, bs.sy);
      const startX = bs._relU !== undefined ? (dx + bs._relU * dw) : sp.x;
      const startY = bs._relV !== undefined ? (dy + bs._relV * dh) : (sp.y - sp.meterPx * 1.6);
      const endX = dx + (bs.made ? targetRim.u : (targetRim.u + (isRightRim ? -0.010 : 0.010))) * dw;
      const endY = dy + (bs.made ? targetRim.v : (targetRim.v - 0.004)) * dh;
      const peakAbove = bs.kind === "layup" ? dh * 0.07 : dh * 0.16;
      const floorPt = proj(bs.sx + ((isRightRim ? 0.91 : 0.09) - bs.sx) * flyU, bs.sy + (0.44 - bs.sy) * flyU);
      const bPos = evalParabola(startX, startY, endX, endY, peakAbove, flyU);
      const br = Math.max(5.2, dh * 0.010);
      drawBallTrail(bPos.x, bPos.y, br, bs.made ? (isRightRim ? "251, 146, 60" : "244, 63, 94") : "148, 163, 184");
      VFX.drawBall(ctx, IMGS.ball, bPos.x, bPos.y, floorPt.y + 1, br, nowS * 12, false);
      if (bs.t >= bs.dur) {
        if (bs.made) {
          VFX.impulseNet(isRightRim, isRightRim ? 1.1 : -1.1, 2.5);
          if (VFX.flashRim) VFX.flashRim(isRightRim, isRightRim ? "#FACC15" : "#EF4444", 0.30);
          if (SFX && SFX.swishQuiet) SFX.swishQuiet(isRightRim ? 0.36 : 0.24);
          dropBall = { x: endX, y: endY, gy: dy + dh * 0.6145, vx: isRightRim ? -10 : 10, vy: 115, r: br, life: 0.65 };
        } else {
          VFX.impulseNet(isRightRim, isRightRim ? 0.2 : -0.2, 0.3);
          if (SFX && SFX.clankQuiet) SFX.clankQuiet(0.24);
          dropBall = { x: endX, y: endY, gy: dy + dh * 0.6145, vx: isRightRim ? -135 : 135, vy: -170, r: br, life: 0.72 };
        }
        Match.bgShotAnim = null;
        ballTrail.length = 0;
      }
    }
    if (dropBall && VFX) {
      const db = dropBall;
      db.life -= stepDt;
      const inNet = (db.y - (dy + dh * 0.4089)) < dh * 0.055;
      db.vy += (inNet ? 280 : 680) * stepDt;
      db.x += db.vx * stepDt; db.y += db.vy * stepDt;
      if (db.y >= db.gy) {
        db.y = db.gy;
        if (Math.abs(db.vy) > 65) { db.vy = -db.vy * 0.56; db.vx *= 0.85; VFX.spawnBounceRing(db.x, db.gy); }
        else { db.vy = 0; db.vx *= 0.88; }
      }
      VFX.drawBall(ctx, IMGS.ball, db.x, db.y, db.gy, db.r, nowS * 6, db.y >= db.gy - 1);
      if (db.life <= 0) dropBall = null;
    }

    if (!Match.shotAnim && !Match.bgShotAnim && Match.ballHolder) {
      const bLerp = 1 - Math.pow(1 - 0.25, Math.min(2.5, stepDt * 60));
      Match.ball.x += (Match.ballHolder.x - Match.ball.x) * bLerp;
      Match.ball.y += (Match.ballHolder.y - Match.ball.y) * bLerp;
    }

    if (VFX) {
      VFX.drawNetLayer(ctx, VFX.state.netR, dx, dy, dw, dh, "front");
      VFX.drawNetLayer(ctx, VFX.state.netL, dx, dy, dw, dh, "front");
    }

    // Cinematic Time-Freeze Protagonist Spotlight Highlight + Live 2PT/3PT Zone Pill
    if (focusAlpha > 0.02 && userHeroDraw) {
      const uh = userHeroDraw;
      const spotX = uh.px;
      const spotY = uh.py - uh.drawH * 0.42 - uh.jumpLift;
      const spotR = Math.max(66, uh.drawH * 0.72);

      ctx.save();
      const dimGrad = ctx.createRadialGradient(spotX, spotY, spotR * 0.48, spotX, spotY, Math.max(w, h) * 0.85);
      dimGrad.addColorStop(0, "rgba(6, 9, 18, 0)");
      dimGrad.addColorStop(0.42, `rgba(6, 9, 18, ${(0.42 * focusAlpha).toFixed(3)})`);
      dimGrad.addColorStop(1, `rgba(4, 7, 15, ${(0.72 * focusAlpha).toFixed(3)})`);
      ctx.fillStyle = dimGrad;
      ctx.fillRect(0, 0, w, h);

      const beamTopX = spotX - w * 0.08;
      const beamGrad = ctx.createLinearGradient(beamTopX, 0, spotX, uh.py + 16);
      beamGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.22 * focusAlpha).toFixed(3)})`);
      beamGrad.addColorStop(0.65, `rgba(254, 240, 138, ${(0.10 * focusAlpha).toFixed(3)})`);
      beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(beamTopX - spotR * 0.45, 0);
      ctx.lineTo(beamTopX + spotR * 0.45, 0);
      ctx.lineTo(spotX + spotR * 0.95, uh.py + 16);
      ctx.lineTo(spotX - spotR * 0.95, uh.py + 16);
      ctx.closePath();
      ctx.fill();

      const haloGrad = ctx.createRadialGradient(uh.px, uh.py + 1, 2, uh.px, uh.py + 1, uh.drawW * 0.42);
      haloGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.36 * focusAlpha).toFixed(3)})`);
      haloGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.ellipse(uh.px, uh.py + 1, uh.drawW * 0.42, uh.drawW * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(253, 224, 71, ${((0.68 + pulse * 0.30) * focusAlpha).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(uh.px, uh.py + 1, uh.drawW * (0.28 + pulse * 0.03), uh.drawW * (0.095 + pulse * 0.01), 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isReady(uh.animKey)) {
        ctx.save();
        ctx.shadowColor = "rgba(253, 224, 71, 0.55)";
        ctx.shadowBlur = 14 * focusAlpha;
        drawPlayerSprite(ctx, uh.animKey, uh.frame, uh.px, uh.py, uh.jumpLift, uh.facing, uh.breathSy, uh.drawW, uh.drawH, uh.headIdx, 1.0);
        ctx.restore();
      }
      if (userHeldBall && VFX) {
        VFX.drawBall(ctx, IMGS.ball, userHeldBall.x, userHeldBall.y, userHeldBall.gy, userHeldBall.r, 0, userHeldBall.squash);
      }
      {
        const uName = uh.p.name || "主角";
        const uNum = String(uh.p.num ?? "10");
        const uFz = Math.max(9, Math.round(9.5 * uh.sc));
        ctx.font = `900 ${uFz}px "Noto Sans TC", sans-serif`;
        const uTw = Math.min(76, ctx.measureText(uName).width + 20);
        const uNy = Math.min(h - 24, uh.py + 12);
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(uh.px - uTw / 2, uNy - 7, uTw, 14, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FACC15";
        ctx.beginPath(); ctx.arc(uh.px - uTw / 2 + 7, uNy, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111111";
        ctx.font = `900 ${Math.max(7.5, uFz - 1)}px sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(uNum, uh.px - uTw / 2 + 7, uNy + 0.5);
        ctx.fillStyle = "#FACC15";
        ctx.font = `900 ${uFz}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(uName, uh.px - uTw / 2 + 15, uNy + 0.5, uTw - 17);

        // Tactical 3PT / 2PT / PAINT floor zone pill on Offense!
        const isOffFocus = (Match.activeScenario && Match.activeScenario.side === "OFFENSE") || (Match.selectedAction && Match.selectedAction.side === "OFFENSE");
        if (isOffFocus && VFX && VFX.drawZonePill && focusAlpha > 0.45) {
          const curZ = getCourtZone(uh.p.x, uh.p.y, true);
          const zTxt = curZ === "THREE" ? "3PT 外線" : (curZ === "PAINT" ? "2PT 禁區" : "2PT 中投");
          VFX.drawZonePill(ctx, uh.px, Math.min(h - 34, uh.py + 5), zTxt, curZ === "THREE");
        }
      }

      // Top-left freeze text removed per player feedback for cleaner court view
      ctx.restore();
    }

    if (QTE) QTE.drawOnCourtQTE(ctx, Match, proj, dx, dy, dw, dh, w, h);
    if (VFX) VFX.stepAndDrawAirFX(ctx, stepDt, w, h, Boolean(Match.isZone), nowS);
    ctx.restore();

    const ch = h * 0.79;
    if (Match.userPlayer && !Match.userPlayer.onFloor && Match.phase === "PLAYING") {
      ctx.fillStyle = "rgba(17,17,17,0.82)";
      ctx.fillRect(0, h * 0.41, w, h * 0.18);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      drawFittedText(ctx, `⏩ 板凳 7x 快進 · ${Match.benchReason} (體力 ${Math.round(Match.userPlayer.stamina)}%)`, w / 2, h / 2, w * 0.92, 900, Math.max(12, ch * 0.068), "#FACC15");
    }
    if (Match.isGrit) {
      const gp = 0.5 + 0.5 * Math.sin(nowMs * 0.006);
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(0.72, `rgba(127,29,29,${(0.14 + gp * 0.08).toFixed(3)})`);
      vg.addColorStop(1, `rgba(127,29,29,${(0.28 + gp * 0.12).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  global.MatchV3Director = {
    ASSET_URLS, IMGS, HANDS, HEAD_ANCHORS, CourtGeo,
    isReady, buildTeamNativeRoleMap,
    triggerCelebration, renderCourt,
    getLoadedSummary: () => ({
      totalSheets: Object.keys(ASSET_URLS).length - 3,
      readyCount: Object.keys(ASSET_URLS).filter(isReady).length,
      totalAssets: Object.keys(ASSET_URLS).length
    })
  };
})(window);
