/**
 * 籃球時光 — 經典傳奇盃 Supabase 聯網排行榜模組 (legends_v1)
 * 支援：GitHub Pages / itch.io iframe / Android APK (離線佇列自動補傳)
 */
(function (global) {
  "use strict";

  // ==========================================================================
  // 【設定區】請在 Supabase 執行完 supabase_setup.sql 後，將兩個公開值貼到這裡：
  // 路徑：Supabase Dashboard -> Project Settings -> API
  // ==========================================================================
  const SUPABASE_CONFIG = {
    URL: "https://ahrqkjvimspbezcyvmgo.supabase.co",
    ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFocnFranZpbXNwYmV6Y3l2bWdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDc5MzQsImV4cCI6MjExMjkyMzkzNH0.NsIJpUa_4Zn1Qe3b-0nGiIo7IsoOAA9cRUZFbXaadSI",
    RULESET_VERSION: "legends_v1"
  };

  const META_DB_NAME = "BTLegendsMetaDB";
  const META_STORE = "kv";
  const PENDING_STORE = "pending_scores";
  const DEMO_STORAGE_KEY = "bt_legends_demo_lb_v1";

  const INITIAL_DEMO_ROWS = [
    {
      id: "demo_1", player_uuid: "demo-u1", nickname: "風城老球迷", player_name: "林書豪二世",
      player_pos: "PG", player_ovr: 94, team_id: "det04", role_type: "starter",
      wins: 3, champion: true, score: 11840, avg_pts: 28.7, avg_reb: 5.3, avg_ast: 9.7,
      qte_perfects: 7, platform: "apk", ruleset_version: "legends_v1", updated_at: "2026-12-15T10:00:00Z"
    },
    {
      id: "demo_2", player_uuid: "demo-u2", nickname: "澳門三分王", player_name: "陳志豪",
      player_pos: "SG", player_ovr: 83, team_id: "sas14", role_type: "starter",
      wins: 3, champion: true, score: 11290, avg_pts: 25.3, avg_reb: 4.0, avg_ast: 6.3,
      qte_perfects: 6, platform: "web", ruleset_version: "legends_v1", updated_at: "2026-12-15T09:30:00Z"
    },
    {
      id: "demo_3", player_uuid: "demo-u3", nickname: "紫金曼巴魂", player_name: "張家瑋",
      player_pos: "SF", player_ovr: 97, team_id: "lal01", role_type: "starter",
      wins: 3, champion: true, score: 10560, avg_pts: 31.0, avg_reb: 7.7, avg_ast: 5.0,
      qte_perfects: 5, platform: "itch", ruleset_version: "legends_v1", updated_at: "2026-12-15T08:45:00Z"
    },
    {
      id: "demo_4", player_uuid: "demo-u4", nickname: "灣區浪花弟", player_name: "吳冠宇",
      player_pos: "PG", player_ovr: 81, team_id: "gsw17", role_type: "sixth_man",
      wins: 3, champion: true, score: 9980, avg_pts: 22.0, avg_reb: 3.3, avg_ast: 8.0,
      qte_perfects: 6, platform: "web", ruleset_version: "legends_v1", updated_at: "2026-12-15T08:10:00Z"
    },
    {
      id: "demo_5", player_uuid: "demo-u5", nickname: "禁區火鍋怪", player_name: "黃柏翰",
      player_pos: "C", player_ovr: 85, team_id: "chi96", role_type: "starter",
      wins: 2, champion: false, score: 7420, avg_pts: 19.3, avg_reb: 13.7, avg_ast: 2.7,
      qte_perfects: 4, platform: "apk", ruleset_version: "legends_v1", updated_at: "2026-12-15T07:20:00Z"
    }
  ];

  // ---------- 安全存取 localStorage（防止 itch.io iframe SecurityError） ----------
  const _memFallback = {};
  function safeLSGet(key) {
    try { return global.localStorage ? global.localStorage.getItem(key) : (_memFallback[key] || null); }
    catch (_) { return _memFallback[key] || null; }
  }
  function safeLSSet(key, val) {
    _memFallback[key] = String(val);
    try { if (global.localStorage) global.localStorage.setItem(key, String(val)); } catch (_) {}
  }

  // ---------- 平台自動偵測（web / itch / apk） ----------
  function detectPlatform() {
    try {
      const proto = String(location.protocol || "").toLowerCase();
      const host = String(location.hostname || "").toLowerCase();
      const ua = String(navigator.userAgent || "");
      if (global.Capacitor || global.cordova || proto === "capacitor:" || proto === "file:" ||
          (host === "localhost" && /Android/i.test(ua)) || /; wv\)/i.test(ua)) {
        return "apk";
      }
      if (host.includes("itch.zone") || host.includes("hwcdn.net") || host.includes("itch.io") ||
          (document.referrer && document.referrer.toLowerCase().includes("itch.io"))) {
        return "itch";
      }
    } catch (_) {}
    return "web";
  }

  function isConfigured() {
    const u = (SUPABASE_CONFIG.URL || "").trim();
    const k = (SUPABASE_CONFIG.ANON_KEY || "").trim();
    return u.startsWith("https://") && k.length > 20;
  }

  // ---------- IndexedDB（儲存 player_uuid、暱稱、待補傳佇列） ----------
  let _metaDbPromise = null;
  function openMetaDB() {
    if (_metaDbPromise) return _metaDbPromise;
    _metaDbPromise = new Promise((resolve) => {
      if (!global.indexedDB) { resolve(null); return; }
      try {
        const req = indexedDB.open(META_DB_NAME, 1);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE);
          if (!db.objectStoreNames.contains(PENDING_STORE)) db.createObjectStore(PENDING_STORE, { keyPath: "localId" });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return _metaDbPromise;
  }

  async function kvGet(key) {
    const db = await openMetaDB();
    if (!db) return safeLSGet("bt_leg_" + key);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(META_STORE, "readonly");
        const req = tx.objectStore(META_STORE).get(key);
        req.onsuccess = () => resolve(req.result !== undefined ? req.result : safeLSGet("bt_leg_" + key));
        req.onerror = () => resolve(safeLSGet("bt_leg_" + key));
      } catch (_) {
        resolve(safeLSGet("bt_leg_" + key));
      }
    });
  }

  async function kvSet(key, val) {
    safeLSSet("bt_leg_" + key, typeof val === "string" ? val : JSON.stringify(val));
    const db = await openMetaDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(META_STORE, "readwrite");
        tx.objectStore(META_STORE).put(val, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
  }

  function genUuid() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return "bt-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10) + "-" + Math.random().toString(36).slice(2, 6);
  }

  async function getPlayerIdentity() {
    let uuid = await kvGet("player_uuid");
    if (!uuid || String(uuid).length < 8) {
      uuid = genUuid();
      await kvSet("player_uuid", uuid);
    }
    const nickname = (await kvGet("nickname")) || "";
    const shortTag = String(uuid).replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase();
    return { uuid: String(uuid), nickname: String(nickname), shortTag };
  }

  async function saveNickname(nick) {
    const clean = String(nick || "").replace(/[\r\n\t<>]/g, "").trim().slice(0, 20);
    await kvSet("nickname", clean);
    return clean;
  }

  // ---------- 防作弊比賽摘要雜湊 ----------
  function computeMatchDigest(payload) {
    const raw = [
      payload.player_uuid,
      payload.team_id,
      payload.player_ovr,
      payload.wins,
      payload.champion ? 1 : 0,
      payload.score,
      payload.qte_perfects,
      payload.duration_sec,
      SUPABASE_CONFIG.RULESET_VERSION
    ].join("|");
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "v1_" + (h >>> 0).toString(16).padStart(8, "0");
  }

  // ---------- 離線待上傳佇列（APK / 弱網專用） ----------
  async function enqueuePending(payload) {
    const item = Object.assign({ localId: "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), queuedAt: Date.now() }, payload);
    const db = await openMetaDB();
    if (!db) {
      const list = JSON.parse(safeLSGet("bt_leg_pending") || "[]");
      list.push(item);
      safeLSSet("bt_leg_pending", JSON.stringify(list.slice(-10)));
      return item;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(PENDING_STORE, "readwrite");
        tx.objectStore(PENDING_STORE).put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => resolve(item);
      } catch (_) { resolve(item); }
    });
  }

  async function getPendingList() {
    const db = await openMetaDB();
    if (!db) {
      try { return JSON.parse(safeLSGet("bt_leg_pending") || "[]"); } catch (_) { return []; }
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(PENDING_STORE, "readonly");
        const req = tx.objectStore(PENDING_STORE).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async function removePending(localId) {
    const db = await openMetaDB();
    if (!db) {
      const list = (JSON.parse(safeLSGet("bt_leg_pending") || "[]")).filter((x) => x.localId !== localId);
      safeLSSet("bt_leg_pending", JSON.stringify(list));
      return;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(PENDING_STORE, "readwrite");
        tx.objectStore(PENDING_STORE).delete(localId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
  }

  // ---------- Demo 本地榜單（未填 Supabase URL 時可完整試玩） ----------
  function loadDemoRows() {
    try {
      const raw = safeLSGet(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return INITIAL_DEMO_ROWS.slice();
  }

  function saveDemoRow(payload) {
    const rows = loadDemoRows();
    const idx = rows.findIndex((r) => r.player_uuid === payload.player_uuid && r.team_id === payload.team_id);
    if (idx >= 0) {
      if (rows[idx].score >= payload.score) {
        rows[idx].nickname = payload.nickname;
        safeLSSet(DEMO_STORAGE_KEY, JSON.stringify(rows));
        return { ok: true, demo: true, improved: false, best_score: rows[idx].score, message: "示範模式：已保留該隊更高紀錄" };
      }
      rows[idx] = Object.assign({}, rows[idx], payload, { updated_at: new Date().toISOString() });
    } else {
      rows.push(Object.assign({ id: "local_" + Date.now(), updated_at: new Date().toISOString() }, payload));
    }
    safeLSSet(DEMO_STORAGE_KEY, JSON.stringify(rows));
    return { ok: true, demo: true, improved: true, best_score: payload.score, message: "示範模式：已寫入本地榜單（填入 Supabase 設定後即升級全服聯網）" };
  }

  // ---------- Supabase REST / RPC 核心通訊 ----------
  function getHeaders() {
    return {
      "Content-Type": "application/json",
      "apikey": SUPABASE_CONFIG.ANON_KEY.trim(),
      "Authorization": "Bearer " + SUPABASE_CONFIG.ANON_KEY.trim()
    };
  }

  async function postToSupabase(payload) {
    const base = SUPABASE_CONFIG.URL.trim().replace(/\/+$/, "");
    const res = await fetch(`${base}/rest/v1/rpc/submit_legends_score`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        p_player_uuid: payload.player_uuid,
        p_nickname: payload.nickname,
        p_player_name: payload.player_name,
        p_player_pos: payload.player_pos,
        p_player_ovr: Math.round(payload.player_ovr),
        p_team_id: payload.team_id,
        p_role_type: payload.role_type || "starter",
        p_wins: Math.round(payload.wins),
        p_champion: !!payload.champion,
        p_score: Math.round(payload.score),
        p_avg_pts: Number(payload.avg_pts || 0),
        p_avg_reb: Number(payload.avg_reb || 0),
        p_avg_ast: Number(payload.avg_ast || 0),
        p_qte_perfects: Math.round(payload.qte_perfects || 0),
        p_platform: payload.platform || detectPlatform(),
        p_ruleset_version: SUPABASE_CONFIG.RULESET_VERSION,
        p_duration_sec: Math.max(12, Math.round(payload.duration_sec || 30)),
        p_match_digest: payload.match_digest || computeMatchDigest(payload)
      })
    });
    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }
    const data = await res.json();
    return data || { ok: true, message: "已上傳排行榜" };
  }

  async function submitScore(rawInput) {
    const idInfo = await getPlayerIdentity();
    const nickname = await saveNickname(rawInput.nickname || idInfo.nickname || "無名傳奇");
    const payload = {
      player_uuid: idInfo.uuid,
      nickname: nickname || "無名傳奇",
      player_name: String(rawInput.player_name || "傳奇球員").slice(0, 24),
      player_pos: String(rawInput.player_pos || "SG"),
      player_ovr: Math.max(40, Math.min(99, Math.round(Number(rawInput.player_ovr) || 75))),
      team_id: String(rawInput.team_id || "chi96"),
      role_type: rawInput.role_type === "sixth_man" ? "sixth_man" : "starter",
      wins: Math.max(0, Math.min(3, Math.round(Number(rawInput.wins) || 0))),
      champion: !!rawInput.champion,
      score: Math.max(0, Math.min(25000, Math.round(Number(rawInput.score) || 0))),
      avg_pts: Number((Number(rawInput.avg_pts) || 0).toFixed(1)),
      avg_reb: Number((Number(rawInput.avg_reb) || 0).toFixed(1)),
      avg_ast: Number((Number(rawInput.avg_ast) || 0).toFixed(1)),
      qte_perfects: Math.max(0, Math.round(Number(rawInput.qte_perfects) || 0)),
      platform: detectPlatform(),
      ruleset_version: SUPABASE_CONFIG.RULESET_VERSION,
      duration_sec: Math.max(12, Math.round(Number(rawInput.duration_sec) || 45))
    };
    payload.match_digest = computeMatchDigest(payload);

    if (!isConfigured()) {
      return saveDemoRow(payload);
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      await enqueuePending(payload);
      return { ok: true, queued: true, message: "目前離線：已暫存本機，連網後自動同步上榜！" };
    }

    try {
      const result = await postToSupabase(payload);
      return result;
    } catch (err) {
      await enqueuePending(payload);
      return { ok: true, queued: true, message: "網路連線異常：已暫存本機待上傳佇列，稍後自動補傳！" };
    }
  }

  async function flushPendingScores() {
    if (!isConfigured()) return { synced: 0, remaining: 0 };
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const list = await getPendingList();
      return { synced: 0, remaining: list.length };
    }
    const list = await getPendingList();
    let synced = 0;
    for (const item of list) {
      try {
        const res = await postToSupabase(item);
        if (res && (res.ok || res.code === "OUTDATED_VERSION" || res.code === "INVALID_SCORE")) {
          await removePending(item.localId);
          if (res.ok) synced++;
        }
      } catch (_) {
        break; // 網路仍不穩，保留剩餘項目待下次重試
      }
    }
    const left = await getPendingList();
    return { synced, remaining: left.length };
  }

  async function fetchLeaderboard(mode, teamFilter) {
    // mode: "overall" | "underdog" | "team"
    if (!isConfigured()) {
      let rows = loadDemoRows().sort((a, b) => b.score - a.score);
      if (mode === "underdog") {
        rows = rows.filter((r) => Number(r.player_ovr) <= 85);
      } else if (mode === "team") {
        if (teamFilter && teamFilter !== "ALL") {
          rows = rows.filter((r) => r.team_id === teamFilter);
        } else {
          // 各隊隊史第一人
          const byTeam = {};
          rows.forEach((r) => {
            if (!byTeam[r.team_id] || r.score > byTeam[r.team_id].score) byTeam[r.team_id] = r;
          });
          rows = Object.values(byTeam).sort((a, b) => b.score - a.score);
        }
      }
      return { demo: true, online: false, rows: rows.slice(0, 50) };
    }

    // 嘗試先補傳離線佇列
    await flushPendingScores().catch(() => {});

    const base = SUPABASE_CONFIG.URL.trim().replace(/\/+$/, "");
    const params = new URLSearchParams();
    params.set("select", "id,player_uuid,nickname,player_name,player_pos,player_ovr,team_id,role_type,wins,champion,score,avg_pts,avg_reb,avg_ast,qte_perfects,platform,updated_at");
    params.set("ruleset_version", "eq." + SUPABASE_CONFIG.RULESET_VERSION);
    params.set("order", "score.desc,updated_at.asc");

    if (mode === "underdog") {
      params.set("player_ovr", "lte.85");
      params.set("limit", "50");
    } else if (mode === "team" && teamFilter && teamFilter !== "ALL") {
      params.set("team_id", "eq." + teamFilter);
      params.set("limit", "30");
    } else if (mode === "team") {
      params.set("limit", "200");
    } else {
      params.set("limit", "50");
    }

    const res = await fetch(`${base}/rest/v1/legends_leaderboard?${params.toString()}`, {
      method: "GET",
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("排行榜讀取失敗 (HTTP " + res.status + ")");
    let rows = await res.json();
    if (!Array.isArray(rows)) rows = [];

    if (mode === "team" && (!teamFilter || teamFilter === "ALL")) {
      const byTeam = {};
      rows.forEach((r) => {
        if (!byTeam[r.team_id] || r.score > byTeam[r.team_id].score) byTeam[r.team_id] = r;
      });
      rows = Object.values(byTeam).sort((a, b) => b.score - a.score);
    }

    return { demo: false, online: true, rows };
  }

  // 自動監聽恢復連線 -> 補傳離線戰績
  if (typeof global.addEventListener === "function") {
    global.addEventListener("online", () => {
      flushPendingScores().then((r) => {
        if (r && r.synced > 0 && typeof global.showToast === "function") {
          global.showToast(`☁️ 已自動同步 ${r.synced} 筆離線經典傳奇盃戰績至全服排行榜！`);
        }
      }).catch(() => {});
    });
  }

  global.BTLegendsLeaderboard = {
    CONFIG: SUPABASE_CONFIG,
    isConfigured,
    detectPlatform,
    getPlayerIdentity,
    saveNickname,
    submitScore,
    flushPendingScores,
    getPendingList,
    fetchLeaderboard,
    kvGet,
    kvSet
  };
})(window);
