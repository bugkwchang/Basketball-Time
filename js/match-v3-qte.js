/* Basketball Time v3.0 — On-Court Real-Time QTE Overlay Module */
(function (global) {
  "use strict";

  function drawOnCourtQTE(ctx, Match, proj, dx, dy, dw, dh) {
    if (!Match || Match.phase !== "QTE" || !Match.qte || !Match.userPlayer) return;
    const q = Match.qte;
    const uPt = proj(Match.userPlayer.x, Match.userPlayer.y);
    const rimR = global.MatchV3VFX ? global.MatchV3VFX.RIM_R : { u: 0.9094, v: 0.4089 };

    ctx.save();
    if (q.type === "SHOT_ARC") {
      // Vertical NBA/Slam Dunk green/gold sweet-spot release bar right beside the shooter!
      const mx = Math.min(dx + dw - 18, uPt.x + Math.max(22, uPt.meterPx * 0.92));
      const mh = Math.max(54, uPt.meterPx * 1.95);
      const mw = 9;
      const my = Math.max(12, uPt.y - Math.max(66, uPt.meterPx * 2.45));

      ctx.fillStyle = "rgba(10,14,23,0.92)";
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 4);
      ctx.fill();
      ctx.stroke();

      const gTop = my + mh * (1 - q.goodEnd), gH = mh * (q.goodEnd - q.goodStart);
      ctx.fillStyle = "rgba(250,204,21,0.55)";
      ctx.fillRect(mx + 1, gTop, mw - 2, gH);

      const pTop = my + mh * (1 - q.perfEnd), pH = mh * (q.perfEnd - q.perfStart);
      ctx.fillStyle = "#22C55E";
      ctx.fillRect(mx + 1, pTop, mw - 2, pH);

      const py = my + mh * (1 - Math.max(0, Math.min(1, q.pos || 0)));
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(mx - 3, py - 2, mw + 6, 4);
    } else if (q.type === "RING_TIMING" || q.type === "DOUBLE_RING") {
      // Shrinking golden timing ring right over rim (offense) or clash point (defense)
      const isOff = Match.selectedAction && Match.selectedAction.side === "OFFENSE";
      const tx = isOff ? (dx + rimR.u * dw) : uPt.x;
      const ty = isOff ? (dy + rimR.v * dh) : (uPt.y - uPt.meterPx * 1.5);
      const maxR = Math.max(40, dh * 0.075);
      const tR = maxR * (q.targetR || 0.35);
      const cR = maxR * Math.max(0.08, q.ringR || 0.5);
      const inPerf = Math.abs((q.ringR || 0) - (q.targetR || 0.35)) <= (q.perfTol || 0.06);

      ctx.strokeStyle = inPerf ? "#4ADE80" : "#FACC15";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, tR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tx, ty, cR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (q.type === "DIRECTION_SNAP") {
      // 3 crisp directional tactical pips around the user
      const dirs = [
        { ox: -28, oy: -26, ch: "◀" },
        { ox: 0,   oy: -44, ch: "▲" },
        { ox: 28,  oy: -26, ch: "▶" }
      ];
      dirs.forEach((d, idx) => {
        const isTarget = (idx === q.targetDir);
        ctx.fillStyle = isTarget ? "#FACC15" : "rgba(15,23,42,0.82)";
        ctx.strokeStyle = isTarget ? "#FFFFFF" : "#64748B";
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.beginPath();
        ctx.arc(uPt.x + d.ox, uPt.y - uPt.meterPx * 1.1 + d.oy, isTarget ? 12 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isTarget ? "#111827" : "#CBD5E1";
        ctx.font = "900 10px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.ch, uPt.x + d.ox, uPt.y - uPt.meterPx * 1.1 + d.oy);
      });
    } else if (q.type === "MASH_CLASH") {
      const bw = 66, bh = 9, bx = uPt.x - bw * 0.5, by = uPt.y - Math.max(72, uPt.meterPx * 2.6);
      ctx.fillStyle = "rgba(10,14,23,0.92)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = (q.power || 0) >= 0.76 ? "#4ADE80" : "#F59E0B";
      ctx.fillRect(bx + 1, by + 1, (bw - 2) * Math.max(0, Math.min(1, q.power || 0)), bh - 2);
      // 76% gold threshold marker
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(bx + bw * 0.76, by - 2, 2, bh + 4);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx, by, bw, bh);
    }
    ctx.restore();
  }

  global.MatchV3QTE = { drawOnCourtQTE };
})(window);
