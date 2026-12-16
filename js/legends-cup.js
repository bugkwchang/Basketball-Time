/**
 * 籃球時光 — 《經典傳奇盃》8 強單敗淘汰賽 (V3.3.4 — 64 位真實球星完整屬性/技能＋QTE 能力連動版)
 */
(function (global) {
  "use strict";

  const DATA_URL = "./data/legends_league.json";
  const CAREER_DB_NAME = "BasketballTimeDB";
  const CAREER_STORE = "saves";
  const SLOT_COUNT = 3;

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
        color: #111827;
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

      .lc-box-strip {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 8px;
        background: #1F2937; border-radius: 8px; padding: 6px; text-align: center; font-size: 11px;
      }
      .lc-box-strip b { display: block; font-size: 14px; color: #38BDF8; }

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
      @media (max-width: 390px) {
        .lc-shell { max-height: 96dvh; border-radius: 12px; }
        .lc-title { font-size: 14.5px; }
        .lc-box-strip { gap: 3px; }
        .lc-box-strip div { padding: 4px 1px; font-size: 9.5px; }
        .lc-box-strip b { font-size: 12.5px; }
        .lc-team-grid { gap: 5px; }
      }
    `;
    document.head.appendChild(st);
  }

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
    const attrs = p.stats || p.attrs || p;
    const keys = ["threePt", "midRange", "inside", "playmaking", "perimDef", "intDef", "rebound", "speed", "vertical", "strength", "iq", "grit"];
    let sum = 0, cnt = 0;
    keys.forEach((k) => {
      if (Number.isFinite(Number(attrs[k]))) { sum += Number(attrs[k]); cnt++; }
    });
    return cnt ? clamp(Math.round(sum / cnt), 40, 99) : 75;
  }

  const LEAGUE_LABEL_MAP = {
    hs_nationals: "全國高校大賽",
    ncaa_madness: "全美大學聯賽",
    asia_pro: "泛亞職業聯賽",
    euro_elite: "歐洲王者聯賽",
    nba_prime: "北美職業巔峰聯盟",
    fiba_world: "世界籃球冠軍盃"
  };

  function normalizeSlotPlayer(raw, slotNum) {
    const p = raw.player;
    const pos = ["PG", "SG", "SF", "PF", "C"].includes(p.pos) ? p.pos : "SG";
    const srcStats = p.stats || p.attrs || p;
    const attrKeys = ["threePt", "midRange", "inside", "playmaking", "perimDef", "intDef", "rebound", "speed", "vertical", "strength", "iq", "grit"];
    const fallbackOvr = calcOvrFromPlayer(p);
    const stats = {};
    attrKeys.forEach((k) => {
      const v = Number(srcStats[k]);
      stats[k] = Number.isFinite(v) ? clamp(Math.round(v), 40, 99) : fallbackOvr;
    });
    const eqTraits = Array.isArray(raw.equippedTraits) ? raw.equippedTraits : [];
    const pSkills = Array.isArray(p.skills) ? p.skills : [];
    const skills = Array.from(new Set([...eqTraits, ...pSkills]));
    // 直接呼叫主遊戲 calcOVR(stats, pos, equippedTraits)，確保與生涯主頁 OVR 100% 一致
    const ovr = (typeof global.calcOVR === "function")
      ? global.calcOVR(stats, pos, eqTraits.length ? eqTraits : skills)
      : fallbackOvr;
    const retired = !!(raw.retired || raw.isRetired || (raw.age && raw.age >= 38));
    const lgName = (raw.league && (raw.league.name || raw.league.shortName))
      || (raw.leagueId && LEAGUE_LABEL_MAP[raw.leagueId])
      || (retired ? "名人堂傳奇" : "生涯進行中");
    return {
      slot: slotNum,
      isGuest: false,
      name: String(p.name).slice(0, 20),
      num: Number(p.num || p.jersey || 23),
      pos,
      ovr,
      age: Number(p.age || raw.age || 18),
      careerYear: Number(raw.careerYear || 3),
      heightCm: Number(p.heightCm || 192),
      leagueLabel: lgName,
      retired,
      skillsCount: skills.length,
      skills,
      stats,
      attrs: Object.assign({}, stats),
      rawPlayer: JSON.parse(JSON.stringify(p))
    };
  }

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
        slots.push(normalizeSlotPlayer(raw, i));
      }
    }

    if (slots.length === 0 && global.Season && global.Season.player && global.Season.player.name) {
      slots.push(normalizeSlotPlayer(global.Season, 0));
    }

    if (slots.length === 0) {
      const guestStats = { threePt: 80, midRange: 79, inside: 78, playmaking: 76, perimDef: 76, intDef: 70, rebound: 72, speed: 80, vertical: 79, strength: 74, iq: 78, grit: 81 };
      slots.push({
        slot: 0, isGuest: true, name: "傳奇試煉新星", num: 7, pos: "SG", ovr: 78, age: 19, heightCm: 193,
        leagueLabel: "免存檔試玩（僅供體驗，需正式生涯存檔才可登錄全服排行）",
        retired: false, skillsCount: 1, skills: ["deadeye_three_t4"], stats: guestStats, attrs: Object.assign({}, guestStats),
        rawPlayer: { name: "傳奇試煉新星", num: 7, pos: "SG", ovr: 78, age: 19, heightCm: 193, skills: ["deadeye_three_t4"], stats: Object.assign({}, guestStats) }
      });
    }
    return slots;
  }

  const CUP = {
    leagueData: null,
    rosterMode: "real",
    tab: "play",
    stage: "setup",
    slots: [],
    selectedSlotIdx: 0,
    selectedTeamId: "det04",
    roleType: "starter",
    bracket: null,
    lastMatchResult: null,
    startedAt: 0,
    submitted: false,
    lbMode: "overall",
    lbTeamFilter: "ALL",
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

  function startNewTournament() {
    const myPlayer = CUP.slots[CUP.selectedSlotIdx];
    const myTeam = getTeamById(CUP.selectedTeamId);
    if (!myPlayer || !myTeam) return;

    const others = CUP.leagueData.teams.filter((t) => t.id !== myTeam.id).slice();
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }

    CUP.bracket = {
      round: 0,
      player: myPlayer,
      teamId: myTeam.id,
      roleType: CUP.roleType,
      mult: calcUnderdogMultiplier(myTeam, myPlayer.ovr, CUP.roleType),
      qf: [
        { a: myTeam.id, b: others[0].id, sa: null, sb: null, winner: null, hasPlayer: true },
        { a: others[1].id, b: others[2].id, sa: null, sb: null, winner: null, hasPlayer: false },
        { a: others[3].id, b: others[4].id, sa: null, sb: null, winner: null, hasPlayer: false },
        { a: others[5].id, b: others[6].id, sa: null, sb: null, winner: null, hasPlayer: false }
      ],
      sf: [
        { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false },
        { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false }
      ],
      final: { a: null, b: null, sa: null, sb: null, winner: null, hasPlayer: false },
      wins: 0,
      eliminated: false,
      champion: false,
      totals: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, diff: 0, qtePerfects: 0, games: 0 },
      history: []
    };
    CUP.startedAt = Date.now();
    CUP.submitted = false;
    CUP.lastMatchResult = null;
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
    return { sa, sb, winner: sa > sb ? teamAId : teamBId };
  }

  function getCurrentPlayerMatchup() {
    const b = CUP.bracket;
    if (!b) return null;
    if (b.round === 0) return b.qf[0];
    if (b.round === 1) return b.sf[0];
    return b.final;
  }

  // 依據球星真實 12 項能力精算場上數據分配權重（讓 Rodman/大班狂抓板火鍋、Magic 狂刷助攻、Curry/Klay 飆三分）
  function computePlayerWeights(st, pos) {
    const s = st || {};
    const reb = Number(s.rebound || 75);
    const play = Number(s.playmaking || 75);
    const pdef = Number(s.perimDef || 75);
    const idef = Number(s.intDef || 75);
    const posReb = (pos === "C" || pos === "PF") ? 0.08 : 0;
    const posAst = pos === "PG" ? 0.10 : 0;
    const posBlk = (pos === "C" || pos === "PF") ? 0.12 : 0;
    return {
      rebW: Number(clamp(0.08 + Math.max(0, reb - 55) * 0.0055 + posReb, 0.08, 0.42).toFixed(3)),
      astW: Number(clamp(0.08 + Math.max(0, play - 55) * 0.0065 + posAst, 0.08, 0.44).toFixed(3)),
      stlW: Number(clamp(0.10 + Math.max(0, pdef - 55) * 0.0045, 0.10, 0.36).toFixed(3)),
      blkW: Number(clamp(0.04 + Math.max(0, idef - 55) * 0.0075 + posBlk, 0.04, 0.46).toFixed(3))
    };
  }

  // 完整 8 人真實歷史陣容（無任何無名隊友），保留 100% 真實 12 項 stats 與專屬 skills
  function buildEngineRoster(team, userSlot, roleType, isAway) {
    const posOrder = ["PG", "SG", "SF", "PF", "C"];
    const baseList = team.roster.map((pl, idx) => {
      const st = Object.assign({}, pl.stats || {});
      const w = computePlayerWeights(st, pl.pos);
      return Object.assign({
        num: pl.jersey || (idx + 1),
        name: getPlayerName(pl),
        pos: pl.pos,
        role: idx < 5 ? "STARTER" : "BENCH",
        ovr: pl.ovr,
        heightCm: pl.heightCm || 196,
        stats: st,
        skills: Array.isArray(pl.skills) ? pl.skills.slice() : [],
        isRival: false,
        _legendsExactProfile: true
      }, w, st);
    });

    if (isAway) {
      let aceIdx = 0;
      baseList.forEach((p, idx) => { if (p.ovr > baseList[aceIdx].ovr) aceIdx = idx; });
      baseList[aceIdx].isRival = true;
      return baseList;
    }

    const userStats = Object.assign({}, userSlot.stats || userSlot.attrs || {});
    const uw = computePlayerWeights(userStats, userSlot.pos);
    const userObj = Object.assign({}, userSlot.rawPlayer, uw, userStats, {
      name: userSlot.name,
      num: userSlot.num || 23,
      pos: userSlot.pos,
      ovr: userSlot.ovr,
      heightCm: userSlot.heightCm || 192,
      role: roleType === "sixth_man" ? "BENCH" : "STARTER",
      isUser: true,
      skills: Array.isArray(userSlot.skills) ? userSlot.skills.slice() : [],
      stats: userStats,
      attrs: Object.assign({}, userStats),
      _legendsExactProfile: true
    });

    if (roleType === "sixth_man") {
      // 保留前 7 位經典球星，玩家作為第 6 人取代第 8 位替補
      baseList[7] = baseList[5];
      baseList[5] = userObj;
    } else {
      // 玩家取代同位置先發，原本該位置先發退居第六人（隊友依然全是有名字的歷史球星）
      let replaceIdx = baseList.findIndex((p, i) => i < 5 && p.pos === userSlot.pos);
      if (replaceIdx < 0) replaceIdx = posOrder.indexOf(userSlot.pos);
      if (replaceIdx < 0 || replaceIdx >= 5) replaceIdx = 1;
      const bumped = Object.assign({}, baseList[replaceIdx], { role: "BENCH" });
      baseList[replaceIdx] = userObj;
      baseList[7] = baseList[5];
      baseList[5] = bumped;
    }
    return baseList;
  }

  function launchRealLegendsMatch() {
    const b = CUP.bracket;
    const m = getCurrentPlayerMatchup();
    if (!b || !m) return;
    const oppId = m.a === b.teamId ? m.b : m.a;
    const myTeam = getTeamById(b.teamId);
    const oppTeam = getTeamById(oppId);
    const roundName = ["8 強淘汰賽", "4 強準決賽", "經典總決賽"][b.round];

    if (typeof global.BTLaunchLegendsMatch !== "function") {
      alert("找不到主遊戲 5v5 比賽引擎橋接函式，請確認 index.html 已套用最新補丁。");
      return;
    }

    const homeRoster = buildEngineRoster(myTeam, b.player, b.roleType, false);
    const awayRoster = buildEngineRoster(oppTeam, null, "starter", true);

    const modal = document.getElementById("btLegendsCupModal");
    if (modal) modal.classList.add("hidden");

    global.BTLaunchLegendsMatch({
      roundName,
      roleType: b.roleType,
      homeName: `${myTeam.badge} ${getTeamName(myTeam, true)}`,
      awayName: `${oppTeam.badge} ${getTeamName(oppTeam, true)}`,
      homeRoster,
      awayRoster,
      userPlayerSnapshot: b.player,
      onComplete: (res) => {
        handleRealMatchComplete(res, myTeam, oppTeam, roundName);
      }
    });
  }

  function handleRealMatchComplete(res, myTeam, oppTeam, roundName) {
    const b = CUP.bracket;
    const curSlot = getCurrentPlayerMatchup();
    const won = !!res.won;

    if (curSlot.a === b.teamId) { curSlot.sa = res.myScore; curSlot.sb = res.oppScore; }
    else { curSlot.sb = res.myScore; curSlot.sa = res.oppScore; }
    curSlot.winner = won ? b.teamId : oppTeam.id;

    if (b.round === 0) {
      for (let i = 1; i < 4; i++) {
        const c = simCpuMatch(b.qf[i].a, b.qf[i].b);
        b.qf[i].sa = c.sa; b.qf[i].sb = c.sb; b.qf[i].winner = c.winner;
      }
      b.sf[0] = { a: b.qf[0].winner, b: b.qf[1].winner, sa: null, sb: null, winner: null, hasPlayer: won };
      b.sf[1] = { a: b.qf[2].winner, b: b.qf[3].winner, sa: null, sb: null, winner: null, hasPlayer: false };
    } else if (b.round === 1) {
      const c = simCpuMatch(b.sf[1].a, b.sf[1].b);
      b.sf[1].sa = c.sa; b.sf[1].sb = c.sb; b.sf[1].winner = c.winner;
      b.final = { a: b.sf[0].winner, b: b.sf[1].winner, sa: null, sb: null, winner: null, hasPlayer: won };
    }

    b.totals.games += 1;
    b.totals.pts += (res.pts || 0);
    b.totals.reb += (res.reb || 0);
    b.totals.ast += (res.ast || 0);
    b.totals.stl += (res.stl || 0);
    b.totals.blk += (res.blk || 0);
    b.totals.diff += ((res.myScore || 0) - (res.oppScore || 0));
    b.totals.qtePerfects += (res.qtePerfects || 0);
    b.history.push({ round: roundName, oppId: oppTeam.id, myScore: res.myScore, oppScore: res.oppScore, won });

    if (won) {
      b.wins += 1;
      if (b.round === 2) b.champion = true;
      else b.round += 1;
    } else {
      b.eliminated = true;
    }

    CUP.lastMatchResult = Object.assign({ roundName, myTeam, oppTeam }, res);
    CUP.antiMisclickUntil = Date.now() + 550;
    CUP.stage = "postmatch";
    CUP.tab = "play";

    const modal = document.getElementById("btLegendsCupModal");
    if (modal) modal.classList.remove("hidden");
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
    const qtePts = b.totals.qtePerfects * 240;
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
          <div class="lc-sub">真實 5v5 歷史超巨淘汰賽・全服聯網排行</div>
        </div>
        <div class="lc-header-actions">
          <button type="button" class="lc-pill-btn ${isFic ? "fictional" : ""}" id="btnLcToggleRoster">
            ${isFic ? "🛡️ 架空傳奇名" : "🏀 真實球星名"}
          </button>
          <button type="button" class="bt-lang-toggle" data-no-i18n="1" style="font-size:10.5px; padding:4px 8px;">${(global.BTI18n && global.BTI18n.isEn && global.BTI18n.isEn()) ? "🌐 繁中" : "🌐 EN"}</button>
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
      CUP.rosterMode = CUP.rosterMode === "real" ? "fictional" : "real";
      if (global.BTLegendsLeaderboard) {
        await global.BTLegendsLeaderboard.kvSet("roster_mode", CUP.rosterMode);
      }
      render();
    };
    document.getElementById("btnLcTabPlay").onclick = () => { CUP.tab = "play"; render(); };
    document.getElementById("btnLcTabLb").onclick = () => { CUP.tab = "leaderboard"; render(); };

    const body = document.getElementById("lcBody");
    if (CUP.tab === "leaderboard") renderLeaderboardView(body);
    else if (CUP.stage === "setup") renderSetupView(body);
    else if (CUP.stage === "bracket") renderBracketView(body);
    else if (CUP.stage === "postmatch") renderPostMatchView(body);
    else renderResultView(body);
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

      <div class="lc-sec-title"><span>2. 選擇加入的歷史傳奇隊伍（完整 8 人實名輪換）</span></div>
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
        <div style="font-size:11px; color:#93C5FD;">🏀 8 人全實名輪換＋真實 12 項屬性與專屬招牌技能，直連主遊戲 5v5 引擎</div>
      </div>
      <button type="button" class="lc-cta primary" id="btnLcStartTourney">🔥 開打 8 強單敗淘汰賽（3 勝奪冠）</button>
    `;

    body.querySelectorAll("[data-slot-idx]").forEach((el) => {
      el.onclick = () => { CUP.selectedSlotIdx = Number(el.dataset.slotIdx); render(); };
    });
    body.querySelectorAll("[data-team-id]").forEach((el) => {
      el.onclick = () => { CUP.selectedTeamId = el.dataset.teamId; render(); };
    });
    body.querySelectorAll("[data-role]").forEach((el) => {
      el.onclick = () => { CUP.roleType = el.dataset.role; render(); };
    });
    document.getElementById("btnLcStartTourney").onclick = startNewTournament;
  }

  function renderMatchupCard(m) {
    if (!m || !m.a) return `<div class="lc-matchup" style="color:#94A3B8; text-align:center;">待定</div>`;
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
      <button type="button" class="lc-cta primary" id="btnLcPlayRound">⚔️ 進入真實 5v5 賽場・${roundTitle}</button>
      <button type="button" class="lc-cta" id="btnLcBackSetup" style="background:#FFF; margin-top:6px; font-size:13px; padding:8px;">↺ 重新選擇角色／隊伍</button>
    `;
    document.getElementById("btnLcPlayRound").onclick = launchRealLegendsMatch;
    document.getElementById("btnLcBackSetup").onclick = () => { CUP.stage = "setup"; render(); };
  }

  function renderPostMatchView(body) {
    const r = CUP.lastMatchResult;
    const b = CUP.bracket;
    const lockActive = Date.now() < CUP.antiMisclickUntil;
    body.innerHTML = `
      <div class="lc-summary-box" style="text-align:center; padding:12px;">
        <div style="font-size:12px; color:#FDE047; font-weight:900;">${escHtml(r.roundName)}・終場戰報</div>
        <div style="font-size:20px; font-weight:900; color:${r.won ? "#FDE047" : "#FCA5A5"}; margin:4px 0;">
          ${r.won ? "🎉 晉級下一輪！" : "💔 止步本輪，雖敗猶榮"}
        </div>
        <div style="font-size:24px; font-weight:900; letter-spacing:1px;">
          ${r.myTeam.badge} ${r.myScore} : ${r.oppScore} ${r.oppTeam.badge}
        </div>
        <div style="font-size:11.5px; color:#CBD5E1; margin-top:4px;">
          🏆 本場 MVP：【${escHtml(r.mvpTeam)}】${escHtml(r.mvpName)}（${escHtml(r.mvpLine)}）
        </div>
        <div class="lc-box-strip">
          <div>得分<b>${r.pts}</b></div>
          <div>籃板<b>${r.reb}</b></div>
          <div>助攻<b>${r.ast}</b></div>
          <div>抄/鍋<b>${(r.stl || 0) + (r.blk || 0)}</b></div>
          <div>完美QTE<b>${r.qtePerfects || 0}</b></div>
        </div>
      </div>
      <button type="button" class="lc-cta primary" id="btnLcAfterMatch" ${lockActive ? "disabled" : ""}>
        ${b.champion || b.eliminated ? "🏆 查看總決賽結算與上榜" : "➡️ 返回對陣圖準備下一戰"}
      </button>
    `;
    document.getElementById("btnLcAfterMatch").onclick = () => {
      if (b.champion || b.eliminated) CUP.stage = "result";
      else CUP.stage = "bracket";
      render();
    };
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
        <button type="button" class="lc-cta primary" id="btnLcSubmitScore" ${(CUP.submitted || (b.player && b.player.isGuest)) ? "disabled" : ""}>
          ${(b.player && b.player.isGuest) ? "🔒 試玩角色不可登錄排行（請先建生涯存檔）" : (CUP.submitted ? "✅ 已提交本次戰績" : "☁️ 提交戰績上全服排行榜")}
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
      const icons = b.history.map((h) => (h.won ? "✅" : "❌")).join("");
      const isEn = !!(global.BTI18n && global.BTI18n.isEn && global.BTI18n.isEn());
      const teamDisp = isEn && global.BTI18n ? global.BTI18n.translateText(getTeamName(myTeam, true)) : getTeamName(myTeam, true);
      const text = (isEn ? [
        `🏀 Basketball Time — Classic Legends Cup`,
        `${b.champion ? "🏆 CHAMPION!" : `⚔️ ${b.wins} Win(s)`} | Score: ${calc.total.toLocaleString()}`,
        `👤 ${b.player.name} (OVR ${b.player.ovr}) × ${myTeam.badge} ${teamDisp} (${calc.breakdown.mult.toFixed(2)}x)`,
        `📊 Avg ${calc.avgPts} PTS / ${calc.avgReb} REB / ${calc.avgAst} AST | Run: ${icons}`,
        `👉 https://bugkwchang.github.io/Basketball-Time/`
      ] : [
        `🏀《籃球時光》經典傳奇盃戰報`,
        `${b.champion ? "🏆 奪得總冠軍！" : `⚔️ 取得 ${b.wins} 勝`}｜總分 ${calc.total.toLocaleString()}`,
        `👤 ${b.player.name} (OVR ${b.player.ovr}) × ${myTeam.badge} ${getTeamName(myTeam, true)} (${calc.breakdown.mult.toFixed(2)}x)`,
        `📊 場均 ${calc.avgPts}分 ${calc.avgReb}板 ${calc.avgAst}助｜淘汰賽：${icons}`,
        `👉 https://bugkwchang.github.io/Basketball-Time/`
      ]).join("\n");
      const copyFallback = (str) => {
        const ta = document.createElement("textarea");
        ta.value = str;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        let ok = false;
        try { ok = document.execCommand("copy"); } catch (_) {}
        document.body.removeChild(ta);
        return ok;
      };
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(text);
        } else if (!copyFallback(text)) {
          throw new Error("no_clipboard");
        }
        if (typeof global.showToast === "function") global.showToast("📋 已複製戰報文字，可直接貼到 Threads / Discord！");
        else alert("已複製戰報文字！");
      } catch (_) {
        if (copyFallback(text)) {
          if (typeof global.showToast === "function") global.showToast("📋 已複製戰報文字，可直接貼到 Threads / Discord！");
          else alert("已複製戰報文字！");
        } else {
          prompt("複製以下戰報文字：", text);
        }
      }
    };

    document.getElementById("btnLcGoLb").onclick = () => { CUP.tab = "leaderboard"; render(); };
    document.getElementById("btnLcPlayAgain").onclick = () => { CUP.stage = "setup"; render(); };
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
      el.onclick = () => { CUP.lbMode = el.dataset.lb; render(); };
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

  async function open(defaultTab) {
    injectStyles();
    const modal = ensureOverlay();
    modal.classList.remove("hidden");
    try {
      await ensureDataLoaded();
      CUP.slots = await readAllCareerSlots();
      if (CUP.selectedSlotIdx >= CUP.slots.length) CUP.selectedSlotIdx = 0;
      CUP.tab = defaultTab === "leaderboard" ? "leaderboard" : "play";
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
    const modal = document.getElementById("btLegendsCupModal");
    if (modal) modal.classList.add("hidden");
  }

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

  if (typeof global.addEventListener === "function") {
    global.addEventListener("bt:langchange", () => {
      const ov = document.getElementById("lcOverlay");
      if (ov && !ov.classList.contains("hidden") && ov.style.display !== "none") {
        try { render(); } catch (_) {}
      }
    });
  }

  global.BTLegendsCup = { open, close, bindEntryButtons };
})(window);
