/* Basketball Time v3.0 — VFX, Split Verlet Nets, Ball Physics & Impact Juice Module */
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
    bounceRings: [],
    popups: [],
    impactRings: [],
    shake: 0,
    hitstop: 0,
    speedLines: 0
  };

  function impulseNet(isRight, vx, vy) {
    const net = isRight ? state.netR : state.netL;
    for (const p of net.pts) {
      if (!p.pinned) {
        const w = p.r / (net.rows - 1);
        p.pu -= vx * w * 0.0045;
        p.pv -= vy * w * 0.0045;
      }
    }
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
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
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
      // Crisp front orange rim lip drawn OVER the ball so made shots visibly enter INSIDE the cylinder
      ctx.strokeStyle = "#d94e1f";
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
    if (state.dust.length >= 28) return;
    state.dust.push({
      x, y,
      vx: (Math.random() - 0.5) * 16,
      vy: -7 - Math.random() * 8,
      r: 2.0 + Math.random() * 1.8,
      life: 0.26, maxLife: 0.26
    });
  }

  function spawnBounceRing(x, y) {
    state.bounceRings.push({ x, y, life: 1.0 });
  }

  function spawnImpactRing(x, y, color, maxR) {
    state.impactRings.push({ x, y, r: 6, maxR: maxR || 28, color: color || "#FACC15", t: 0, dur: 0.34 });
  }

  function triggerImpact(shakeAmt, hitstopSec, speedLineSec) {
    state.shake = Math.max(state.shake, shakeAmt || 0);
    state.hitstop = Math.max(state.hitstop, hitstopSec || 0);
    state.speedLines = Math.max(state.speedLines, speedLineSec || 0);
  }

  function stepAndDrawFloorFX(ctx, stepDt) {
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
      ctx.lineWidth = Math.max(1, 3.2 * (1 - k));
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (state.speedLines > 0 || isZone) {
      state.speedLines = Math.max(0, state.speedLines - stepDt);
      ctx.save();
      ctx.strokeStyle = isZone ? "rgba(251,146,60,0.20)" : `rgba(253,224,71,${(state.speedLines * 0.55).toFixed(2)})`;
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
    impulseNet, stepNet, drawNetLayer, drawBall,
    spawnDust, spawnBounceRing, spawnImpactRing, triggerImpact,
    stepAndDrawFloorFX, stepAndDrawAirFX
  };
})(window);
