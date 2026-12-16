/* Basketball Time v3.1.0 — VFX, Split Verlet Nets, Ball Physics, Skid Marks & On-Court Feedback */
(function (global) {
  "use strict";

  const RIM_R = { u: 0.9094, v: 0.4089, uw: 0.0250, vh: 0.0133 };
  const RIM_L = { u: 0.0906, v: 0.4089, uw: 0.0250, vh: 0.0133 };

  function createNet(rim) {
    const cols = 6, rows = 4, pts = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const fx = c / (cols - 1), taper = 1 - r * 0.13;
        const u = rim.u + (fx - 0.5) * rim.uw * taper;
        const v = rim.v + r * 0.0115;
        pts.push({ u, v, pu: u, pv: v, pinned: r === 0, r, c });
      }
    }
    return { rim, cols, rows, pts };
  }

  const state = {
    netR: createNet(RIM_R),
    netL: createNet(RIM_L),
    dust: [],
    skids: [],
    bounceRings: [],
    popups: [],
    impactRings: [],
    sparks: [],
    clashFX: [],
    comicSFX: [],
    rimFlash: { R: { t: 0, color: "#FACC15" }, L: { t: 0, color: "#FACC15" } },
    shake: 0,
    hitstop: 0,
    speedLines: 0,
    speedLineColor: null,
    punchZoom: 0
  };

  function impulseNet(isRight, vx, vy) {
    const net = isRight ? state.netR : state.netL;
    for (const p of net.pts) {
      if (!p.pinned) {
        const w = p.r / (net.rows - 1);
        p.pu -= vx * w * 0.0048;
        p.pv -= vy * w * 0.0048;
      }
    }
  }

  function flashRim(isRight, color, dur) {
    const slot = isRight ? state.rimFlash.R : state.rimFlash.L;
    slot.t = Math.max(slot.t, dur || 0.42);
    slot.color = color || "#FACC15";
  }

  function stepNet(net, dt) {
    const damp = 0.90;
    for (const p of net.pts) {
      if (p.pinned) continue;
      const vx = (p.u - p.pu) * damp, vy = (p.v - p.pv) * damp;
      p.pu = p.u; p.pv = p.v;
      p.u += vx; p.v += vy + 0.00055 * (dt * 60);
    }
    const { cols, rows, pts } = net;
    for (let it = 0; it < 5; it++) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p1 = pts[r * cols + c];
          if (r + 1 < rows) {
            const p2 = pts[(r + 1) * cols + c];
            const dx = p2.u - p1.u, dy = p2.v - p1.v, d = Math.hypot(dx, dy) || 1e-6, diff = (d - 0.0115) / d;
            if (!p1.pinned) { p1.u += dx * diff * 0.5; p1.v += dy * diff * 0.5; }
            if (!p2.pinned) { p2.u -= dx * diff * (p1.pinned ? 1 : 0.5); p2.v -= dy * diff * (p1.pinned ? 1 : 0.5); }
          }
          if (c + 1 < cols) {
            const p2 = pts[r * cols + c + 1];
            const rest = (net.rim.uw * (1 - r * 0.13)) / (cols - 1);
            const dx = p2.u - p1.u, dy = p2.v - p1.v, d = Math.hypot(dx, dy) || 1e-6, diff = (d - rest) / d;
            if (!p1.pinned) { p1.u += dx * diff * 0.45; p1.v += dy * diff * 0.45; }
            if (!p2.pinned) { p2.u -= dx * diff * 0.45; p2.v -= dy * diff * 0.45; }
          }
        }
      }
    }
  }

  function drawNetLayer(ctx, net, dx, dy, dw, dh, layer) {
    const { cols, rows, pts, rim } = net;
    const isRight = (rim === RIM_R);
    const rf = isRight ? state.rimFlash.R : state.rimFlash.L;
    ctx.save();
    ctx.lineCap = "round";
    if (layer === "back") {
      ctx.strokeStyle = "rgba(215,222,232,0.72)";
      ctx.lineWidth = Math.max(1.0, dh * 0.0020);
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols; c++) {
          const p1 = pts[r * cols + c], p2 = pts[(r + 1) * cols + c];
          ctx.beginPath();
          ctx.moveTo(dx + p1.u * dw, dy + p1.v * dh);
          ctx.lineTo(dx + p2.u * dw, dy + p2.v * dh);
          ctx.stroke();
        }
      }
    } else {
      ctx.strokeStyle = rf.t > 0 ? rf.color : "rgba(255,255,255,0.95)";
      ctx.lineWidth = Math.max(1.15, dh * 0.0023);
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols; c++) {
          const p1 = pts[r * cols + c];
          if (c + 1 < cols) {
            const p3 = pts[(r + 1) * cols + c + 1];
            ctx.beginPath();
            ctx.moveTo(dx + p1.u * dw, dy + p1.v * dh);
            ctx.lineTo(dx + p3.u * dw, dy + p3.v * dh);
            ctx.stroke();
          }
          if (c - 1 >= 0) {
            const p4 = pts[(r + 1) * cols + c - 1];
            ctx.beginPath();
            ctx.moveTo(dx + p1.u * dw, dy + p1.v * dh);
            ctx.lineTo(dx + p4.u * dw, dy + p4.v * dh);
            ctx.stroke();
          }
        }
      }
      if (rf.t > 0) {
        ctx.shadowColor = rf.color;
        ctx.shadowBlur = 12 * Math.min(1, rf.t * 3);
      }
      ctx.strokeStyle = rf.t > 0.15 ? rf.color : "#d94e1f";
      ctx.lineWidth = Math.max(1.8, dh * 0.0036);
      ctx.beginPath();
      ctx.ellipse(dx + rim.u * dw, dy + rim.v * dh, rim.uw * dw * 0.52, rim.vh * dh * 0.34, 0, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBall(ctx, ballImg, x, y, gy, r, rot, squash) {
    const hGap = Math.max(0, gy - y);
    const shS = Math.max(0.35, 1 - hGap / (r * 14));
    ctx.save();
    ctx.fillStyle = `rgba(12,8,4,${(0.30 * shS).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, gy, r * 0.95 * shS, r * 0.34 * shS, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    if (squash) ctx.scale(1.14, 0.86);
    ctx.rotate(rot || 0);
    if (ballImg && ballImg.complete && ballImg.naturalWidth > 0) {
      ctx.drawImage(ballImg, -r, -r, r * 2, r * 2);
    } else {
      ctx.fillStyle = "#F97316"; ctx.strokeStyle = "#111"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function spawnDust(x, y) {
    if (state.dust.length >= 36) return;
    state.dust.push({
      x, y,
      vx: (Math.random() - 0.5) * 20,
      vy: -8 - Math.random() * 9,
      r: 2.0 + Math.random() * 2.0,
      life: 0.30, maxLife: 0.30
    });
  }

  function spawnSkidMark(x, y, dirX) {
    if (state.skids.length >= 18) state.skids.shift();
    const s = dirX >= 0 ? 1 : -1;
    state.skids.push({ x, y, dx: s * (10 + Math.random() * 7), life: 0.55, maxLife: 0.55 });
    spawnDust(x, y);
    spawnDust(x - s * 4, y - 1);
  }

  function spawnBounceRing(x, y) {
    state.bounceRings.push({ x, y, life: 1.0 });
  }

  function spawnImpactRing(x, y, color, maxR) {
    state.impactRings.push({ x, y, r: 6, maxR: maxR || 28, color: color || "#FACC15", t: 0, dur: 0.36 });
  }

  function spawnSparks(x, y, count, color, speedMul) {
    const n = Math.min(20, count || 10);
    const sp = speedMul || 1.0;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      const spd = (55 + Math.random() * 95) * sp;
      state.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        color: color || "#FEF08A",
        len: 4 + Math.random() * 6,
        t: 0, dur: 0.28 + Math.random() * 0.16
      });
    }
  }

  function spawnClashFX(x, y, type) {
    state.clashFX.push({ x, y, type: type || "block", t: 0, dur: type === "swish" ? 0.38 : 0.44 });
  }

  function spawnComicSFX(x, y, text, color, stroke, scale) {
    if (!text) return;
    state.comicSFX.push({
      x, y,
      text: String(text),
      color: color || "#FACC15",
      stroke: stroke || "#111827",
      scale: scale || 1.0,
      t: 0,
      dur: 0.92
    });
  }

  function spawnQteVerdict(x, y, text, tone) {
    const col = tone === "perf" ? "#4ADE80" : (tone === "good" ? "#FACC15" : "#F87171");
    const sc = tone === "perf" ? 1.12 : 0.96;
    spawnComicSFX(x, y, text, col, "#0F172A", sc);
    if (tone === "perf") {
      spawnImpactRing(x, y, "#4ADE80", 34);
      spawnSparks(x, y, 8, "#86EFAC", 0.85);
    }
  }

  function drawZonePill(ctx, x, y, zoneLabel, isThree) {
    ctx.save();
    ctx.font = '900 10px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(zoneLabel).width + 12;
    const bx = x - tw * 0.5;
    const by = y + 18;
    ctx.fillStyle = isThree ? "rgba(180, 83, 9, 0.92)" : "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = isThree ? "#FDE047" : "#38BDF8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 15, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isThree ? "#FEF08A" : "#E0F2FE";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(zoneLabel, x, by + 7.8, Math.max(24, tw - 8));
    ctx.restore();
  }

  function drawPlayerEmotion(ctx, x, y, type, phase) {
    ctx.save();
    if (type === "sweat") {
      const dropY = y + Math.sin(phase * 8) * 1.8;
      ctx.translate(x, dropY);
      ctx.fillStyle = "#38BDF8";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.quadraticCurveTo(4.8, 0.5, 0, 5.2);
      ctx.quadraticCurveTo(-4.8, 0.5, 0, -6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#E0F2FE";
      ctx.beginPath();
      ctx.arc(-1.1, 0.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "win") {
      const s = 0.85 + 0.22 * Math.sin(phase * 10);
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = "#FACC15";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = (i % 2 === 0) ? 7.2 : 2.6;
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function triggerImpact(shakeAmt, hitstopSec, speedLineSec, speedLineColor, punchZoomAmt) {
    state.shake = Math.max(state.shake, shakeAmt || 0);
    state.hitstop = Math.max(state.hitstop, hitstopSec || 0);
    state.speedLines = Math.max(state.speedLines, speedLineSec || 0);
    if (speedLineColor) state.speedLineColor = speedLineColor;
    if (punchZoomAmt) state.punchZoom = Math.max(state.punchZoom, punchZoomAmt);
  }

  function stepAndDrawFloorFX(ctx, stepDt) {
    if (state.rimFlash.R.t > 0) state.rimFlash.R.t = Math.max(0, state.rimFlash.R.t - stepDt);
    if (state.rimFlash.L.t > 0) state.rimFlash.L.t = Math.max(0, state.rimFlash.L.t - stepDt);
    if (state.punchZoom > 0.001) state.punchZoom = Math.max(0, state.punchZoom - stepDt * 0.42);

    if (state.skids.length) {
      ctx.save();
      ctx.lineCap = "round";
      for (let i = state.skids.length - 1; i >= 0; i--) {
        const sk = state.skids[i];
        sk.life -= stepDt;
        if (sk.life <= 0) { state.skids.splice(i, 1); continue; }
        const a = (sk.life / sk.maxLife) * 0.36;
        ctx.strokeStyle = `rgba(30, 20, 12, ${a.toFixed(2)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sk.x, sk.y);
        ctx.lineTo(sk.x - sk.dx, sk.y + 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = state.bounceRings.length - 1; i >= 0; i--) {
      const br = state.bounceRings[i];
      br.life -= stepDt * 3.2;
      if (br.life <= 0) { state.bounceRings.splice(i, 1); continue; }
      const rad = (1 - br.life) * 13 + 4;
      ctx.save();
      ctx.strokeStyle = `rgba(255,213,114,${(br.life * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(br.x, br.y, rad, rad * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (state.dust.length) {
      ctx.save();
      for (let i = state.dust.length - 1; i >= 0; i--) {
        const pt = state.dust[i];
        pt.life -= stepDt;
        if (pt.life <= 0) { state.dust.splice(i, 1); continue; }
        pt.x += pt.vx * stepDt; pt.y += pt.vy * stepDt;
        ctx.fillStyle = `rgba(255,250,240,${(pt.life / pt.maxLife * 0.52).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function stepAndDrawAirFX(ctx, stepDt, w, h, isZone, nowS) {
    for (let i = state.impactRings.length - 1; i >= 0; i--) {
      const rg = state.impactRings[i];
      rg.t += stepDt;
      const k = rg.t / rg.dur;
      if (k >= 1) { state.impactRings.splice(i, 1); continue; }
      ctx.save();
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, 3.4 * (1 - k));
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (state.sparks.length) {
      ctx.save();
      ctx.lineCap = "round";
      for (let i = state.sparks.length - 1; i >= 0; i--) {
        const sp = state.sparks[i];
        sp.t += stepDt;
        const k = sp.t / sp.dur;
        if (k >= 1) { state.sparks.splice(i, 1); continue; }
        sp.vy += 320 * stepDt;
        sp.x += sp.vx * stepDt;
        sp.y += sp.vy * stepDt;
        const ang = Math.atan2(sp.vy, sp.vx);
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = Math.max(1.2, 2.6 * (1 - k));
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - Math.cos(ang) * sp.len, sp.y - Math.sin(ang) * sp.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = state.clashFX.length - 1; i >= 0; i--) {
      const fx = state.clashFX[i];
      fx.t += stepDt;
      const k = fx.t / fx.dur;
      if (k >= 1) { state.clashFX.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(fx.x, fx.y);
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      if (fx.type === "block") {
        const rOut = 14 + 30 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5);
        const rIn = rOut * 0.34;
        ctx.fillStyle = "#E0F2FE";
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let j = 0; j < 16; j++) {
          const r = (j % 2 === 0) ? rOut : rIn;
          const a = (j * Math.PI) / 8 + k * 0.5;
          if (j === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (fx.type === "steal") {
        ctx.rotate(-0.42);
        const len = 24 + 26 * k;
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = Math.max(1.5, 4.5 * (1 - k));
        ctx.lineCap = "round";
        for (let s = -1; s <= 1; s++) {
          ctx.beginPath();
          ctx.moveTo(-len * 0.6, s * 6);
          ctx.quadraticCurveTo(0, s * 6 - 5, len * 0.6, s * 6);
          ctx.stroke();
        }
      } else if (fx.type === "turnover") {
        const sz = 12 + 10 * Math.sin(Math.min(1, k * 2) * Math.PI * 0.5);
        ctx.strokeStyle = "#EF4444";
        ctx.lineWidth = 4.2 * (1 - k * 0.5);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-sz, -sz); ctx.lineTo(sz, sz);
        ctx.moveTo(sz, -sz); ctx.lineTo(-sz, sz);
        ctx.stroke();
      } else if (fx.type === "charge") {
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 2.6 * (1 - k);
        for (let c = 0; c < 2; c++) {
          const rad = 10 + (k + c * 0.25) * 34;
          ctx.beginPath();
          ctx.arc(0, 0, rad, -Math.PI * 0.75, -Math.PI * 0.25);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rad, Math.PI * 0.25, Math.PI * 0.75);
          ctx.stroke();
        }
      } else if (fx.type === "swish") {
        ctx.strokeStyle = "#FEF9C3";
        ctx.lineWidth = 2.4 * (1 - k);
        ctx.lineCap = "round";
        for (let j = -2; j <= 2; j++) {
          const ang = Math.PI * 0.5 + j * 0.28;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (4 + k * 8), Math.sin(ang) * (4 + k * 8));
          ctx.lineTo(Math.cos(ang) * (14 + k * 20), Math.sin(ang) * (14 + k * 20));
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    for (let i = state.comicSFX.length - 1; i >= 0; i--) {
      const sf = state.comicSFX[i];
      sf.t += stepDt;
      const k = sf.t / sf.dur;
      if (k >= 1) { state.comicSFX.splice(i, 1); continue; }
      const pop = k < 0.16 ? (0.45 + 0.85 * (k / 0.16)) : (k < 0.30 ? (1.30 - 0.30 * ((k - 0.16) / 0.14)) : 1.0);
      const alpha = k > 0.72 ? (1 - (k - 0.72) / 0.28) : 1.0;
      const lift = k * 26;
      const safeX = Math.max(66, Math.min(w - 66, sf.x));
      const safeY = Math.max(36, Math.min(h - 24, sf.y - lift));
      ctx.save();
      ctx.translate(safeX, safeY);
      ctx.rotate(-0.08);
      ctx.scale(pop * sf.scale, pop * sf.scale);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = 'italic 900 18px "Noto Sans TC", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillText(sf.text, 2.5, 2.5);
      ctx.strokeStyle = sf.stroke;
      ctx.lineWidth = 4.6;
      ctx.strokeText(sf.text, 0, 0);
      ctx.fillStyle = sf.color;
      ctx.fillText(sf.text, 0, 0);
      ctx.restore();
    }

    if (state.speedLines > 0 || isZone) {
      state.speedLines = Math.max(0, state.speedLines - stepDt);
      if (state.speedLines <= 0) state.speedLineColor = null;
      ctx.save();
      ctx.strokeStyle = isZone
        ? "rgba(251,146,60,0.20)"
        : (state.speedLineColor || `rgba(253,224,71,${(state.speedLines * 0.55).toFixed(2)})`);
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + nowS * 0.4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(a) * w * 0.36, h * 0.5 + Math.sin(a) * h * 0.36);
        ctx.lineTo(w * 0.5 + Math.cos(a) * w * 0.65, h * 0.5 + Math.sin(a) * h * 0.65);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.MatchV3VFX = {
    RIM_R, RIM_L, state,
    impulseNet, flashRim, stepNet, drawNetLayer, drawBall,
    spawnDust, spawnSkidMark, spawnBounceRing, spawnImpactRing, spawnSparks,
    spawnClashFX, spawnComicSFX, spawnQteVerdict, drawZonePill, drawPlayerEmotion,
    triggerImpact, stepAndDrawFloorFX, stepAndDrawAirFX
  };
})(window);
