/* Basketball Time v3.0.7 — Enlarged, High-Contrast, Player-First On-Court QTE Overlay (All 7 QTE Types) */
(function (global) {
  "use strict";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function drawOnCourtQTE(ctx, Match, proj, dx, dy, dw, dh, viewW, viewH) {
    if (!Match || Match.phase !== "QTE" || !Match.qte || !Match.userPlayer) return;
    const q = Match.qte;
    if (q.awaitingStart) return;
    const uPt = proj(Match.userPlayer.x, Match.userPlayer.y);
    const rimR = global.MatchV3VFX ? global.MatchV3VFX.RIM_R : { u: 0.9094, v: 0.4089 };
    const W = viewW || ctx.canvas.width || 480;
    const H = viewH || ctx.canvas.height || 300;
    const nowMs = performance.now();
    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.014);

    ctx.save();
    if (q.type === "SHOT_ARC") {
      // Enlarged 2x vertical NBA/Slam Dunk sweet-spot release gauge right beside protagonist (viewport-clamped!)
      const mh = clamp(Math.round(H * 0.50), 92, 152);
      const mw = clamp(Math.round(W * 0.036), 16, 22);
      const preferRight = (uPt.x + 56 + mw) < (W - 14);
      const rawX = preferRight ? (uPt.x + Math.max(32, uPt.meterPx * 1.05)) : (uPt.x - Math.max(32, uPt.meterPx * 1.05) - mw);
      const mx = clamp(rawX, 14, W - mw - 14);
      const my = clamp(uPt.y - mh * 0.92, 24, H - mh - 18);

      const pos = clamp(q.pos || 0, 0, 1);
      const inPerf = pos >= q.perfStart && pos <= q.perfEnd;
      const inGood = pos >= q.goodStart && pos <= q.goodEnd;

      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FACC15";
      ctx.shadowBlur = inPerf ? 18 : 10;
      ctx.fillStyle = "rgba(8,12,22,0.94)";
      ctx.strokeStyle = inPerf ? "#4ADE80" : "#FACC15";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const gTop = my + mh * (1 - q.goodEnd);
      const gH = Math.max(4, mh * (q.goodEnd - q.goodStart));
      ctx.fillStyle = "rgba(250,204,21,0.62)";
      ctx.fillRect(mx + 2, gTop, mw - 4, gH);

      const pTop = my + mh * (1 - q.perfEnd);
      const pH = Math.max(4, mh * (q.perfEnd - q.perfStart));
      ctx.fillStyle = "#22C55E";
      ctx.fillRect(mx + 2, pTop, mw - 4, pH);

      const pMid = pTop + pH * 0.5;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(mx + 2, pMid - 1, mw - 4, 2);

      const py = my + mh * (1 - pos);
      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FFFFFF";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#0B0F19";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(mx - 6, py - 3.5, mw + 12, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const tagTxt = inPerf ? "★ 最高點!" : (inGood ? "出手!" : "壓腕");
      ctx.font = `900 ${clamp(Math.round(W * 0.026), 11, 14)}px "Noto Sans TC", sans-serif`;
      const tw = ctx.measureText(tagTxt).width + 12;
      const tx = clamp(mx + mw * 0.5 - tw * 0.5, 8, W - tw - 8);
      const ty = Math.max(6, my - 22);
      ctx.fillStyle = inPerf ? "#16A34A" : "rgba(15,23,42,0.92)";
      ctx.strokeStyle = inPerf ? "#BBF7D0" : "#FACC15";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(tx, ty, tw, 18, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(tagTxt, tx + tw * 0.5, ty + 9.5);

    } else if (q.type === "RING_TIMING" || q.type === "DOUBLE_RING") {
      const isOff = Match.selectedAction && Match.selectedAction.side === "OFFENSE";
      const rawTx = isOff ? ((dx + rimR.u * dw) * 0.45 + uPt.x * 0.55) : uPt.x;
      const rawTy = isOff ? ((dy + rimR.v * dh) * 0.45 + (uPt.y - uPt.meterPx * 1.45) * 0.55) : (uPt.y - uPt.meterPx * 1.45);
      const maxR = clamp(Math.round(Math.min(W, H) * 0.25), 58, 86);
      const tx = clamp(rawTx, maxR + 12, W - maxR - 12);
      const ty = clamp(rawTy, maxR + 12, H - maxR - 12);

      const tR = maxR * (q.targetR || 0.35);
      const cR = maxR * Math.max(0.08, q.ringR || 0.5);
      const diff = Math.abs((q.ringR || 0) - (q.targetR || 0.35));
      const inPerf = diff <= (q.perfTol || 0.06);
      const inGood = diff <= (q.goodTol || 0.12);

      ctx.fillStyle = "rgba(8,12,22,0.42)";
      ctx.beginPath(); ctx.arc(tx, ty, maxR * 0.92, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FACC15";
      ctx.shadowBlur = inPerf ? 20 : 12;
      ctx.strokeStyle = inPerf ? "#4ADE80" : (inGood ? "#FDE047" : "#F59E0B");
      ctx.lineWidth = inPerf ? 7 : 5;
      ctx.beginPath(); ctx.arc(tx, ty, tR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = "#FFFFFF";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(tx, ty, cR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      const lbl = q.type === "DOUBLE_RING" ? (q.stage === 1 ? "① 起跳" : "② 終結!") : (inPerf ? "★" : "鎖定");
      ctx.font = `900 ${clamp(Math.round(W * 0.030), 12, 16)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.5;
      ctx.strokeText(lbl, tx, ty);
      ctx.fillStyle = inPerf ? "#4ADE80" : (q.stage === 2 ? "#FB7185" : "#FDE047");
      ctx.fillText(lbl, tx, ty);

    } else if (q.type === "DOUBLE_TAP") {
      // Stage 1: shrinking takeoff ring; Stage 2: rapid double-tap rebound countdown arc
      const maxR = clamp(Math.round(Math.min(W, H) * 0.24), 54, 80);
      const tx = clamp(uPt.x, maxR + 12, W - maxR - 12);
      const ty = clamp(uPt.y - uPt.meterPx * 1.45, maxR + 12, H - maxR - 12);

      ctx.fillStyle = "rgba(8,12,22,0.44)";
      ctx.beginPath(); ctx.arc(tx, ty, maxR * 0.88, 0, Math.PI * 2); ctx.fill();

      if (q.stage === 1) {
        const tR = maxR * (q.targetR || 0.36);
        const cR = maxR * Math.max(0.08, q.ringR || 0.5);
        const inPerf = Math.abs((q.ringR || 0) - (q.targetR || 0.36)) <= (q.perfTol || 0.07);
        ctx.strokeStyle = inPerf ? "#4ADE80" : "#FACC15";
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(tx, ty, tR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(tx, ty, cR, 0, Math.PI * 2); ctx.stroke();
        ctx.font = `900 ${clamp(Math.round(W * 0.028), 11, 15)}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.5;
        ctx.strokeText("① 起跳", tx, ty);
        ctx.fillStyle = inPerf ? "#4ADE80" : "#FACC15";
        ctx.fillText("① 起跳", tx, ty);
      } else {
        const frac = clamp((q.tap2Left || 0) / Math.max(0.1, q.tap2Max || 0.54), 0, 1);
        const rPulse = maxR * (0.46 + pulse * 0.08);
        ctx.strokeStyle = "rgba(74,222,128,0.32)";
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(tx, ty, rPulse, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.shadowColor = "#4ADE80"; ctx.shadowBlur = 14;
        ctx.strokeStyle = "#4ADE80";
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(tx, ty, rPulse, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac); ctx.stroke();
        ctx.restore();
        ctx.font = `900 ${clamp(Math.round(W * 0.030), 12, 16)}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.5;
        ctx.strokeText("② 連點收板!", tx, ty);
        ctx.fillStyle = "#4ADE80";
        ctx.fillText("② 連點收板!", tx, ty);
      }

    } else if (q.type === "DUAL_SNAP") {
      // Sequential glowing ① -> ② lock-on nodes around protagonist (viewport-clamped!)
      const nodes = Array.isArray(q.nodes) ? q.nodes : [];
      const cx = clamp(uPt.x, 86, W - 86);
      const cy = clamp(uPt.y - uPt.meterPx * 1.35, 58, H - 46);
      const pts = [
        { x: clamp(cx - 46, 30, W - 30), y: clamp(cy - 10, 30, H - 30), lbl: "①" },
        { x: clamp(cx + 46, 30, W - 30), y: clamp(cy - 24, 30, H - 30), lbl: "②" }
      ];
      if (nodes.length >= 2) {
        const ratio = clamp((q.nodeTimer || 0) / Math.max(0.1, q.maxNodeTime || 0.8), 0, 1);
        const curIdx = q.step === 0 ? 0 : 1;
        const cur = pts[curIdx];
        const nxt = pts[1];

        if (curIdx === 0) {
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = "rgba(250,204,21,0.55)";
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(cur.x, cur.y); ctx.lineTo(nxt.x, nxt.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(15,23,42,0.78)";
          ctx.strokeStyle = "rgba(250,247,240,0.45)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(nxt.x, nxt.y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(250,247,240,0.65)";
          ctx.font = '900 13px "Noto Sans TC", sans-serif';
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("②", nxt.x, nxt.y + 0.5);
          ctx.restore();
        }

        const baseR = 19;
        ctx.save();
        ctx.shadowColor = "#FACC15"; ctx.shadowBlur = 16;
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(cur.x, cur.y, baseR + ratio * 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#C81E1E";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(cur.x, cur.y, baseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = '900 16px "Noto Sans TC", sans-serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(cur.lbl, cur.x, cur.y + 0.5);
        ctx.restore();
      }

    } else if (q.type === "DIRECTION_SNAP") {
      const cx = clamp(uPt.x, 76, W - 76);
      const cy = clamp(uPt.y - uPt.meterPx * 1.25, 76, H - 36);
      const dirs = [
        { ox: -48, oy: -12, ch: "◀" },
        { ox: 0,   oy: -52, ch: "▲" },
        { ox: 48,  oy: -12, ch: "▶" }
      ];
      dirs.forEach((d, idx) => {
        const isTarget = (idx === q.targetDir);
        const rad = isTarget ? (21 + pulse * 3) : 15;
        ctx.save();
        if (isTarget) { ctx.shadowColor = "#FACC15"; ctx.shadowBlur = 18; }
        ctx.fillStyle = isTarget ? "#FACC15" : "rgba(15,23,42,0.88)";
        ctx.strokeStyle = isTarget ? "#FFFFFF" : "#64748B";
        ctx.lineWidth = isTarget ? 3 : 1.6;
        ctx.beginPath(); ctx.arc(cx + d.ox, cy + d.oy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isTarget ? "#111827" : "#CBD5E1";
        ctx.font = `900 ${isTarget ? 18 : 13}px sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(d.ch, cx + d.ox, cy + d.oy + 1);
        ctx.restore();
      });

    } else if (q.type === "MASH_CLASH") {
      const bw = clamp(Math.round(W * 0.30), 112, 152);
      const bh = 18;
      const bx = clamp(uPt.x - bw * 0.5, 14, W - bw - 14);
      const by = clamp(uPt.y - Math.max(82, uPt.meterPx * 2.55), 16, H - bh - 16);
      const pw = clamp(q.power || 0, 0, 1);
      const win = pw >= 0.76;

      ctx.save();
      ctx.shadowColor = win ? "#4ADE80" : "#F59E0B";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "rgba(8,12,22,0.94)";
      ctx.strokeStyle = win ? "#4ADE80" : "#FACC15";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = win ? "#22C55E" : "#F59E0B";
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, Math.max(4, (bw - 4) * pw), bh - 4, 4); ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bx + bw * 0.76 - 1.5, by - 4, 3, bh + 8);
    }
    ctx.restore();
  }

  global.MatchV3QTE = { drawOnCourtQTE };
})(window);
