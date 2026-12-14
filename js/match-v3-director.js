/* Basketball Time v3.0.7 — 18-Sheet (144-Frame) Real-Court Broadcast Director */
(function (global) {
  "use strict";

  const VER = "?v=20261214v308";
  const ASSET_URLS = {
    court:       "assets/v30/court_v30_bare_rims.webp",
    ball:        "assets/v30/anime_ball.webp",
    // Home #10 (11 sheets x 8 frames = 88 frames)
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
    // Away #7 (7 sheets x 8 frames = 56 frames -> Total 18 sheets = 144 frames!)
    a_cont:      "assets/v30/away_contest_8x1.webp",
    a_slide:     "assets/v30/away_run_slide_8x1.webp",
    a_shot:      "assets/v30/away_shot_8x1.webp",
    a_dribble:   "assets/v30/away_dribble_8x1.webp",
    a_pass:      "assets/v30/away_pass_8x1.webp",
    a_layup:     "assets/v30/away_layup_8x1.webp",
    a_rebound:   "assets/v30/away_rebound_8x1.webp"
  };

  const IMGS = {};
  Object.entries(ASSET_URLS).forEach(([k, u]) => {
    const im = new Image();
    im.src = u + VER;
    IMGS[k] = im;
  });
  const isReady = k => IMGS[k] && IMGS[k].complete && IMGS[k].naturalWidth > 0;

  // Pixel-audited per-frame hand anchors (280x336 frame, foot baseline v = 326/336)
  const HANDS = {
    h_shot:      [[0.64,0.60],[0.70,0.52],[0.71,0.34],[0.66,0.29],[0.72,0.14],[0.73,0.18],[0.65,0.58],[0.64,0.60]],
    h_pass:      [[0.65,0.54],[0.61,0.55],[0.76,0.46],[0.83,0.40],[0.85,0.44],[0.84,0.44],[0.68,0.55],[0.63,0.59]],
    h_layup:     [[0.71,0.52],[0.72,0.51],[0.73,0.48],[0.72,0.42],[0.75,0.25],[0.77,0.16],[0.74,0.33],[0.66,0.56]],
    h_dunk:      [[0.74,0.56],[0.58,0.67],[0.82,0.24],[0.78,0.22],[0.86,0.38],[0.76,0.56],[0.62,0.56],[0.60,0.58]],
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
    a_slide:     [[0.66,0.58],[0.66,0.74],[0.66,0.91],[0.66,0.64],[0.50,0.56],[0.50,0.56],[0.66,0.91],[0.66,0.62]]
  };

  const FOOT_R = 326 / 336;
  const POS_ACCENT = { PG: "#38bdf8", SG: "#facc15", SF: "#f472b6", PF: "#fb923c", C: "#a78bfa" };
  let dropBall = null;
  let celebrateT = 0;
  let focusAlpha = 0;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(t) { const x = 1 - clamp01(t); return 1 - x * x * x; }

  function triggerCelebration(sec) {
    celebrateT = Math.max(celebrateT, sec || 1.15);
  }

  function renderCourt(ctx, w, h, dt, Match, activeLineup, drawFittedText) {
    const VFX = global.MatchV3VFX;
    const QTE = global.MatchV3QTE;
    const rawStep = Math.min(0.05, dt || 0.016);

    if (VFX && VFX.state.hitstop > 0) {
      VFX.state.hitstop = Math.max(0, VFX.state.hitstop - rawStep);
      return;
    }
    const stepDt = rawStep;
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - stepDt);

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
    const isFrozen = (isBullet || isQte);
    const worldDt = isFrozen ? 0 : stepDt;

    const targetFocus = isFrozen ? 1.0 : 0.0;
    focusAlpha += (targetFocus - focusAlpha) * Math.min(1, stepDt * (isFrozen ? 7.5 : 8.5));

    const targetZoom = isQte ? 1.78 : (isBullet ? 1.56 : 1.06);
    if (typeof Match._camZoom !== "number" || !Number.isFinite(Match._camZoom)) Match._camZoom = 1.06;
    Match._camZoom += (targetZoom - Match._camZoom) * Math.min(1, stepDt * 6.5);

    const baseDh = h * Match._camZoom;
    const dw = Math.max(w * Match._camZoom, baseDh * imgR);
    const dh = dw / imgR;
    const maxPanX = Math.max(0, dw - w);
    const maxPanY = Math.max(0, dh - h);

    let focusNx = 0.5, focusNy = 0.56;
    if (Match.shotAnim) {
      const s = Match.shotAnim;
      const u = clamp01(s.t / Math.max(0.1, s.dur));
      if (s.kind === "pass" && s.made && s.targetActor && u < 0.45) {
        focusNx = Math.max(0.08, Math.min(0.92, (s.sx + s.targetActor.x) * 0.5));
      } else if (s.blocked && (s.kind === "steal" || s.kind === "charge" || s.kind === "block")) {
        focusNx = Math.max(0.08, Math.min(0.92, s.sx));
      } else {
        focusNx = s.ex > 0.5 ? 0.92 : 0.08;
      }
      focusNy = 0.52;
    } else if (isFrozen && Match.userPlayer) {
      const u = Match.userPlayer;
      const depth = Math.max(0.03, Math.min(0.97, u.y));
      const leftU = 0.165 + depth * (-0.380);
      const rightU = 0.835 + depth * (0.380);
      const userU = leftU + Math.max(0.02, Math.min(0.98, u.x)) * (rightU - leftU);
      const userV = 0.4578 + depth * (0.9400 - 0.4578) - 0.075;
      focusNx = maxPanX > 1 ? Math.max(0, Math.min(1, (userU * dw - w * 0.5) / maxPanX)) : 0.5;
      focusNy = maxPanY > 1 ? Math.max(0, Math.min(1, (userV * dh - h * 0.54) / maxPanY)) : 0.56;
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
    const panLerp = 1 - Math.pow(1 - (isFrozen ? 0.14 : 0.09), Math.min(2.5, stepDt * 60));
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

    // Back half of Verlet nets (drawn BEHIND ball so swish passes INSIDE net!)
    if (VFX) {
      VFX.stepNet(VFX.state.netR, worldDt);
      VFX.stepNet(VFX.state.netL, worldDt);
      VFX.drawNetLayer(ctx, VFX.state.netR, dx, dy, dw, dh, "back");
      VFX.drawNetLayer(ctx, VFX.state.netL, dx, dy, dw, dh, "back");
    }

    // Calibrated 1-point perspective projection (court_v30_bare_rims.webp 1600x900)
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
      else if (Match.activeScenario.arrow === "USER_TO_RIM") { pA = proj(u.x, u.y); pB = proj(0.94, 0.33); }
      else if (bh) { pA = proj(bh.x, bh.y); pB = proj(0.06, 0.33); }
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

    const activePlayers = [...activeLineup(Match.homeTeam), ...activeLineup(Match.awayTeam)];
    if (!isFrozen) {
      const pLerp = 1 - Math.pow(1 - 0.14, Math.min(2.5, worldDt * 60));
      for (const p of activePlayers) {
        const prevX = p.x, prevY = p.y;
        const tx = Number.isFinite(p.tx) ? p.tx : p.x;
        const ty = Number.isFinite(p.ty) ? p.ty : p.y;
        p.x += (tx - p.x) * pLerp;
        p.y += (ty - p.y) * pLerp;
        const ivx = (p.x - prevX) / Math.max(worldDt, 0.008);
        const ivy = (p.y - prevY) / Math.max(worldDt, 0.008);
        p._vx = (p._vx || 0) + (ivx - (p._vx || 0)) * Math.min(1, worldDt * 12);
        p._vy = (p._vy || 0) + (ivy - (p._vy || 0)) * Math.min(1, worldDt * 12);
        p._spd = Math.hypot(p._vx, p._vy);
        if (!p._moving && p._spd > 0.032) p._moving = true;
        if (p._moving && p._spd < 0.014) p._moving = false;
      }
    }
    activePlayers.sort((a, b) => a.y - b.y);

    let closestDef = null, closestDist = 99;
    if (Match.userPlayer) {
      for (const p of activeLineup(Match.awayTeam)) {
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
    let heldBall = null;

    // Precompute dynamic animated positions for active shotAnim participants (rim-drives, fastbreaks, 2-stage assists!)
    function getAnimCourtPos(p, s, u) {
      let ax = p.x, ay = p.y;
      const k = s.kind || "shot";
      const toRight = (s.ex > 0.5);
      if (s.actor === p) {
        if (k === "dunk") {
          const rimTakeoffX = toRight ? 0.875 : 0.125;
          const rimLandX = toRight ? 0.915 : 0.085;
          const rimY = 0.44;
          if (u < 0.58) {
            const e = easeOutCubic(u / 0.58);
            ax = s.sx + (rimTakeoffX - s.sx) * e;
            ay = s.sy + (rimY - s.sy) * e;
          } else {
            const e = clamp01((u - 0.58) / 0.42);
            ax = rimTakeoffX + (rimLandX - rimTakeoffX) * e;
            ay = rimY;
          }
        } else if (k === "layup") {
          const rimTakeoffX = toRight ? 0.845 : 0.155;
          const rimY = 0.46;
          const e = easeOutCubic(Math.min(1, u / 0.54));
          ax = s.sx + (rimTakeoffX - s.sx) * e;
          ay = s.sy + (rimY - s.sy) * e;
        } else if (k === "steal" && s.made) {
          // Stage 1: swipe steal -> Stage 2: fastbreak drive to right rim!
          if (u > 0.34) {
            const e = easeOutCubic((u - 0.34) / 0.56);
            ax = s.sx + (0.855 - s.sx) * e;
            ay = s.sy + (0.46 - s.sy) * e;
          }
        } else if (k === "shot" && s.zone === "MID") {
          const midX = toRight ? Math.max(0.755, Math.min(0.815, s.sx + 0.09)) : Math.min(0.245, Math.max(0.185, s.sx - 0.09));
          const midY = s.sy < 0.28 ? 0.31 : (s.sy > 0.72 ? 0.69 : s.sy);
          const e = easeOutCubic(Math.min(1, u / 0.38));
          ax = s.sx + (midX - s.sx) * e;
          ay = s.sy + (midY - s.sy) * e;
        } else if (k === "shot" && s.zone === "THREE") {
          const inCorner = (s.sy <= 0.16 || s.sy >= 0.84);
          if (!inCorner && toRight && s.sx > 0.69) {
            const e = easeOutCubic(Math.min(1, u / 0.34));
            ax = s.sx + (0.665 - s.sx) * e;
          }
        } else if (k === "rebound") {
          const rebX = toRight ? 0.855 : 0.145;
          const e = easeOutCubic(Math.min(1, u / 0.45));
          ax = s.sx + (rebX - s.sx) * e;
          ay = s.sy + (0.46 - s.sy) * e;
        }
      } else if (s.targetActor === p && k === "pass" && s.made) {
        // Teammate catches pass at u=0.44, drives slightly if layup
        if (s.finishKind === "layup" && u > 0.44) {
          const e = easeOutCubic((u - 0.44) / 0.46);
          ax = p.x + (0.855 - p.x) * e;
          ay = p.y + (0.46 - p.y) * e;
        }
      } else if ((s.oppActor === p || s.defActor === p) && k === "charge") {
        // Rival drives into defender then recoils backward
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
      return { x: ax, y: ay };
    }

    for (const p of activePlayers) {
      const sAnim = Match.shotAnim;
      const uAnim = sAnim ? clamp01(sAnim.t / Math.max(0.1, sAnim.dur)) : 0;
      const effPos = sAnim ? getAnimCourtPos(p, sAnim, uAnim) : { x: p.x, y: p.y };
      const pt = proj(effPos.x, effPos.y);
      const px = pt.x, py = pt.y, sc = pt.sc;
      const hScale = p.heightCm
        ? Math.max(0.92, Math.min(1.12, 0.93 + ((p.heightCm - 175) / 30) * 0.17))
        : (p.pos === "C" ? 1.10 : (p.pos === "PF" ? 1.05 : (p.pos === "PG" ? 0.94 : 1.0)));
      const drawH = pt.meterPx * 2.688 * 1.08 * hScale;
      const drawW = drawH * (280 / 336);

      const isHome = p.team === "HOME";
      const isHolder = (Match.ballHolder === p);
      const isShotActor = !!(sAnim && (sAnim.actor === p || (isHolder && !sAnim.actor)));
      const isPassReceiver = !!(sAnim && sAnim.kind === "pass" && sAnim.made && sAnim.targetActor === p);
      const isShotOpp = !!(sAnim && (sAnim.oppActor === p || sAnim.defActor === p));
      const isTeamOffense = (isHome && homeHasBall) || (!isHome && !homeHasBall);

      let animKey = isHome ? (isTeamOffense ? "h_run" : "h_def_slide") : "a_slide";
      let frame = 0;
      let facing = (p._facing !== undefined) ? p._facing : (isHome ? 1 : -1);
      let jumpLift = 0;

      if ((isShotActor || isShotOpp || isPassReceiver) && sAnim) {
        const s = sAnim;
        const u = uAnim;
        const k = s.kind || "shot";
        if (isPassReceiver) {
          // 2-Stage Assist Receiver: waits for pass (u < 0.44), then rises into h_shot / h_layup!
          if (u < 0.44) {
            animKey = "h_run";
            frame = 0;
            facing = (s.sx >= effPos.x) ? 1 : -1;
          } else {
            const su = clamp01((u - 0.44) / 0.56);
            animKey = (s.finishKind === "layup") ? "h_layup" : "h_shot";
            frame = Math.min(7, Math.floor(su * 8));
            facing = 1;
            if (animKey === "h_shot") {
              jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.72) : 0;
            } else {
              jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.8) / 4.5) * Math.PI) * (pt.meterPx * 1.05) : 0;
            }
          }
        } else if (isShotActor) {
          if (isHome) {
            if (k === "dunk") {
              animKey = "h_dunk";
              frame = Math.min(7, Math.floor(u * 8));
            } else if (k === "layup") {
              animKey = "h_layup";
              frame = Math.min(7, Math.floor(u * 8));
            } else if (k === "pass") {
              animKey = "h_pass";
              frame = Math.min(7, Math.floor(Math.min(1, u / 0.55) * 8));
            } else if (k === "rebound") {
              animKey = "h_rebound";
              frame = Math.min(7, Math.floor(u * 8));
            } else if (k === "block") {
              animKey = "h_block";
              frame = Math.min(7, Math.floor(u * 8));
            } else if (k === "charge") {
              // Defender plants feet firmly in braced stance!
              animKey = "h_def_slide";
              frame = u < 0.35 ? 0 : 1;
            } else if (k === "steal") {
              if (s.made && u > 0.34) {
                animKey = "h_layup";
                frame = Math.min(7, Math.floor(((u - 0.34) / 0.66) * 8));
              } else {
                animKey = "h_steal";
                frame = Math.min(7, Math.floor(Math.min(1, u / (s.made ? 0.34 : 0.85)) * 8));
              }
            } else {
              animKey = "h_shot";
              frame = Math.min(7, Math.floor(u * 8));
            }
          } else {
            animKey = k === "layup" ? "a_layup" : (k === "pass" ? "a_pass" : (k === "rebound" ? "a_rebound" : ((k === "shot" || k === "opp_shot" || k === "contest") ? "a_shot" : "a_cont")));
            frame = Math.min(7, Math.floor(u * 8));
          }
          if (k === "pass" && s.targetActor) facing = (s.targetActor.x >= effPos.x) ? 1 : -1;
          else if (k === "charge" && s.oppActor) facing = (s.oppActor.x >= effPos.x) ? 1 : -1;
          else facing = (s.ex >= effPos.x) ? 1 : -1;
        } else {
          // Opponent or Contesting Defender
          if (isHome) {
            animKey = (k === "opp_shot" || k === "shot" || k === "contest") ? "h_block" : "h_def_slide";
          } else {
            if (k === "rebound") animKey = "a_rebound";
            else if (k === "block") animKey = "a_shot";
            else if (k === "pass" || k === "steal" || k === "charge") animKey = "a_slide";
            else animKey = "a_cont";
          }
          frame = Math.min(7, Math.floor(u * 8));
          facing = (s.actor ? (s.actor.x >= effPos.x ? 1 : -1) : (s.sx >= effPos.x ? 1 : -1));
        }
        if (animKey === "h_shot" || animKey === "a_shot" || animKey === "a_cont") {
          jumpLift = (frame >= 2 && frame <= 5) ? Math.sin(((frame - 1.5) / 4.2) * Math.PI) * (pt.meterPx * 0.72) : 0;
        } else if (animKey === "h_dunk") {
          jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.5) / 5.0) * Math.PI) * (pt.meterPx * 1.48) : 0;
        } else if (animKey === "h_layup" || animKey === "a_layup" || animKey === "h_rebound" || animKey === "a_rebound" || animKey === "h_block") {
          jumpLift = (frame >= 2 && frame <= 6) ? Math.sin(((frame - 1.8) / 4.5) * Math.PI) * (pt.meterPx * 1.05) : 0;
        }
      } else if (p.isUser && celebrateT > 0 && !sAnim) {
        animKey = "h_celebrate";
        frame = Math.min(7, Math.floor(((1.15 - Math.min(1.15, celebrateT)) / 1.15) * 8));
        facing = 1;
      } else if (isHolder && !sAnim) {
        animKey = isHome ? "h_dribble" : "a_dribble";
        const rate = isFrozen ? 0 : 8.8;
        p._dribT = (p._dribT || 0) + worldDt * rate;
        frame = Math.floor(p._dribT) % 8;
        if (Math.abs(p._vx) > 0.028) facing = p._vx > 0 ? 1 : -1;
        else facing = isHome ? 1 : -1;
      } else if (p._moving && Match.phase === "PLAYING") {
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
      p._facing = facing;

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
      if (p.isUser || isHolder || (p === closestDef && Match.phase === "BULLET")) {
        ctx.save();
        ctx.strokeStyle = p.isUser ? (Match.isZone ? "#FACC15" : "#38BDF8") : (isHolder ? "#38BDF8" : "#EF4444");
        ctx.lineWidth = p.isUser ? 2.2 : 1.7;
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

      const breathSy = (!isFrozen && !p._moving && jumpLift === 0) ? (1 + Math.sin(nowS * 2.2 + (p.num || 1) * 1.3) * 0.008) : 1;
      if (p.isUser) userHeroDraw = { p, px, py, sc, drawW, drawH, animKey, frame, facing, jumpLift, breathSy };
      if (isReady(animKey)) {
        ctx.save();
        ctx.translate(px, py - jumpLift);
        ctx.scale(facing, breathSy);
        ctx.drawImage(IMGS[animKey], frame * 280, 0, 280, 336, -drawW * 0.5, -drawH * FOOT_R, drawW, drawH);
        ctx.restore();
      } else {
        ctx.fillStyle = isHome ? "#C81E1E" : "#FAF7F0";
        ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py - drawH * 0.35, drawW * 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Pixel-locked hand basketball (calibrated release thresholds per action kind!)
      let showHeld = false;
      if (isHolder && !sAnim) {
        showHeld = true;
      } else if (sAnim) {
        const k = sAnim.kind || "shot";
        if (k === "pass" && sAnim.made && sAnim.targetActor) {
          if (isShotActor && uAnim < 0.22) showHeld = true;
          else if (isPassReceiver && uAnim >= 0.44 && uAnim < 0.66) showHeld = true;
        } else if (k === "dunk" && isShotActor) {
          // Dunk: ball stays glued in hand all the way up to the rim slam!
          showHeld = (uAnim < 0.60);
        } else if (k === "layup" && isShotActor) {
          showHeld = (uAnim < 0.52);
        } else if (k === "steal" && sAnim.made && isShotActor) {
          showHeld = (uAnim >= 0.20 && uAnim < 0.68);
        } else if ((k === "steal" || k === "charge" || k === "block") && sAnim.blocked) {
          // Defensive stop: opponent holds ball briefly before strip/block/whistle!
          if (isShotOpp && uAnim < 0.34) showHeld = true;
        } else if (isShotActor) {
          showHeld = (uAnim < 0.38);
        }
      }

      if (showHeld) {
        const anc = (HANDS[animKey] || HANDS.h_run)[frame] || [0.64, 0.56];
        const hx = px + facing * (anc[0] - 0.5) * drawW;
        const hy = (py - jumpLift) + (anc[1] - FOOT_R) * drawH * breathSy;
        const isBounce = (animKey === "h_dribble" || animKey === "a_dribble") && (frame === 2 || frame === 6);
        if (isBounce && p._lastBF !== frame) {
          p._lastBF = frame;
          if (VFX) VFX.spawnBounceRing(hx, py + 1);
        } else if (!isBounce) {
          p._lastBF = -1;
        }
        heldBall = { x: hx, y: hy, gy: py + 1, r: pt.meterPx * 0.145, squash: isBounce };
        if (p.isUser) userHeldBall = heldBall;
        if (sAnim) {
          if (isPassReceiver) {
            sAnim._rel2U = (hx - dx) / Math.max(1, dw);
            sAnim._rel2V = (hy - dy) / Math.max(1, dh);
          } else {
            sAnim._relU = (hx - dx) / Math.max(1, dw);
            sAnim._relV = (hy - dy) / Math.max(1, dh);
          }
        }
      }
      // Track receiver catch point for 2-stage pass flight
      if (isPassReceiver && sAnim) {
        sAnim._catchU = (px - dx) / Math.max(1, dw);
        sAnim._catchV = (py - drawH * 0.48 - dy) / Math.max(1, dh);
      }
    }

    // Sleek non-overlapping Nameplates
    for (const item of projectedPlayers) {
      const { p, px, py, sc, sprH } = item;
      const showFull = p.isUser || p === Match.ballHolder || p.isRival;
      if (!showFull) continue;
      const numTxt = String(p.num ?? "");
      const fz = Math.max(8.5, Math.round(9 * sc));
      const aboveUser = !p.isUser && userPt && Math.abs(px - userPt.px) < 48 && py < userPt.py && (userPt.py - py) < userPt.sprH * 1.4;
      const ny = aboveUser ? (py - sprH * 0.98) : (py + 10);
      ctx.font = `900 ${fz}px "Noto Sans TC", sans-serif`;
      const tw = Math.min(68, ctx.measureText(p.name || "").width + 18);
      ctx.fillStyle = p.isUser ? "rgba(17,17,17,0.92)" : "rgba(24,20,18,0.84)";
      ctx.fillRect(px - tw / 2, ny - 6, tw, 12);
      if (p.isUser) { ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 1.2; ctx.strokeRect(px - tw / 2, ny - 6, tw, 12); }
      ctx.fillStyle = p.isUser ? "#FACC15" : (p.team === "HOME" ? "#C81E1E" : "#1D4ED8");
      ctx.beginPath(); ctx.arc(px - tw / 2 + 6, ny, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.isUser ? "#111111" : "#FFFFFF";
      ctx.font = `900 ${Math.max(7.5, fz - 1)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(numTxt, px - tw / 2 + 6, ny + 0.5);
      ctx.fillStyle = p.isUser ? "#FACC15" : "#FAF7F0";
      ctx.font = `900 ${fz}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText((p.name || "").slice(0, 5), px - tw / 2 + 13.5, ny + 0.5);
    }

    // Basketball (Held OR Arcing directly into exact Bare Rim -> Dropping THROUGH Verlet Net!)
    if (heldBall && VFX) {
      VFX.drawBall(ctx, IMGS.ball, heldBall.x, heldBall.y, heldBall.gy, heldBall.r, nowS * 4, heldBall.squash);
      if (Match.shotAnim && Match.shotAnim.t >= Match.shotAnim.dur) Match.shotAnim = null;
    } else if (Match.shotAnim && VFX) {
      const s = Match.shotAnim;
      const u = clamp01(s.t / Math.max(0.1, s.dur));
      const k = s.kind || "shot";
      const sp = proj(s.sx, s.sy);
      const ep = proj(s.ex, s.ey);
      const targetRim = s.ex > 0.5 ? VFX.RIM_R : VFX.RIM_L;
      const br = Math.max(5.5, dh * 0.0105);

      let startX, startY, endX, endY, flyU, lift;
      if (k === "pass" && s.made && s.targetActor) {
        if (u < 0.44) {
          // Stage 1 flight: User -> Teammate hands
          flyU = clamp01((u - 0.22) / 0.22);
          startX = s._relU !== undefined ? (dx + s._relU * dw) : sp.x;
          startY = s._relV !== undefined ? (dy + s._relV * dh) : (sp.y - sp.meterPx * 1.4);
          endX = s._catchU !== undefined ? (dx + s._catchU * dw) : ep.x;
          endY = s._catchV !== undefined ? (dy + s._catchV * dh) : (ep.y - ep.meterPx * 1.3);
          lift = Math.sin(flyU * Math.PI) * dh * 0.06;
        } else {
          // Stage 2 flight: Teammate -> Right Rim!
          flyU = clamp01((u - 0.66) / 0.34);
          startX = s._rel2U !== undefined ? (dx + s._rel2U * dw) : ep.x;
          startY = s._rel2V !== undefined ? (dy + s._rel2V * dh) : (ep.y - ep.meterPx * 1.6);
          endX = dx + VFX.RIM_R.u * dw;
          endY = dy + VFX.RIM_R.v * dh;
          lift = Math.sin(flyU * Math.PI) * (s.finishKind === "layup" ? dh * 0.11 : dh * 0.20);
        }
      } else {
        const relT = (k === "dunk") ? 0.60 : (k === "layup" ? 0.52 : (k === "steal" && s.made ? 0.68 : (s.blocked ? 0.34 : 0.38)));
        flyU = clamp01((u - relT) / Math.max(0.08, 1 - relT));
        startX = s._relU !== undefined ? (dx + s._relU * dw) : sp.x;
        startY = s._relV !== undefined ? (dy + s._relV * dh) : (sp.y - sp.meterPx * 1.7);
        const isDeflected = Boolean(s.blocked || k === "charge");
        endX = isDeflected ? ep.x : (dx + targetRim.u * dw);
        endY = isDeflected ? (ep.y - sp.meterPx * 0.9) : (dy + targetRim.v * dh);
        const arcH = isDeflected ? dh * 0.12 : (k === "dunk" ? dh * 0.025 : (k === "layup" || (k === "steal" && s.made) ? dh * 0.10 : dh * 0.22));
        lift = Math.sin(flyU * Math.PI) * arcH;
      }

      const bx = startX + (endX - startX) * flyU;
      const by = startY + (endY - startY) * flyU - lift;
      const gy = sp.y + ((dy + dh * 0.6145) - sp.y) * flyU;
      VFX.drawBall(ctx, IMGS.ball, bx, by, gy, br, nowS * 12, false);

      if (s.t >= s.dur) {
        const isDeflected = Boolean(s.blocked || k === "charge");
        if (!isDeflected) {
          const isRightRim = (k === "pass" && s.made) ? true : (s.ex > 0.5);
          const rimImpulse = (k === "dunk" && s.made) ? 4.2 : (s.made ? 2.8 : 0.9);
          VFX.impulseNet(isRightRim, s.made ? (isRightRim ? 1.1 : -1.1) : 0.4, rimImpulse);
          dropBall = {
            x: endX, y: endY,
            gy: dy + dh * 0.6145,
            vx: s.made ? (isRightRim ? -10 : 10) : (isRightRim ? -75 : 75),
            vy: s.made ? (k === "dunk" ? 150 : 90) : -95,
            r: br, life: 0.95
          };
          if (s.made && s.actor && s.actor.isUser) triggerCelebration(1.15);
        } else if (s.actor && s.actor.isUser) {
          triggerCelebration(1.0);
        }
        VFX.spawnImpactRing(endX, endY, isDeflected ? "#FFFFFF" : (s.made ? "#FACC15" : "#FB923C"), s.made ? (k === "dunk" ? 44 : 34) : 22);
        Match.shotAnim = null;
      }
    } else if (dropBall && VFX) {
      const db = dropBall;
      db.life -= stepDt;
      const inNet = (db.y - (dy + dh * 0.4089)) < dh * 0.055;
      db.vy += (inNet ? 260 : 620) * stepDt;
      db.x += db.vx * stepDt; db.y += db.vy * stepDt;
      if (db.y >= db.gy) {
        db.y = db.gy;
        if (Math.abs(db.vy) > 65) { db.vy = -db.vy * 0.52; VFX.spawnBounceRing(db.x, db.gy); }
        else db.vy = 0;
      }
      VFX.drawBall(ctx, IMGS.ball, db.x, db.y, db.gy, db.r, nowS * 6, false);
      if (db.life <= 0) dropBall = null;
    }

    if (!Match.shotAnim && Match.ballHolder) {
      const bLerp = 1 - Math.pow(1 - 0.25, Math.min(2.5, stepDt * 60));
      Match.ball.x += (Match.ballHolder.x - Match.ball.x) * bLerp;
      Match.ball.y += (Match.ballHolder.y - Match.ball.y) * bLerp;
    }

    // Front layer of Verlet nets + front orange rim lip OVER the ball!
    if (VFX) {
      VFX.drawNetLayer(ctx, VFX.state.netR, dx, dy, dw, dh, "front");
      VFX.drawNetLayer(ctx, VFX.state.netL, dx, dy, dw, dh, "front");
    }

    // Cinematic Time-Freeze Protagonist Spotlight Highlight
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
        ctx.translate(uh.px, uh.py - uh.jumpLift);
        ctx.scale(uh.facing, uh.breathSy);
        ctx.drawImage(IMGS[uh.animKey], uh.frame * 280, 0, 280, 336, -uh.drawW * 0.5, -uh.drawH * FOOT_R, uh.drawW, uh.drawH);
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
        const uNy = Math.min(h - 10, uh.py + 13);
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
      }

      if (isBullet) {
        ctx.fillStyle = `rgba(15, 23, 42, ${(0.82 * focusAlpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.90 * focusAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(10, 10, 128, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(253, 224, 71, ${focusAlpha.toFixed(3)})`;
        ctx.font = '900 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("⏱ 時間凍結 · 主角聚焦", 74, 21.5);
      }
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
    ASSET_URLS, IMGS, HANDS, isReady,
    triggerCelebration, renderCourt,
    getLoadedSummary: () => ({
      totalSheets: Object.keys(ASSET_URLS).length - 2,
      readyCount: Object.keys(ASSET_URLS).filter(isReady).length,
      totalAssets: Object.keys(ASSET_URLS).length
    })
  };
})(window);
