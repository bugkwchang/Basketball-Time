/**
 * 籃球時光 — 《經典傳奇盃》8 強單敗淘汰賽引擎與介面 (V3.2.0)
 * 特色：
 * 1. 嚴格唯讀讀取 BasketballTimeDB 3 個存檔槽（支援現役與退役任何角色）
 * 2. 8 支歷史最強經典隊伍，內建一鍵切換「真實球星名 ⇄ 架空傳奇名」
 * 3. 互動 4 節賽事 + 關鍵 QTE 鎖定 + 手感發燙賭注 + 0.55s 防誤觸結算鎖
 * 4. 串接 BTLegendsLeaderboard（Supabase 全服總榜 / 下克上榜 / 各隊王座 / 離線補傳）
 */
(function (global) {
  "use strict";

  const DATA_URL = "./data/legends_league.json";
  const CAREER_DB_NAME = "BasketballTimeDB";
  const CAREER_STORE = "saves";
  const SLOT_COUNT = 3;

  // ---------- 簡易 Web Audio 音效合成（不依賴外部音檔，離線 APK 也能響） ----------
  let _audioCtx = null;
  function getAudioCtx() {
    try {
      if (!_audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) _audioCtx = new AC();
      }
      if (_audioCtx && _audioCtx.state === "suspended") _audioCtx.resume();
      return _audioCtx;
    } catch (_) { return null; }
  }

  function playTone(freq, dur, type, gainVal, slideTo) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(gainVal || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch (_) {}
  }

  const SFX = {
    tap: () => playTone(520, 0.06, "triangle", 0.08, 660),
    perfect: () => { playTone(660, 0.10, "triangle", 0.14, 990); setTimeout(() => playTone(1180, 0.18, "sine", 0.14, 1320), 70); },
    good: () => playTone(587, 0.12, "triangle", 0.11, 784),
    miss: () => playTone(190, 0.18, "sawtooth", 0.10, 120),
    win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.16, "triangle", 0.12), i * 85)); },
    lose: () => { [392, 349, 294].forEach((f, i) => setTimeout(() => playTone(f, 0.18, "sawtooth", 0.09), i * 110)); }
  };

  // ---------- 樣式注入（日系熱血漫畫風格，手機 9:16 友善） ----------
  function injectStyles() {
    if (document.getElementById("bt-legends-cup-style")) return;
    const st = document.createElement("style");
    st.id = "bt-legends-cup-style";
    st.textContent = `
      .lc-backdrop {
        position: fixed; inset: 0; z-index: 9800;
        background: rgba(15, 23, 42, 0.86);
        backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center;
        padding: 8px; box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Noto Sans TC", "PingFang TC", sans-serif;
      }
      .lc-backdrop.hidden { display: none !important; }
      .lc-shell {
        width: 100%; max-width: 460px; max-height: 94vh;
        background: #FFFDF7; color: #111827;
        border: 3px solid #111827; border-radius: 16px;
        box-shadow: 0 12px 32px rgba(0,0,0,0.45), 4px 4px 0 #111827;
        display: flex; flex-direction: column; overflow: hidden;
      }
      .lc-header {
        background: linear-gradient(135deg, #111827 0%, #1F2937 60%, #7C2D12 100%);
        color: #FFFDF7; padding: 10px 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        border-bottom: 3px solid #111827; flex-shrink: 0;
      }
      .lc-title-wrap { display: flex; flex-direction: column; min-width: 0; }
      .lc-title { font-size: 16px; font-weight: 900; letter-spacing: 0.5px; color: #FDE047; line-height: 1.15; }
      .lc-sub { font-size: 11px; color: #E5E7EB; opacity: 0.9; }
      .lc-header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .lc-pill-btn {
        background: #FDE047; color: #111827; border: 2px solid #111827;
        border-radius: 999px; padding: 4px 9px; font-size: 11px; font-weight: 900;
        cursor: pointer; white-space: nowrap;
      }
      .lc-pill-btn.fictional { background: #38BDF8; color: #0F172A; }
      .lc-close-btn {
        background: #EF4444; color: #FFF; border: 2px solid #111827;
        border-radius: 8px; width: 30px; height: 30px; font-weight: 900;
        font-size: 15px; cursor: pointer; display: flex; align-items: center; justify-content: center;
      }
      .lc-nav {
        display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
        padding: 8px 10px 6px; background: #F3EFE6; border-bottom: 2px solid #111827;
        flex-shrink: 0;
      }
      .lc-nav-btn {
        padding: 7px 6px; border: 2px solid #111827; border-radius: 10px;
        background: #FFF; font-size: 12.5px; font-weight: 900; cursor: pointer;
        color: #111827; transition: transform 0.08s;
      }
      .lc-nav-btn.active { background: #111827; color: #FDE047; box-shadow: 2px 2px 0 #D97706; }
      .lc-body {
        padding: 10px 12px 14px; overflow-y: auto; flex: 1;
        -webkit-overflow-scrolling: touch;
      }
      .lc-sec-title {
        font-size: 12.5px; font-weight: 900; color: #111827;
        display: flex; align-items: center; justify-content: space-between;
        margin: 8px 0 6px; padding-bottom: 3px; border-bottom: 2px dashed #CBD5E1;
      }
      .lc-sec-title:first-child { margin-top: 0; }
      .lc-slot-list { display: flex; flex-direction: column; gap: 6px; }
      .lc-card {
        border: 2px solid #111827; border-radius: 10px; padding: 8px 10px;
        background: #FFF; cursor: pointer; transition: all 0.12s;
        position: relative;
      }
      .lc-card.selected {
        background: #FEF9C3; border-color: #B45309;
        box-shadow: 3px 3px 0 #111827;
      }
      .lc-card-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .lc-ovr-badge {
        background: #111827; color: #FDE047; font-weight: 900; font-size: 13px;
        padding: 3px 8px; border-radius: 8px; flex-shrink: 0;
      }
      .lc-team-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
      .lc-team-card {
        border: 2px solid #111827; border-radius: 10px; padding: 7px 8px;
        background: #FFF; cursor: pointer; display: flex; flex-direction: column; gap: 3px;
      }
      .lc-team-card.selected {
        background: #FEF3C7; box-shadow: 3px 3px 0 #111827; border-color: #B45309;
      }
      .lc-team-head { display: flex; align-items: center; justify-content: space-between; font-weight: 900; font-size: 12.5px; }
      .lc-team-trio { font-size: 10.5px; color: #475569; line-height: 1.25; }
      .lc-mult-tag {
        display: inline-block; font-size: 10.5px; font-weight: 900;
        padding: 1px 6px; border-radius: 6px; background: #DCFCE7; color: #166534;
        border: 1px solid #86EFAC;
      }
      .lc-role-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 4px; }
      .lc-summary-box {
        margin-top: 10px; padding: 9px 10px; border-radius: 10px;
        background: #111827; color: #FFF; border: 2px solid #111827;
        font-size: 12px; display: flex; flex-direction: column; gap: 4px;
      }
      .lc-cta {
        width: 100%; margin-top: 10px; padding: 12px;
        border: 2.5px solid #111827; border-radius: 12px;
        background: linear-gradient(180deg, #F59E0B 0%, #D97706 100%);
        color: #111827; font-size: 15px; font-weight: 900;
        box-shadow: 3px 3px 0 #111827; cursor: pointer;
      }
      .lc-cta.primary { background: linear-gradient(180deg, #EF4444 0%, #B91C1C 100%); color: #FFF; }
      .lc-cta.dark { background: #111827; color: #FDE047; }
      .lc-cta:disabled { opacity: 0.55; cursor: not-allowed; box-shadow: none; }

      /* 對陣圖 */
      .lc-bracket { display: flex; flex-direction: column; gap: 10px; }
      .lc-round-box { border: 2px solid #111827; border-radius: 10px; padding: 8px; background: #FFF; }
      .lc-round-lbl { font-size: 11.5px; font-weight: 900; color: #B91C1C; margin-bottom: 6px; }
      .lc-matchup-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      .lc-matchup {
        border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 6px; font-size: 11.5px;
        background: #F8FAFC;
      }
      .lc-matchup.mine { border: 2px solid #D97706; background: #FFFBEB; }
      .lc-m-row { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
      .lc-m-row.win { font-weight: 900; color: #111827; }
      .lc-m-row.lose { opacity: 0.52; text-decoration: line-through; }

      /* 比賽互動場 */
      .lc-scoreboard {
        background: #111827; color: #FFF; border-radius: 12px; padding: 10px;
        border: 2.5px solid #111827; box-shadow: 3px 3px 0 #D97706;
      }
      .lc-sb-top { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #FDE047; font-weight: 900; margin-bottom: 6px; }
      .lc-sb-main { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; text-align: center; gap: 6px; }
      .lc-sb-team { font-size: 12.5px; font-weight: 900; }
      .lc-sb-score { font-size: 28px; font-weight: 900; letter-spacing: 1px; color: #FDE047; }
      .lc-box-strip {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 8px;
        background: #1F2937; border-radius: 8px; padding: 5px; text-align: center; font-size: 11px;
      }
      .lc-box-strip b { display: block; font-size: 14px; color: #38BDF8; }
      .lc-tactics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; }
      .lc-tac-btn {
        border: 2px solid #111827; border-radius: 9px; padding: 6px 4px; background: #FFF;
        font-size: 11.5px; font-weight: 900; cursor: pointer; text-align: center;
      }
      .lc-tac-btn.active { background: #FEF08A; box-shadow: 2px 2px 0 #111827; }
      .lc-qte-stage {
        margin-top: 10px; border: 2.5px solid #111827; border-radius: 12px; padding: 10px;
        background: linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%);
      }
      .lc-qte-title { font-size: 13px; font-weight: 900; color: #991B1B; margin-bottom: 4px; }
      .lc-qte-desc { font-size: 11.5px; color: #374151; margin-bottom: 8px; }
      .lc-qte-bar-wrap {
        position: relative; height: 34px; border-radius: 999px;
        background: #1F2937; border: 2.5px solid #111827; overflow: hidden;
        user-select: none; touch-action: manipulation; cursor: pointer;
      }
      .lc-qte-good {
        position: absolute; top: 0; bottom: 0; background: #22C55E; opacity: 0.82;
      }
      .lc-qte-perfect {
        position: absolute; top: 0; bottom: 0; background: #FACC15;
        box-shadow: 0 0 10px #FDE047;
      }
      .lc-qte-cursor {
        position: absolute; top: 2px; bottom: 2px; width: 7px; border-radius: 4px;
        background: #FFF; border: 1.5px solid #111827; transform: translateX(-50%);
      }
      .lc-log {
        margin-top: 8px; border: 2px solid #111827; border-radius: 10px;
        background: #FFF; padding: 7px 9px; max-height: 125px; overflow-y: auto;
        font-size: 11.5px; display: flex; flex-direction: column; gap: 4px;
      }
      .lc-log-item { border-left: 3px solid #CBD5E1; padding-left: 6px; line-height: 1.3; }
      .lc-log-item.good { border-color: #16A34A; font-weight: 700; }
      .lc-log-item.perfect { border-color: #D97706; background: #FEFCE8; font-weight: 900; }
      .lc-log-item.bad { border-color: #DC2626; color: #7F1D1D; }

      /* 排行榜 */
      .lc-lb-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 8px; }
      .lc-lb-tab {
        padding: 6px 4px; border: 2px solid #111827; border-radius: 8px;
        background: #FFF; font-size: 11.5px; font-weight: 900; cursor: pointer;
      }
      .lc-lb-tab.active { background: #111827; color: #FDE047; }
      .lc-lb-banner {
        font-size: 11px; padding: 6px 8px; border-radius: 8px; margin-bottom: 8px;
        background: #EFF6FF; border: 1.5px solid #93C5FD; color: #1E3A8A; line-height: 1.35;
      }
      .lc-lb-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 7px 8px; border: 1.5px solid #E2E8F0; border-radius: 9px;
        background: #FFF; margin-bottom: 5px; font-size: 12px;
      }
      .lc-lb-row.top1 { border-color: #D97706; background: #FFFBEB; }
      .lc-lb-row.mine { border: 2px solid #2563EB; background: #EFF6FF; }
      .lc-rank-num {
        width: 24px; height: 24px; border-radius: 7px; background: #111827; color: #FFF;
        font-weight: 900; font-size: 11.5px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .lc-lb-row.top1 .lc-rank-num { background: #D97706; color: #FFF; }
      .lc-input {
        width: 100%; box-sizing: border-box; padding: 9px 10px;
        border: 2px solid #111827; border-radius: 9px; font-size: 14px; font-weight: 700;
        background: #FFF; color: #111827;
      }
    `;
    document.head.appendChild(st);
  }

  // ---------- 工具函數 ----------
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function calcOvrFromPlayer(p) {
    if (!p) return 75;
    if (Number.isFinite(Number(p.ovr)) && Number(p.ovr) >= 40) {
      return clamp(Math.round(Number(p.ovr)), 40, 99);
    }
    const attrs = p.attrs || p.stats || p;
    const keys = ["threePt", "midRange", "inside", "playmaking", "perimDef", "intDef", "rebound", "speed", "vertical", "strength", "iq", "grit"];
    let sum = 0, cnt = 0;
    keys.forEach((k) => {
      if (Number.isFinite(Number(attrs[k]))) { sum += Number(attrs[k]); cnt++; }
    });
    return cnt ? clamp(Math.round(sum / cnt), 40, 99) : 75;
  }

  // 唯讀掃描 BasketballTimeDB 的 3 個存檔槽（含 localStorage 備份）
  async function readAllCareerSlots() {
    const slots = [];
    const readIdb = () => new Promise((resolve) => {
      if (!global.indexedDB) { resolve({}); return; }
      try {
        const req = indexedDB.open(CAREER_DB_NAME);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(CAREER_STORE)) { db.close(); resolve({}); return; }
          const out = {};
          const tx = db.transaction(CAREER_STORE, "readonly");
          const st = tx.objectStore(CAREER_STORE);
          for (let i = 1; i <= SLOT_COUNT; i++) {
            const r = st.get("career_slot_" + i);
            r.onsuccess = () => { if (r.result) out[i] = r.result; };
          }
          tx.oncomplete = () => { db.close(); resolve(out); };
          tx.onerror = () => { db.close(); resolve(out); };
        };
        req.onerror = () => resolve({});
      } catch (_) { resolve({}); }
    });

    const idbMap = await readIdb();
    for (let i = 1; i <= SLOT_COUNT; i++) {
      let raw = idbMap[i] || null;
      if (!raw) {
        try {
          const m = global.localStorage && global.localStorage.getItem("bt_save_mirror_slot_" + i);
          if (m) raw = JSON.parse(m);
        } catch (_) {}
      }
      if (raw && raw.player && raw.player.name) {
        const p = raw.player;
        const ovr = calcOvrFromPlayer(p);
        const pos = ["PG", "SG", "SF", "PF", "C"].includes(p.pos) ? p.pos : "SG";
        const attrs = p.attrs || p.stats || {};
        const skillsCount = Array.isArray(p.skills) ? p.skills.length : 0;
        const flagsCount = raw.flags ? Object.keys(raw.flags).filter((k) => raw.flags[k]).length : 0;
        const retired = !!(raw.retired || raw.isRetired || (raw.age && raw.age >= 38));
        slots.push({
          slot: i,
          isGuest: false,
          name: String(p.name).slice(0, 20),
          pos,
          ovr,
          age: Number(p.age || raw.age || 18),
          leagueLabel: (raw.league && (raw.league.name || raw.league.shortName)) || (retired ? "名人堂傳奇" : "生涯進行中"),
          retired,
          skillsCount,
          flagsCount,
          threePt: clamp(Number(attrs.threePt || ovr), 40, 99),
          inside: clamp(Number(attrs.inside || ovr), 40, 99),
          playmaking: clamp(Number(attrs.playmaking || ovr), 40, 99),
          def: clamp(Math.round(((Number(attrs.perimDef || ovr) + Number(attrs.intDef || ovr)) / 2)), 40, 99),
          clutch: clamp(Number(attrs.grit || attrs.iq || ovr), 40, 99)
        });
      }
    }

    // 若玩家正在進行當前未寫盤的記憶體生涯，補捉 window.state
    if (slots.length === 0 && global.state && global.state.player && global.state.player.name) {
      const p = global.state.player;
      const ovr = calcOvrFromPlayer(p);
      slots.push({
        slot: 0, isGuest: false, name: String(p.name).slice(0, 20),
        pos: ["PG", "SG", "SF", "PF", "C"].includes(p.pos) ? p.pos : "SG",
        ovr, age: Number(p.age || 18), leagueLabel: "當前進行中存檔",
        retired: false, skillsCount: Array.isArray(p.skills) ? p.skills.length : 0, flagsCount: 0,
        threePt: ovr, inside: ovr, playmaking: ovr, def: ovr, clutch: ovr
      });
    }

    // 若完全沒有任何存檔，提供一位「體驗新星」讓新玩家也能直接開玩
    if (slots.length === 0) {
      slots.push({
        slot: 0, isGuest: true, name: "傳奇試煉新星", pos: "SG", ovr: 78, age: 19,
        leagueLabel: "免存檔快速試玩（建立生涯後可帶自創角色上陣）",
        retired: false, skillsCount: 1, flagsCount: 0,
        threePt: 80, inside: 77, playmaking: 76, def: 75, clutch: 81
      });
    }
    return slots;
  }

  // ---------- 核心狀態 ----------
  const CUP = {
    leagueData: null,
    rosterMode: "real", // "real" | "fictional"
    tab: "play",        // "play" | "leaderboard"
    stage: "setup",     // "setup" | "bracket" | "match" | "result"
    slots: [],
    selectedSlotIdx: 0,
    selectedTeamId: "det04",
    roleType: "starter",
    bracket: null,      // { round: 0..2, qf: [], sf: [], final: null, eliminated: false, champion: false, history: [] }
    match: null,        // 當前單場狀態
    startedAt: 0,
    submitted: false,
    lbMode: "overall",  // "overall" | "underdog" | "team"
    lbTeamFilter: "ALL",
    qteRaf: null,
    antiMisclickUntil: 0
  };

  function getTeamName(team, short) {
    if (!team) return "";
    if (CUP.rosterMode === "fictional") return short ? team.shortFictional : team.fictionalName;
    return short ? team.shortReal : team.realName;
  }

  function getPlayerName(pl) {
    if (!pl) return "";
    return CUP.rosterMode === "fictional" ? pl.fictionalName : pl.realName;
  }

  function getTeamById(id) {
    if (!CUP.leagueData || !Array.isArray(CUP.leagueData.teams)) return null;
    return CUP.leagueData.teams.find((t) => t.id === id) || null;
  }

  function calcUnderdogMultiplier(team, playerOvr, roleType) {
    const base = team ? Number(team.teamMult || 1.0) : 1.0;
    // OVR 越低（例如 <= 85）帶隊奪冠的含金量越高
    const ovrBonus = playerOvr <= 80 ? 0.25 : (playerOvr <= 85 ? 0.16 : (playerOvr <= 90 ? 0.08 : 0));
    const roleBonus = roleType === "sixth_man" ? 0.05 : 0;
    return Number((base + ovrBonus + roleBonus).toFixed(2));
  }

  async function ensureDataLoaded() {
    if (CUP.leagueData) return CUP.leagueData;
    const res = await fetch(DATA_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error("無法載入經典聯賽資料");
    CUP.leagueData = await res.json();
    if (global.BTLegendsLeaderboard) {
      const savedMode = await global.BTLegendsLeaderboard.kvGet("roster_mode");
      if (savedMode === "fictional" || savedMode === "real") CUP.rosterMode = savedMode;
    }
    return CUP.leagueData;
  }

  // ---------- 8 強單敗淘汰賽生成 ----------
  function startNewTournament() {
    SFX.tap();
    const myPlayer = CUP.slots[CUP.selectedSlotIdx];
    const myTeam = getTeamById(CUP.selectedTeamId);
    if (!myPlayer || !myTeam) return;

    const others = CUP.leagueData.teams.filter((t) => t.id !== myTeam.id).slice();
    // 隨機洗牌其餘 7 隊
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }

    const qf = [
      { a: myTeam.id, b: others[0].id, sa: null, sb: null, winner: null, hasPlayer: true },
      { a: others[1].id, b: others[2].id, sa: null, sb: null, winner: null, hasPlayer: false },
      { a: others[3].id, b: others[4].id, sa: null, sb: null, winner: null, hasPlayer: false },
      { a: others[5].id, b: others[6].id, sa: null, sb: null, winner: null, hasPlayer: false }
    ];

    CUP.bracket = {
      round: 0, // 0=8強, 1=4強, 2=總決賽
      player: myPlayer,
      teamId: myTeam.id,
      roleType: CUP.roleType,
      mult: calcUnderdogMultiplier(myTeam, myPlayer.ovr, CUP.roleType),
      qf,
      sf: [
        { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false },
        { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false }
      ],
      final: { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false },
      wins: 0,
      eliminated: false,
      champion: false,
      totals: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, diff: 0, qtePerfects: 0, qteHits: 0, qteTotal: 0, games: 0 },
      history: []
    };
    CUP.startedAt = Date.now();
    CUP.submitted = false;
    CUP.stage = "bracket";
    render();
  }

  function simCpuMatch(teamAId, teamBId) {
    const a = getTeamById(teamAId);
    const b = getTeamById(teamBId);
    const pa = (a ? a.power : 94) + (Math.random() * 10 - 5);
    const pb = (b ? b.power : 94) + (Math.random() * 10 - 5);
    let sa = Math.round(92 + (pa - 90) * 1.4 + Math.random() * 14);
    let sb = Math.round(92 + (pb - 90) * 1.4 + Math.random() * 14);
    if (sa === sb) sa += (Math.random() < 0.5 ? 2 : -2);
    if (sa < sb && pa > pb + 4) { const t = sa; sa = sb; sb = t; }
    return { sa, sb, winner: sa > sb ? teamAId : teamBId };
  }

  function getCurrentPlayerMatchup() {
    const b = CUP.bracket;
    if (!b) return null;
    if (b.round === 0) return b.qf[0];
    if (b.round === 1) return b.sf[0];
    return b.final;
  }

  // ---------- 互動 4 節賽事引擎（含 QTE 與手感賭注） ----------
  function startNextRoundMatch() {
    SFX.tap();
    const m = getCurrentPlayerMatchup();
    if (!m) return;
    const oppId = m.a === CUP.bracket.teamId ? m.b : m.a;
    const myTeam = getTeamById(CUP.bracket.teamId);
    const oppTeam = getTeamById(oppId);
    const oppAce = oppTeam.roster.slice().sort((x, y) => y.ovr - x.ovr)[0];

    CUP.match = {
      round: CUP.bracket.round,
      roundName: ["8 強淘汰賽", "4 強準決賽", "經典總決賽"][CUP.bracket.round],
      myTeam,
      oppTeam,
      oppAce,
      quarter: 1,
      myScore: 0,
      oppScore: 0,
      tactic: "space", // "space" | "paint" | "lock"
      streak: 0,
      heatBet: false,
      stats: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, qtePerfects: 0, qteHits: 0, qteTotal: 0 },
      log: [
        { type: "", text: `📣 【${["8 強戰", "4 強戰", "總決賽"][CUP.bracket.round]}】跳球開打！對手王牌：${getPlayerName(oppAce)}（OVR ${oppAce.ovr}）` }
      ],
      qte: null,
      finished: false
    };
    CUP.stage = "match";
    render();
    triggerQuarterQTE();
  }

  function triggerQuarterQTE() {
    const match = CUP.match;
    if (!match || match.finished) return;
    stopQteLoop();

    const p = CUP.bracket.player;
    const q = match.quarter;
    const isClutch = q >= 4;
    const scenarios = [
      { key: "three", title: isClutch ? "🔥 讀秒致命三分！" : "🎯 外線空檔三分", desc: "抓準出手最高點點擊鎖定！" },
      { key: "drive", title: isClutch ? "💥 關鍵切入強攻禁區！" : "⚡ 擋拆撕裂防線", desc: "抓準起跳瞬間點擊完成終結！" },
      { key: "def", title: isClutch ? "🛡️ 鎖死對手王牌最後一擊！" : "✋ 關鍵協防抄截／封阻", desc: "抓準對手收球破綻點擊封鎖！" }
    ];
    let sc = scenarios[Math.floor(Math.random() * scenarios.length)];
    if (match.tactic === "space") sc = scenarios[0];
    else if (match.tactic === "paint") sc = scenarios[1];
    else if (match.tactic === "lock" && q % 2 === 0) sc = scenarios[2];

    // 依角色屬性與難度動態調整綠區/金區寬度
    const relevantStat = sc.key === "three" ? p.threePt : (sc.key === "drive" ? p.inside : p.def);
    const perfectW = clamp(10 + (relevantStat - 75) * 0.22 - (match.heatBet ? 3 : 0), 7, 16);
    const goodW = clamp(28 + (relevantStat - 75) * 0.35 - (match.heatBet ? 5 : 0), 18, 38);
    const center = 35 + Math.random() * 30;
    const speed = (isClutch ? 1.55 : 1.25) + CUP.bracket.round * 0.14 + (match.heatBet ? 0.22 : 0);

    match.qte = {
      scenario: sc,
      center,
      goodLeft: center - goodW / 2,
      goodW,
      perfectLeft: center - perfectW / 2,
      perfectW,
      pos: 5,
      dir: 1,
      speed,
      locked: false,
      resultText: ""
    };

    render();
    startQteLoop();
  }

  function stopQteLoop() {
    if (CUP.qteRaf) {
      cancelAnimationFrame(CUP.qteRaf);
      CUP.qteRaf = null;
    }
  }

  function startQteLoop() {
    stopQteLoop();
    let lastTs = performance.now();
    const tick = (now) => {
      const m = CUP.match;
      if (!m || !m.qte || m.qte.locked || CUP.stage !== "match") {
        CUP.qteRaf = null;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      m.qte.pos += m.qte.dir * m.qte.speed * 78 * dt;
      if (m.qte.pos >= 97) { m.qte.pos = 97; m.qte.dir = -1; }
      else if (m.qte.pos <= 3) { m.qte.pos = 3; m.qte.dir = 1; }

      const cur = document.getElementById("lcQteCursor");
      if (cur) cur.style.left = m.qte.pos.toFixed(2) + "%";
      CUP.qteRaf = requestAnimationFrame(tick);
    };
    CUP.qteRaf = requestAnimationFrame(tick);
  }

  function resolveQTE() {
    const m = CUP.match;
    if (!m || !m.qte || m.qte.locked) return;
    m.qte.locked = true;
    stopQteLoop();

    const qte = m.qte;
    const p = CUP.bracket.player;
    const inPerfect = qte.pos >= qte.perfectLeft && qte.pos <= (qte.perfectLeft + qte.perfectW);
    const inGood = qte.pos >= qte.goodLeft && qte.pos <= (qte.goodLeft + qte.goodW);
    const betMul = m.heatBet ? 2 : 1;

    m.stats.qteTotal += 1;

    // 模擬本節雙方基礎攻防分數
    const myBasePower = (m.myTeam.power * 0.78 + p.ovr * 0.22);
    const oppBasePower = m.oppTeam.power;
    let qMy = Math.round(21 + (myBasePower - 90) * 0.55 + Math.random() * 8);
    let qOpp = Math.round(21 + (oppBasePower - 90) * 0.55 + Math.random() * 8);

    // 戰術微調
    if (m.tactic === "space") { qMy += 2; qOpp += 1; }
    else if (m.tactic === "paint") { qMy += 1; }
    else if (m.tactic === "lock") { qOpp -= 2; qMy -= 1; }

    // 個人本節基礎數據
    const roleRatio = CUP.bracket.roleType === "starter" ? 1.0 : 0.78;
    let qPts = Math.round((3 + p.ovr * 0.045 + Math.random() * 3) * roleRatio);
    let qReb = Math.round(((p.pos === "C" || p.pos === "PF" ? 2.4 : 1.0) + Math.random() * 1.8) * roleRatio);
    let qAst = Math.round(((p.pos === "PG" ? 2.4 : 1.1) + Math.random() * 1.6) * roleRatio);
    let qStl = Math.random() < 0.35 ? 1 : 0;
    let qBlk = Math.random() < (p.pos === "C" || p.pos === "PF" ? 0.45 : 0.15) ? 1 : 0;

    let logType = "";
    let msg = "";

    if (inPerfect) {
      SFX.perfect();
      m.stats.qtePerfects += 1;
      m.stats.qteHits += 1;
      m.streak += 1;
      const bonusPts = (qte.scenario.key === "three" ? 3 : 2) * betMul;
      if (qte.scenario.key === "def") {
        qOpp = Math.max(12, qOpp - 4 * betMul);
        qStl += 1; qBlk += 1;
        msg = `🌟 【完美鎖定】徹底封死 ${getPlayerName(m.oppAce)}！對手單節進攻崩盤${m.heatBet ? "（手感賭注 2x！）" : ""}`;
      } else {
        qMy += bonusPts + 2;
        qPts += bonusPts + 2;
        msg = `🌟 【完美鎖定】${p.name} 轟進致命一擊！個人飆分＋帶起全隊士氣${m.heatBet ? "（手感賭注 2x！）" : ""}`;
      }
      logType = "perfect";
    } else if (inGood) {
      SFX.good();
      m.stats.qteHits += 1;
      m.streak += 1;
      if (qte.scenario.key === "def") {
        qOpp = Math.max(14, qOpp - 2);
        qStl += 1;
        msg = `✅ 【精準協防】干擾 ${getPlayerName(m.oppAce)} 出手打鐵，守住關鍵回合！`;
      } else {
        qMy += 2; qPts += 2;
        msg = `✅ 【穩健命中】${p.name} 頂住壓力穩穩拿下關鍵分！`;
      }
      logType = "good";
    } else {
      SFX.miss();
      m.streak = 0;
      if (m.heatBet) { qOpp += 4; }
      else { qOpp += 2; }
      msg = `❌ 【失手打鐵】${getPlayerName(m.oppAce)} 趁勢反擊得手！${m.heatBet ? "（手感賭注失敗，連擊中斷！）" : ""}`;
      logType = "bad";
    }

    m.heatBet = false;
    m.myScore += Math.max(12, qMy);
    m.oppScore += Math.max(12, qOpp);
    m.stats.pts += qPts;
    m.stats.reb += qReb;
    m.stats.ast += qAst;
    m.stats.stl += qStl;
    m.stats.blk += qBlk;

    m.log.unshift({ type: logType, text: `第 ${m.quarter} 節｜${msg}（本節 ${qMy}:${qOpp}）` });

    // 判斷是否進入下一節／延長賽／終場
    if (m.quarter < 4) {
      m.quarter += 1;
      render();
      setTimeout(() => { if (CUP.stage === "match" && CUP.match === m) triggerQuarterQTE(); }, 420);
    } else if (m.myScore === m.oppScore) {
      // 平手進延長賽驟死回合！
      m.quarter += 1;
      m.log.unshift({ type: "perfect", text: `🔥 雙方戰成 ${m.myScore}:${m.oppScore} 平手！進入延長賽驟死對決！` });
      render();
      setTimeout(() => { if (CUP.stage === "match" && CUP.match === m) triggerQuarterQTE(); }, 480);
    } else {
      finishCurrentMatch();
    }
  }

  function finishCurrentMatch() {
    const m = CUP.match;
    const b = CUP.bracket;
    m.finished = true;
    const won = m.myScore > m.oppScore;
    if (won) SFX.win(); else SFX.lose();

    // 寫入對陣表與 CPU 其他賽事
    const curSlot = getCurrentPlayerMatchup();
    if (curSlot.a === b.teamId) { curSlot.sa = m.myScore; curSlot.sb = m.oppScore; }
    else { curSlot.sb = m.myScore; curSlot.sa = m.oppScore; }
    curSlot.winner = won ? b.teamId : m.oppTeam.id;

    if (b.round === 0) {
      for (let i = 1; i < 4; i++) {
        const res = simCpuMatch(b.qf[i].a, b.qf[i].b);
        b.qf[i].sa = res.sa; b.qf[i].sb = res.sb; b.qf[i].winner = res.winner;
      }
      b.sf[0] = { a: b.qf[0].winner, b: b.qf[1].winner, sa: null, sb: null, winner: null, hasPlayer: won };
      b.sf[1] = { a: b.qf[2].winner, b: b.qf[3].winner, sa: null, sb: null, winner: null, hasPlayer: false };
    } else if (b.round === 1) {
      const res = simCpuMatch(b.sf[1].a, b.sf[1].b);
      b.sf[1].sa = res.sa; b.sf[1].sb = res.sb; b.sf[1].winner = res.winner;
      b.final = { a: b.sf[0].winner, b: b.sf[1].winner, sa: null, sb: null, winner: null, hasPlayer: won };
    }

    // 累加本屆數據
    b.totals.games += 1;
    b.totals.pts += m.stats.pts;
    b.totals.reb += m.stats.reb;
    b.totals.ast += m.stats.ast;
    b.totals.stl += m.stats.stl;
    b.totals.blk += m.stats.blk;
    b.totals.diff += (m.myScore - m.oppScore);
    b.totals.qtePerfects += m.stats.qtePerfects;
    b.totals.qteHits += m.stats.qteHits;
    b.totals.qteTotal += m.stats.qteTotal;
    b.history.push({ round: m.roundName, oppId: m.oppTeam.id, myScore: m.myScore, oppScore: m.oppScore, won });

    if (won) {
      b.wins += 1;
      if (b.round === 2) b.champion = true;
      else b.round += 1;
    } else {
      b.eliminated = true;
    }

    // 0.55 秒防誤觸鎖定（避免玩家 QTE 連點直接跳過賽果）
    CUP.antiMisclickUntil = Date.now() + 550;
    render();
    setTimeout(() => {
      const btn = document.getElementById("btnLcAfterMatch");
      if (btn) btn.disabled = false;
    }, 560);
  }

  function calcTournamentScore() {
    const b = CUP.bracket;
    if (!b) return { total: 0, breakdown: {} };
    const g = Math.max(1, b.totals.games);
    const avgPts = b.totals.pts / g;
    const avgReb = b.totals.reb / g;
    const avgAst = b.totals.ast / g;
    const winPts = b.wins * 1800 + (b.champion ? 2400 : 0);
    const effPts = Math.round(avgPts * 48 + avgReb * 28 + avgAst * 36 + (b.totals.stl + b.totals.blk) * 45);
    const diffPts = Math.max(0, b.totals.diff * 22);
    const qtePts = b.totals.qtePerfects * 240 + b.totals.qteHits * 70;
    const raw = winPts + effPts + diffPts + qtePts;
    const total = Math.min(24900, Math.round(raw * b.mult));
    return {
      total,
      avgPts: Number(avgPts.toFixed(1)),
      avgReb: Number(avgReb.toFixed(1)),
      avgAst: Number(avgAst.toFixed(1)),
      breakdown: { winPts, effPts, diffPts, qtePts, mult: b.mult }
    };
  }

  // ---------- 畫面渲染 ----------
  function ensureOverlay() {
    let el = document.getElementById("btLegendsCupModal");
    if (!el) {
      el = document.createElement("div");
      el.id = "btLegendsCupModal";
      el.className = "lc-backdrop hidden";
      el.innerHTML = `<div class="lc-shell" id="lcShell"></div>`;
      document.body.appendChild(el);
    }
    return el;
  }

  function render() {
    const shell = document.getElementById("lcShell");
    if (!shell) return;
    const isFic = CUP.rosterMode === "fictional";

    shell.innerHTML = `
      <div class="lc-header">
        <div class="lc-title-wrap">
          <div class="lc-title">🏆 經典傳奇盃</div>
          <div class="lc-sub">8 強歷史超巨淘汰賽・全服聯網排行</div>
        </div>
        <div class="lc-header-actions">
          <button type="button" class="lc-pill-btn ${isFic ? "fictional" : ""}" id="btnLcToggleRoster">
            ${isFic ? "🛡️ 架空傳奇名" : "🏀 真實球星名"}
          </button>
          <button type="button" class="lc-close-btn" id="btnLcClose" aria-label="關閉">✕</button>
        </div>
      </div>
      <div class="lc-nav">
        <button type="button" class="lc-nav-btn ${CUP.tab === "play" ? "active" : ""}" id="btnLcTabPlay">⚔️ 參加淘汰賽</button>
        <button type="button" class="lc-nav-btn ${CUP.tab === "leaderboard" ? "active" : ""}" id="btnLcTabLb">🌐 全服排行榜</button>
      </div>
      <div class="lc-body" id="lcBody"></div>
    `;

    document.getElementById("btnLcClose").onclick = close;
    document.getElementById("btnLcToggleRoster").onclick = async () => {
      SFX.tap();
      CUP.rosterMode = CUP.rosterMode === "real" ? "fictional" : "real";
      if (global.BTLegendsLeaderboard) {
        await global.BTLegendsLeaderboard.kvSet("roster_mode", CUP.rosterMode);
      }
      render();
    };
    document.getElementById("btnLcTabPlay").onclick = () => { SFX.tap(); CUP.tab = "play"; render(); };
    document.getElementById("btnLcTabLb").onclick = () => { SFX.tap(); CUP.tab = "leaderboard"; render(); };

    const body = document.getElementById("lcBody");
    if (CUP.tab === "leaderboard") {
      renderLeaderboardView(body);
    } else if (CUP.stage === "setup") {
      renderSetupView(body);
    } else if (CUP.stage === "bracket") {
      renderBracketView(body);
    } else if (CUP.stage === "match") {
      renderMatchView(body);
    } else {
      renderResultView(body);
    }
  }

  function renderSetupView(body) {
    const selSlot = CUP.slots[CUP.selectedSlotIdx] || CUP.slots[0];
    const selTeam = getTeamById(CUP.selectedTeamId) || CUP.leagueData.teams[0];
    const mult = calcUnderdogMultiplier(selTeam, selSlot.ovr, CUP.roleType);

    const slotHtml = CUP.slots.map((s, idx) => `
      <div class="lc-card ${idx === CUP.selectedSlotIdx ? "selected" : ""}" data-slot-idx="${idx}">
        <div class="lc-card-row">
          <div>
            <div style="font-weight:900; font-size:13.5px;">
              ${s.isGuest ? "⚡ " : `槽位 ${s.slot}｜`}${escHtml(s.name)}
              <span style="font-size:11px; color:#64748B;">(${s.pos}・${s.age}歲)</span>
            </div>
            <div style="font-size:11px; color:#475569; margin-top:2px;">
              ${escHtml(s.leagueLabel)} ${s.skillsCount ? `· 技能 ${s.skillsCount}` : ""} ${s.retired ? "· 🏛️ 已退役" : ""}
            </div>
          </div>
          <div class="lc-ovr-badge">OVR ${s.ovr}</div>
        </div>
      </div>
    `).join("");

    const teamHtml = CUP.leagueData.teams.map((t) => {
      const top3 = t.roster.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3).map(getPlayerName).join(" / ");
      return `
        <div class="lc-team-card ${t.id === selTeam.id ? "selected" : ""}" data-team-id="${t.id}">
          <div class="lc-team-head">
            <span>${t.badge} ${escHtml(getTeamName(t, true))}</span>
            <span style="font-size:11px; color:${t.color};">戰力 ${t.power}</span>
          </div>
          <div class="lc-team-trio">${escHtml(top3)}</div>
          <div><span class="lc-mult-tag">隊伍倍率 ${t.teamMult.toFixed(2)}x</span></div>
        </div>
      `;
    }).join("");

    body.innerHTML = `
      <div class="lc-sec-title"><span>1. 選擇參賽存檔角色（任何進度皆可）</span></div>
      <div class="lc-slot-list">${slotHtml}</div>

      <div class="lc-sec-title"><span>2. 選擇加入的歷史傳奇隊伍（8 選 1）</span></div>
      <div class="lc-team-grid">${teamHtml}</div>

      <div class="lc-sec-title"><span>3. 隊內定位</span></div>
      <div class="lc-role-row">
        <div class="lc-card ${CUP.roleType === "starter" ? "selected" : ""}" data-role="starter" style="text-align:center;">
          <div style="font-weight:900; font-size:12.5px;">🔥 接管先發</div>
          <div style="font-size:10.5px; color:#475569;">全額出場時間</div>
        </div>
        <div class="lc-card ${CUP.roleType === "sixth_man" ? "selected" : ""}" data-role="sixth_man" style="text-align:center;">
          <div style="font-weight:900; font-size:12.5px;">⚡ 超級第六人</div>
          <div style="font-size:10.5px; color:#166534;">積分倍率 +0.05x</div>
        </div>
      </div>

      <div class="lc-summary-box">
        <div>出戰組合：<b>${escHtml(selSlot.name)} (OVR ${selSlot.ovr})</b> 加盟 <b>${selTeam.badge} ${escHtml(getTeamName(selTeam))}</b></div>
        <div>預估傳奇積分倍率：<b style="color:#FDE047; font-size:14px;">${mult.toFixed(2)}x</b> ${selSlot.ovr <= 85 ? "（⚡ 符合下克上專屬榜資格！）" : ""}</div>
      </div>
      <button type="button" class="lc-cta primary" id="btnLcStartTourney">🔥 開打 8 強單敗淘汰賽（3 勝奪冠）</button>
    `;

    body.querySelectorAll("[data-slot-idx]").forEach((el) => {
      el.onclick = () => { SFX.tap(); CUP.selectedSlotIdx = Number(el.dataset.slotIdx); render(); };
    });
    body.querySelectorAll("[data-team-id]").forEach((el) => {
      el.onclick = () => { SFX.tap(); CUP.selectedTeamId = el.dataset.teamId; render(); };
    });
    body.querySelectorAll("[data-role]").forEach((el) => {
      el.onclick = () => { SFX.tap(); CUP.roleType = el.dataset.role; render(); };
    });
    document.getElementById("btnLcStartTourney").onclick = startNewTournament;
  }

  function renderMatchupCard(m) {
    if (!m || !m.a) {
      return `<div class="lc-matchup" style="color:#94A3B8; text-align:center;">待定</div>`;
    }
    const ta = getTeamById(m.a);
    const tb = getTeamById(m.b);
    const isMine = m.a === CUP.bracket.teamId || m.b === CUP.bracket.teamId;
    const row = (t, sc, id) => {
      const cls = m.winner ? (m.winner === id ? "win" : "lose") : "";
      const star = id === CUP.bracket.teamId ? "⭐" : "";
      return `<div class="lc-m-row ${cls}"><span>${t.badge}${star} ${escHtml(getTeamName(t, true))}</span><b>${sc != null ? sc : "-"}</b></div>`;
    };
    return `<div class="lc-matchup ${isMine ? "mine" : ""}">${row(ta, m.sa, m.a)}${row(tb, m.sb, m.b)}</div>`;
  }

  function renderBracketView(body) {
    const b = CUP.bracket;
    const roundTitle = ["8 強淘汰賽", "4 強準決賽", "總決賽"][b.round];
    body.innerHTML = `
      <div class="lc-bracket">
        <div class="lc-round-box">
          <div class="lc-round-lbl">ROUND 1｜8 強單敗淘汰</div>
          <div class="lc-matchup-grid">${b.qf.map(renderMatchupCard).join("")}</div>
        </div>
        <div class="lc-round-box">
          <div class="lc-round-lbl">ROUND 2｜4 強準決賽</div>
          <div class="lc-matchup-grid">${b.sf.map(renderMatchupCard).join("")}</div>
        </div>
        <div class="lc-round-box">
          <div class="lc-round-lbl">FINAL｜經典傳奇總決賽</div>
          ${renderMatchupCard(b.final)}
        </div>
      </div>
      <button type="button" class="lc-cta primary" id="btnLcPlayRound">⚔️ 出戰 ${roundTitle}</button>
      <button type="button" class="lc-cta" id="btnLcBackSetup" style="background:#FFF; margin-top:6px; font-size:13px; padding:8px;">↺ 重新選擇角色／隊伍</button>
    `;
    document.getElementById("btnLcPlayRound").onclick = startNextRoundMatch;
    document.getElementById("btnLcBackSetup").onclick = () => { SFX.tap(); CUP.stage = "setup"; render(); };
  }

  function renderMatchView(body) {
    const m = CUP.match;
    const qte = m.qte;
    const canHeatBet = !m.finished && m.streak >= 2 && qte && !qte.locked;
    const lockActive = Date.now() < CUP.antiMisclickUntil;

    body.innerHTML = `
      <div class="lc-scoreboard">
        <div class="lc-sb-top">
          <span>${escHtml(m.roundName)}</span>
          <span>${m.finished ? "🏁 終場" : (m.quarter > 4 ? `🔥 OT${m.quarter - 4}` : `第 ${m.quarter} / 4 節`)}</span>
        </div>
        <div class="lc-sb-main">
          <div class="lc-sb-team">${m.myTeam.badge} ${escHtml(getTeamName(m.myTeam, true))}</div>
          <div class="lc-sb-score">${m.myScore} : ${m.oppScore}</div>
          <div class="lc-sb-team">${m.oppTeam.badge} ${escHtml(getTeamName(m.oppTeam, true))}</div>
        </div>
        <div class="lc-box-strip">
          <div>得分<b>${m.stats.pts}</b></div>
          <div>籃板<b>${m.stats.reb}</b></div>
          <div>助攻<b>${m.stats.ast}</b></div>
          <div>抄/鍋<b>${m.stats.stl + m.stats.blk}</b></div>
          <div>完美<b>${m.stats.qtePerfects}</b></div>
        </div>
      </div>

      ${!m.finished ? `
        <div class="lc-tactics">
          <button type="button" class="lc-tac-btn ${m.tactic === "space" ? "active" : ""}" data-tac="space">🎯 外線拉開</button>
          <button type="button" class="lc-tac-btn ${m.tactic === "paint" ? "active" : ""}" data-tac="paint">💥 禁區強攻</button>
          <button type="button" class="lc-tac-btn ${m.tactic === "lock" ? "active" : ""}" data-tac="lock">🛡️ 鐵血鎖防</button>
        </div>
        ${canHeatBet ? `
          <button type="button" class="lc-cta" id="btnLcHeatBet" style="margin-top:7px; padding:7px; font-size:12.5px; background:${m.heatBet ? "#DC2626; color:#FFF" : "#FEF08A"};">
            ${m.heatBet ? "🔥 已開啟手感發燙賭注（雙倍爆發 / 窄判定區）" : `🔥 連中 ${m.streak} 球！點擊開啟「手感發燙 2x 賭注」`}
          </button>
        ` : ""}
        ${qte ? `
          <div class="lc-qte-stage">
            <div class="lc-qte-title">${escHtml(qte.scenario.title)}</div>
            <div class="lc-qte-desc">${escHtml(qte.scenario.desc)}</div>
            <div class="lc-qte-bar-wrap" id="lcQteBar">
              <div class="lc-qte-good" style="left:${qte.goodLeft}%; width:${qte.goodW}%;"></div>
              <div class="lc-qte-perfect" style="left:${qte.perfectLeft}%; width:${qte.perfectW}%;"></div>
              <div class="lc-qte-cursor" id="lcQteCursor" style="left:${qte.pos}%;"></div>
            </div>
            <button type="button" class="lc-cta primary" id="btnLcQteLock" style="margin-top:8px; padding:10px;">⚡ 立即鎖定出手！</button>
          </div>
        ` : ""}
      ` : `
        <div class="lc-summary-box" style="margin-top:10px; text-align:center;">
          <div style="font-size:16px; font-weight:900; color:${m.myScore > m.oppScore ? "#FDE047" : "#FCA5A5"};">
            ${m.myScore > m.oppScore ? "🎉 晉級下一輪！" : "💔 止步本輪，雖敗猶榮"}
          </div>
          <div style="font-size:12px;">單場數據：${m.stats.pts} 分 ${m.stats.reb} 板 ${m.stats.ast} 助｜完美 QTE ${m.stats.qtePerfects} 次</div>
        </div>
        <button type="button" class="lc-cta primary" id="btnLcAfterMatch" ${lockActive ? "disabled" : ""}>
          ${CUP.bracket.champion || CUP.bracket.eliminated ? "🏆 查看總決賽結算與上榜" : "➡️ 返回對陣圖準備下一戰"}
        </button>
      `}

      <div class="lc-log">
        ${m.log.map((l) => `<div class="lc-log-item ${l.type}">${escHtml(l.text)}</div>`).join("")}
      </div>
    `;

    body.querySelectorAll("[data-tac]").forEach((el) => {
      el.onclick = () => {
        if (m.finished) return;
        SFX.tap();
        m.tactic = el.dataset.tac;
        render();
        if (m.qte && !m.qte.locked) startQteLoop();
      };
    });

    const heatBtn = document.getElementById("btnLcHeatBet");
    if (heatBtn) {
      heatBtn.onclick = () => {
        SFX.tap();
        m.heatBet = !m.heatBet;
        triggerQuarterQTE();
      };
    }

    const lockFn = (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      resolveQTE();
    };
    const bar = document.getElementById("lcQteBar");
    const lockBtn = document.getElementById("btnLcQteLock");
    if (bar) bar.onpointerdown = lockFn;
    if (lockBtn) lockBtn.onpointerdown = lockFn;

    const afterBtn = document.getElementById("btnLcAfterMatch");
    if (afterBtn) {
      afterBtn.onclick = () => {
        SFX.tap();
        if (CUP.bracket.champion || CUP.bracket.eliminated) CUP.stage = "result";
        else CUP.stage = "bracket";
        render();
      };
    }
  }

  async function renderResultView(body) {
    const b = CUP.bracket;
    const myTeam = getTeamById(b.teamId);
    const calc = calcTournamentScore();
    const idInfo = global.BTLegendsLeaderboard
      ? await global.BTLegendsLeaderboard.getPlayerIdentity()
      : { nickname: "", shortTag: "0000" };
    const isLive = global.BTLegendsLeaderboard && global.BTLegendsLeaderboard.isConfigured();

    body.innerHTML = `
      <div class="lc-summary-box" style="text-align:center; padding:12px;">
        <div style="font-size:18px; font-weight:900; color:${b.champion ? "#FDE047" : "#F8FAFC"};">
          ${b.champion ? "🏆 經典傳奇盃總冠軍！" : `⚔️ 止步 ${["8 強", "4 強", "總決賽亞軍"][b.wins]}`}
        </div>
        <div style="font-size:12px; color:#E5E7EB;">
          ${escHtml(b.player.name)} (OVR ${b.player.ovr}) × ${myTeam.badge} ${escHtml(getTeamName(myTeam))}
        </div>
        <div style="font-size:32px; font-weight:900; color:#FDE047; margin:4px 0;">${calc.total.toLocaleString()} 分</div>
        <div style="font-size:11px; color:#CBD5E1;">
          晉級 ${calc.breakdown.winPts} ＋ 效率 ${calc.breakdown.effPts} ＋ 淨勝 ${calc.breakdown.diffPts} ＋ QTE ${calc.breakdown.qtePts} × <b>${calc.breakdown.mult.toFixed(2)}x</b>
        </div>
        <div style="font-size:11.5px; color:#93C5FD; margin-top:2px;">
          場均 ${calc.avgPts} 分 / ${calc.avgReb} 板 / ${calc.avgAst} 助｜完美 QTE ${b.totals.qtePerfects} 次
        </div>
      </div>

      <div class="lc-sec-title"><span>上傳成績至全服排行榜 ${isLive ? "🟢 已連線" : "🧪 本地示範模式"}</span></div>
      <div style="display:flex; flex-direction:column; gap:7px;">
        <input type="text" class="lc-input" id="lcNickInput" maxlength="20" placeholder="輸入你的玩家暱稱（顯示於榜單）" value="${escHtml(idInfo.nickname)}" />
        <button type="button" class="lc-cta primary" id="btnLcSubmitScore" ${CUP.submitted ? "disabled" : ""}>
          ${CUP.submitted ? "✅ 已提交本次戰績" : "☁️ 提交戰績上全服排行榜"}
        </button>
        <div id="lcSubmitMsg" style="font-size:11.5px; color:#166534; font-weight:700;"></div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px;">
        <button type="button" class="lc-cta dark" id="btnLcCopyShare" style="margin-top:0; font-size:12.5px; padding:10px;">📋 複製戰報分享</button>
        <button type="button" class="lc-cta" id="btnLcGoLb" style="margin-top:0; font-size:12.5px; padding:10px;">🌐 查看榜單</button>
      </div>
      <button type="button" class="lc-cta" id="btnLcPlayAgain" style="background:#FFF; margin-top:8px; font-size:13px; padding:9px;">🔁 再開一輪挑戰其他隊伍</button>
    `;

    document.getElementById("btnLcSubmitScore").onclick = async () => {
      const btn = document.getElementById("btnLcSubmitScore");
      const msgEl = document.getElementById("lcSubmitMsg");
      const nick = (document.getElementById("lcNickInput").value || "").trim() || "無名傳奇";
      btn.disabled = true;
      btn.textContent = "⏳ 上傳中...";
      try {
        const durSec = Math.max(15, Math.round((Date.now() - CUP.startedAt) / 1000));
        const res = await global.BTLegendsLeaderboard.submitScore({
          nickname: nick,
          player_name: b.player.name,
          player_pos: b.player.pos,
          player_ovr: b.player.ovr,
          team_id: b.teamId,
          role_type: b.roleType,
          wins: b.wins,
          champion: b.champion,
          score: calc.total,
          avg_pts: calc.avgPts,
          avg_reb: calc.avgReb,
          avg_ast: calc.avgAst,
          qte_perfects: b.totals.qtePerfects,
          duration_sec: durSec
        });
        if (res && res.ok) {
          SFX.perfect();
          CUP.submitted = true;
          btn.textContent = res.queued ? "📦 已暫存離線佇列" : "✅ 上榜成功！";
          msgEl.style.color = "#166534";
          msgEl.textContent = res.message || "已成功提交戰績！";
        } else {
          btn.disabled = false;
          btn.textContent = "☁️ 重試提交戰績";
          msgEl.style.color = "#B91C1C";
          msgEl.textContent = (res && res.message) || "提交未通過驗證";
        }
      } catch (e) {
        btn.disabled = false;
        btn.textContent = "☁️ 重試提交戰績";
        msgEl.style.color = "#B91C1C";
        msgEl.textContent = "提交失敗：" + (e && e.message ? e.message : "網路錯誤");
      }
    };

    document.getElementById("btnLcCopyShare").onclick = async () => {
      SFX.tap();
      const icons = b.history.map((h) => (h.won ? "✅" : "❌")).join("");
      const text = [
        `🏀《籃球時光》經典傳奇盃戰報`,
        `${b.champion ? "🏆 奪得總冠軍！" : `⚔️ 取得 ${b.wins} 勝`}｜總分 ${calc.total.toLocaleString()}`,
        `👤 ${b.player.name} (OVR ${b.player.ovr}) × ${myTeam.badge} ${getTeamName(myTeam, true)} (${calc.breakdown.mult.toFixed(2)}x)`,
        `📊 場均 ${calc.avgPts}分 ${calc.avgReb}板 ${calc.avgAst}助｜淘汰賽：${icons}`,
        `👉 https://bugkwchang.github.io/Basketball-Time/`
      ].join("\n");
      try {
        await navigator.clipboard.writeText(text);
        if (typeof global.showToast === "function") global.showToast("📋 已複製戰報文字，可直接貼到 Threads / Discord！");
        else alert("已複製戰報文字！");
      } catch (_) {
        prompt("複製以下戰報文字：", text);
      }
    };

    document.getElementById("btnLcGoLb").onclick = () => { SFX.tap(); CUP.tab = "leaderboard"; render(); };
    document.getElementById("btnLcPlayAgain").onclick = () => { SFX.tap(); CUP.stage = "setup"; render(); };
  }

  async function renderLeaderboardView(body) {
    const platIcon = { web: "🌐", itch: "🎮", apk: "📱" };
    body.innerHTML = `
      <div class="lc-lb-tabs">
        <button type="button" class="lc-lb-tab ${CUP.lbMode === "overall" ? "active" : ""}" data-lb="overall">🏆 全服總榜</button>
        <button type="button" class="lc-lb-tab ${CUP.lbMode === "underdog" ? "active" : ""}" data-lb="underdog">⚡ 下克上榜</button>
        <button type="button" class="lc-lb-tab ${CUP.lbMode === "team" ? "active" : ""}" data-lb="team">👑 各隊王座</button>
      </div>
      ${CUP.lbMode === "team" ? `
        <select id="lcTeamFilter" class="lc-input" style="margin-bottom:8px; padding:6px 8px; font-size:12.5px;">
          <option value="ALL" ${CUP.lbTeamFilter === "ALL" ? "selected" : ""}>👑 全部 8 隊隊史第一人</option>
          ${CUP.leagueData.teams.map((t) => `<option value="${t.id}" ${CUP.lbTeamFilter === t.id ? "selected" : ""}>${t.badge} ${escHtml(getTeamName(t))}</option>`).join("")}
        </select>
      ` : ""}
      <div id="lcLbContent" style="font-size:12px; color:#64748B; text-align:center; padding:18px 0;">⏳ 讀取排行榜中...</div>
    `;

    body.querySelectorAll("[data-lb]").forEach((el) => {
      el.onclick = () => { SFX.tap(); CUP.lbMode = el.dataset.lb; render(); };
    });
    const sel = document.getElementById("lcTeamFilter");
    if (sel) sel.onchange = () => { CUP.lbTeamFilter = sel.value; render(); };

    const box = document.getElementById("lcLbContent");
    try {
      const idInfo = await global.BTLegendsLeaderboard.getPlayerIdentity();
      const pending = await global.BTLegendsLeaderboard.getPendingList();
      const res = await global.BTLegendsLeaderboard.fetchLeaderboard(CUP.lbMode, CUP.lbTeamFilter);

      let banner = "";
      if (res.demo) {
        banner = `<div class="lc-lb-banner">🧪 <b>目前為本地示範榜單</b>：完成 Supabase SQL 並將 Project URL 與 anon key 填入 <code>js/legends-leaderboard.js</code> 後，Web／itch.io／APK 即自動切換全服聯網！</div>`;
      } else if (pending.length > 0) {
        banner = `<div class="lc-lb-banner">📦 有 ${pending.length} 筆離線戰績等待同步中，連網後將自動補傳。</div>`;
      }

      if (!res.rows.length) {
        box.innerHTML = banner + `<div style="padding:20px; color:#64748B;">此分類尚無紀錄，快來搶下第一位傳奇王座！</div>`;
        return;
      }

      const rowsHtml = res.rows.map((r, idx) => {
        const team = getTeamById(r.team_id);
        const isMine = r.player_uuid === idInfo.uuid;
        const tLabel = team ? `${team.badge} ${getTeamName(team, true)}` : r.team_id;
        return `
          <div class="lc-lb-row ${idx === 0 ? "top1" : ""} ${isMine ? "mine" : ""}">
            <div style="display:flex; align-items:center; gap:8px; min-width:0;">
              <div class="lc-rank-num">${idx + 1}</div>
              <div style="min-width:0;">
                <div style="font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${escHtml(r.nickname)} ${platIcon[r.platform] || "🌐"} ${r.champion ? "🏆" : ""}
                </div>
                <div style="font-size:10.5px; color:#475569;">
                  ${escHtml(r.player_name)} (${r.player_pos}・${r.player_ovr}) · ${escHtml(tLabel)}
                </div>
                <div style="font-size:10px; color:#64748B;">
                  場均 ${r.avg_pts}/${r.avg_reb}/${r.avg_ast} · 完美QTE ${r.qte_perfects}
                </div>
              </div>
            </div>
            <div style="text-align:right; flex-shrink:0;">
              <div style="font-weight:900; font-size:14.5px; color:#B45309;">${Number(r.score).toLocaleString()}</div>
              <div style="font-size:10px; color:#64748B;">${r.wins} 勝</div>
            </div>
          </div>
        `;
      }).join("");

      box.style.textAlign = "left";
      box.style.padding = "0";
      box.innerHTML = banner + rowsHtml;
    } catch (e) {
      box.innerHTML = `<div class="lc-lb-banner" style="background:#FEF2F2; border-color:#FCA5A5; color:#991B1B;">⚠️ 無法連線至排行榜（${escHtml(e.message || "離線中")}）。你仍可正常遊玩淘汰賽，戰績會暫存本機待連網補傳。</div>`;
    }
  }

  // ---------- 公開 API ----------
  async function open(defaultTab) {
    injectStyles();
    const modal = ensureOverlay();
    modal.classList.remove("hidden");
    try {
      await ensureDataLoaded();
      CUP.slots = await readAllCareerSlots();
      if (CUP.selectedSlotIdx >= CUP.slots.length) CUP.selectedSlotIdx = 0;
      if (defaultTab === "leaderboard") CUP.tab = "leaderboard";
      else CUP.tab = "play";
      if (!CUP.bracket) CUP.stage = "setup";
      render();
    } catch (e) {
      const shell = document.getElementById("lcShell");
      if (shell) shell.innerHTML = `<div style="padding:20px; text-align:center;">❌ 載入經典傳奇盃失敗：${escHtml(e.message)}<br/><button class="lc-cta" id="btnLcErrClose">關閉</button></div>`;
      const b = document.getElementById("btnLcErrClose");
      if (b) b.onclick = close;
    }
  }

  function close() {
    stopQteLoop();
    const modal = document.getElementById("btLegendsCupModal");
    if (modal) modal.classList.add("hidden");
  }

  // 鍵盤空白鍵支援 QTE
  if (typeof global.addEventListener === "function") {
    global.addEventListener("keydown", (ev) => {
      if (ev.code === "Space" && CUP.stage === "match" && CUP.match && CUP.match.qte && !CUP.match.qte.locked) {
        const modal = document.getElementById("btLegendsCupModal");
        if (modal && !modal.classList.contains("hidden")) {
          ev.preventDefault();
          resolveQTE();
        }
      }
    });
  }

  // 自動綁定主畫面與大廳入口按鈕
  function bindEntryButtons() {
    ["btnOpenLegendsCupTitle", "btnOpenLegendsCupHub"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn && !btn.dataset.lcBound) {
        btn.dataset.lcBound = "1";
        btn.addEventListener("click", () => open("play"));
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEntryButtons);
  } else {
    bindEntryButtons();
  }

  global.BTLegendsCup = { open, close, bindEntryButtons };
})(window);
