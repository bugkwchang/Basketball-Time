/* Basketball Time v3.1.0 — Unified Enlarged On-Court QTE Overlay (First-Time Prep Guide + Eye-Level Feedback Anchors) */
(function (global) {
  "use strict";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  const PREP_GUIDE = {
    SHOT_ARC:       { title: "🎯 弧線出手判定", tip: "【操作】白條滑過綠色最高點 → 立刻點擊球場或按 SPACE！" },
    RING_TIMING:    { title: "💥 縮圈精準鎖定", tip: "【操作】白圈縮至與金環重疊瞬間 → 點擊球場或按 SPACE！" },
    DOUBLE_RING:    { title: "⚡ 二段時機縮圈", tip: "【操作】連續抓準金環 2 次：① 起跳假動作 → ② 加速終結！" },
    DOUBLE_TAP:     { title: "💪 連續雙擊搶板", tip: "【操作】縮圈對準金環快點 2 下：① 卡位起跳 → ② 高空收板！" },
    DIRECTION_SNAP: { title: "🧭 三路方向判斷", tip: "【操作】看準金色亮起方向 → 立刻點擊對應方向或按 ← ↑ →！" },
    MASH_CLASH:     { title: "💪 極限角力連打", tip: "【操作】狂點球場／下方按鈕或連按 SPACE，把能量推過金線！" },
    DUAL_SNAP:      { title: "⚡ 雙點快速鎖定", tip: "【操作】依序快速點擊場上 ① → ② 紅點（或按 SPACE）！" }
  };

  function drawOnCourtQTE(ctx, Match, proj, dx, dy, dw, dh, viewW, viewH) {
    if (!Match || Match.phase !== "QTE" || !Match.qte || !Match.userPlayer) return;
    const q = Match.qte;
    const uPt = proj(Match.userPlayer.x, Match.userPlayer.y);
    const rimR = global.MatchV3VFX ? global.MatchV3VFX.RIM_R : { u: 0.9094, v: 0.4089 };
    const W = viewW || ctx.canvas.width || 480;
    const H = viewH || ctx.canvas.height || 300;
    const nowMs = performance.now();
    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.014);

    ctx.save();

    // On-Court Prep Countdown & Clear Operation Guide Banner
    if (q.awaitingStart) {
      const g = PREP_GUIDE[q.type] || { title: "🎯 動作判定", tip: "【操作】準備好後點擊球場或下方按鈕開始！" };
      const isAuto = !q.isFirstTutorial && Number.isFinite(q.prepTotalSec) && q.prepTotalSec > 0;
      const leftS = isAuto ? Math.max(0, q.prepLeftSec || 0) : 0;
      const prog = isAuto ? clamp(leftS / q.prepTotalSec, 0, 1) : 1;
      const bw = clamp(Math.round(W * 0.88), 252, 412);
      const bh = isAuto ? 76 : 70;
      const bx = (W - bw) * 0.5;
      const by = clamp(H - bh - 12, 12, H - bh - 8);

      ctx.save();
      ctx.shadowColor = "rgba(250, 204, 21, 0.48)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(12, 16, 28, 0.94)";
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
      ctx.restore();

      const badgeTxt = isAuto ? `⏱ 預備 ${leftS.toFixed(1)}s` : "首次教學 · 點擊開始";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#FACC15";
      ctx.font = `900 ${clamp(Math.round(W * 0.036), 13.5, 16)}px "Noto Sans TC", sans-serif`;
      ctx.fillText(`${g.title}  ·  ${badgeTxt}`, W * 0.5, by + 22, bw - 20);

      ctx.fillStyle = "#FAF7F0";
      ctx.font = `800 ${clamp(Math.round(W * 0.030), 11.5, 13.5)}px "Noto Sans TC", sans-serif`;
      ctx.fillText(g.tip, W * 0.5, by + 48, bw - 20);

      if (isAuto) {
        const barX = bx + 14, barY = by + bh - 11, barW = bw - 28, barH = 5;
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 3); ctx.fill();
        ctx.fillStyle = leftS <= 0.45 ? "#4ADE80" : "#FACC15";
        ctx.beginPath(); ctx.roundRect(barX, barY, Math.max(4, barW * prog), barH, 3); ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (q.type === "SHOT_ARC") {
      const mh = clamp(Math.round(H * 0.54), 108, 176);
      const mw = clamp(Math.round(W * 0.042), 18, 26);
      const preferRight = (uPt.x + 56 + mw) < (W - 14);
      const rawX = preferRight ? (uPt.x + Math.max(34, uPt.meterPx * 1.05)) : (uPt.x - Math.max(34, uPt.meterPx * 1.05) - mw);
      const mx = clamp(rawX, 14, W - mw - 14);
      const my = clamp(uPt.y - mh * 0.90, 26, H - mh - 18);
      q._fxCenter = { x: mx + mw * 0.5, y: my + mh * 0.45 };

      const pos = clamp(q.pos || 0, 0, 1);
      const inPerf = pos >= q.perfStart && pos <= q.perfEnd;
      const inGood = pos >= q.goodStart && pos <= q.goodEnd;

      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FACC15";
      ctx.shadowBlur = inPerf ? 20 : 12;
      ctx.fillStyle = "rgba(8,12,22,0.94)";
      ctx.strokeStyle = inPerf ? "#4ADE80" : "#FACC15";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const gTop = my + mh * (1 - q.goodEnd);
      const gH = Math.max(4, mh * (q.goodEnd - q.goodStart));
      ctx.fillStyle = "rgba(250,204,21,0.65)";
      ctx.fillRect(mx + 2, gTop, mw - 4, gH);

      const pTop = my + mh * (1 - q.perfEnd);
      const pH = Math.max(4, mh * (q.perfEnd - q.perfStart));
      ctx.fillStyle = "#22C55E";
      ctx.fillRect(mx + 2, pTop, mw - 4, pH);

      const pMid = pTop + pH * 0.5;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(mx + 2, pMid - 1, mw - 4, 2);

      const py = my + mh * (1 - pos);
      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FFFFFF";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#0B0F19";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(mx - 7, py - 4, mw + 14, 8, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const tagTxt = inPerf ? "★ 最高點!" : (inGood ? "出手!" : "壓腕");
      ctx.font = `900 ${clamp(Math.round(W * 0.028), 11, 14)}px "Noto Sans TC", sans-serif`;
      const tw = ctx.measureText(tagTxt).width + 14;
      const tx = clamp(mx + mw * 0.5 - tw * 0.5, 8, W - tw - 8);
      const ty = Math.max(6, my - 23);
      ctx.fillStyle = inPerf ? "#16A34A" : "rgba(15,23,42,0.94)";
      ctx.strokeStyle = inPerf ? "#BBF7D0" : "#FACC15";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(tx, ty, tw, 19, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(tagTxt, tx + tw * 0.5, ty + 10);

    } else if (q.type === "RING_TIMING" || q.type === "DOUBLE_RING") {
      const isOff = Match.selectedAction && Match.selectedAction.side === "OFFENSE";
      const rawTx = isOff ? ((dx + rimR.u * dw) * 0.42 + uPt.x * 0.58) : uPt.x;
      const rawTy = isOff ? ((dy + rimR.v * dh) * 0.42 + (uPt.y - uPt.meterPx * 1.45) * 0.58) : (uPt.y - uPt.meterPx * 1.45);
      const maxR = clamp(Math.round(Math.min(W, H) * 0.27), 64, 96);
      const tx = clamp(rawTx, maxR + 14, W - maxR - 14);
      const ty = clamp(rawTy, maxR + 14, H - maxR - 14);
      q._fxCenter = { x: tx, y: ty };

      const tR = maxR * (q.targetR || 0.35);
      const cR = maxR * Math.max(0.08, q.ringR || 0.5);
      const diff = Math.abs((q.ringR || 0) - (q.targetR || 0.35));
      const inPerf = diff <= (q.perfTol || 0.06);
      const inGood = diff <= (q.goodTol || 0.12);

      ctx.fillStyle = "rgba(8,12,22,0.44)";
      ctx.beginPath(); ctx.arc(tx, ty, maxR * 0.94, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.shadowColor = inPerf ? "#4ADE80" : "#FACC15";
      ctx.shadowBlur = inPerf ? 22 : 14;
      ctx.strokeStyle = inPerf ? "#4ADE80" : (inGood ? "#FDE047" : "#F59E0B");
      ctx.lineWidth = inPerf ? 7.5 : 5.5;
      ctx.beginPath(); ctx.arc(tx, ty, tR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = "#FFFFFF";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(tx, ty, cR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      const lbl = q.type === "DOUBLE_RING" ? (q.stage === 1 ? "① 起跳" : "② 終結!") : (inPerf ? "★ 鎖定" : "點擊鎖定");
      ctx.font = `900 ${clamp(Math.round(W * 0.032), 12, 16)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.8;
      ctx.strokeText(lbl, tx, ty);
      ctx.fillStyle = inPerf ? "#4ADE80" : (q.stage === 2 ? "#FB7185" : "#FDE047");
      ctx.fillText(lbl, tx, ty);

    } else if (q.type === "DOUBLE_TAP") {
      const maxR = clamp(Math.round(Math.min(W, H) * 0.26), 60, 88);
      const tx = clamp(uPt.x, maxR + 14, W - maxR - 14);
      const ty = clamp(uPt.y - uPt.meterPx * 1.45, maxR + 14, H - maxR - 14);
      q._fxCenter = { x: tx, y: ty };

      ctx.fillStyle = "rgba(8,12,22,0.46)";
      ctx.beginPath(); ctx.arc(tx, ty, maxR * 0.90, 0, Math.PI * 2); ctx.fill();

      if (q.stage === 1) {
        const tR = maxR * (q.targetR || 0.36);
        const cR = maxR * Math.max(0.08, q.ringR || 0.5);
        const inPerf = Math.abs((q.ringR || 0) - (q.targetR || 0.36)) <= (q.perfTol || 0.07);
        ctx.strokeStyle = inPerf ? "#4ADE80" : "#FACC15";
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(tx, ty, tR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(tx, ty, cR, 0, Math.PI * 2); ctx.stroke();
        ctx.font = `900 ${clamp(Math.round(W * 0.030), 12, 16)}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.5;
        ctx.strokeText("① 起跳", tx, ty);
        ctx.fillStyle = inPerf ? "#4ADE80" : "#FACC15";
        ctx.fillText("① 起跳", tx, ty);
      } else {
        const frac = clamp((q.tap2Left || 0) / Math.max(0.1, q.tap2Max || 0.54), 0, 1);
        const rPulse = maxR * (0.48 + pulse * 0.08);
        ctx.strokeStyle = "rgba(74,222,128,0.32)";
        ctx.lineWidth = 7.5;
        ctx.beginPath(); ctx.arc(tx, ty, rPulse, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.shadowColor = "#4ADE80"; ctx.shadowBlur = 14;
        ctx.strokeStyle = "#4ADE80";
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(tx, ty, rPulse, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac); ctx.stroke();
        ctx.restore();
        ctx.font = `900 ${clamp(Math.round(W * 0.032), 13, 17)}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3.8;
        ctx.strokeText("② 快按收板!", tx, ty);
        ctx.fillStyle = "#4ADE80";
        ctx.fillText("② 快按收板!", tx, ty);
      }

    } else if (q.type === "DUAL_SNAP") {
      const nodes = Array.isArray(q.nodes) ? q.nodes : [];
      const cx = clamp(uPt.x, 94, W - 94);
      const cy = clamp(uPt.y - uPt.meterPx * 1.35, 64, H - 50);
      const pts = [
        { x: clamp(cx - 52, 34, W - 34), y: clamp(cy - 10, 34, H - 34), lbl: "①" },
        { x: clamp(cx + 52, 34, W - 34), y: clamp(cy - 26, 34, H - 34), lbl: "②" }
      ];
      q._screenNodes = pts.map(pt => ({ nx: pt.x / Math.max(1, W), ny: pt.y / Math.max(1, H) }));
      q._fxCenter = { x: cx, y: cy - 18 };

      if (nodes.length >= 2) {
        const ratio = clamp((q.nodeTimer || 0) / Math.max(0.1, q.maxNodeTime || 0.8), 0, 1);
        const curIdx = q.step === 0 ? 0 : 1;
        const cur = pts[curIdx];
        const nxt = pts[1];

        if (curIdx === 0) {
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = "rgba(250,204,21,0.6)";
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(cur.x, cur.y); ctx.lineTo(nxt.x, nxt.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(15,23,42,0.82)";
          ctx.strokeStyle = "rgba(250,247,240,0.5)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(nxt.x, nxt.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(250,247,240,0.75)";
          ctx.font = '900 14px "Noto Sans TC", sans-serif';
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("②", nxt.x, nxt.y + 0.5);
          ctx.restore();
        }

        const baseR = 23;
        ctx.save();
        ctx.shadowColor = "#FACC15"; ctx.shadowBlur = 18;
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cur.x, cur.y, baseR + ratio * 24, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#C81E1E";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cur.x, cur.y, baseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = '900 18px "Noto Sans TC", sans-serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(cur.lbl, cur.x, cur.y + 0.5);
        ctx.restore();
      }

    } else if (q.type === "DIRECTION_SNAP") {
      const cx = clamp(uPt.x, 86, W - 86);
      const cy = clamp(uPt.y - uPt.meterPx * 1.25, 84, H - 40);
      const dirs = [
        { ox: -56, oy: -10, ch: "◀" },
        { ox: 0,   oy: -58, ch: "▲" },
        { ox: 56,  oy: -10, ch: "▶" }
      ];
      q._screenDirs = dirs.map(d => ({ nx: (cx + d.ox) / Math.max(1, W), ny: (cy + d.oy) / Math.max(1, H) }));
      q._fxCenter = { x: cx, y: cy - 26 };

      const ratio = clamp((q.timeLeft || 0) / Math.max(0.1, q.maxTime || 0.9), 0, 1);
      dirs.forEach((d, idx) => {
        const isTarget = (idx === q.targetDir);
        const rad = isTarget ? (24 + pulse * 3) : 17;
        ctx.save();
        if (isTarget) { ctx.shadowColor = "#FACC15"; ctx.shadowBlur = 20; }
        ctx.fillStyle = isTarget ? "#FACC15" : "rgba(15,23,42,0.88)";
        ctx.strokeStyle = isTarget ? "#FFFFFF" : "#64748B";
        ctx.lineWidth = isTarget ? 3.2 : 1.8;
        ctx.beginPath(); ctx.arc(cx + d.ox, cy + d.oy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isTarget ? "#111827" : "#CBD5E1";
        ctx.font = `900 ${isTarget ? 20 : 14}px sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(d.ch, cx + d.ox, cy + d.oy + 1);
        ctx.restore();
      });

      const barW = 132, barH = 7, barX = clamp(cx - barW * 0.5, 10, W - barW - 10), barY = clamp(cy + 24, 10, H - 14);
      ctx.fillStyle = "rgba(8,12,22,0.9)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = ratio >= 0.42 ? "#FACC15" : "#EF4444";
      ctx.fillRect(barX, barY, barW * ratio, barH);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(barX + barW * 0.42 - 1, barY - 2, 2, barH + 4);

    } else if (q.type === "MASH_CLASH") {
      const bw = clamp(Math.round(W * 0.38), 130, 186);
      const bh = 22;
      const bx = clamp(uPt.x - bw * 0.5, 14, W - bw - 14);
      const by = clamp(uPt.y - Math.max(88, uPt.meterPx * 2.55), 24, H - bh - 16);
      q._fxCenter = { x: bx + bw * 0.5, y: by };
      const pw = clamp(q.power || 0, 0, 1);
      const win = pw >= 0.76;

      ctx.save();
      ctx.shadowColor = win ? "#4ADE80" : "#F59E0B";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(8,12,22,0.94)";
      ctx.strokeStyle = win ? "#4ADE80" : "#FACC15";
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = win ? "#22C55E" : "#F59E0B";
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, Math.max(4, (bw - 4) * pw), bh - 4, 5); ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bx + bw * 0.76 - 1.5, by - 4, 3, bh + 8);

      ctx.font = '900 11.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.strokeStyle = "#0B0F19"; ctx.lineWidth = 3;
      const clashTxt = `連點發力 ${Math.round(pw * 100)}%`;
      ctx.strokeText(clashTxt, bx + bw * 0.5, by - 5);
      ctx.fillStyle = win ? "#4ADE80" : "#FACC15";
      ctx.fillText(clashTxt, bx + bw * 0.5, by - 5);
    }
    ctx.restore();
  }

  global.MatchV3QTE = { drawOnCourtQTE };
})(window);
