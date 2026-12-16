function _esc(s) {
  if (typeof window !== "undefined" && typeof window.escapeHtml === "function") return window.escapeHtml(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
/* =========================================================================
   《籃球時光》UI Refactor Controller v2 (ui-refactor.js)
   - One-page mobile Hub with drill-down modals (Match / Me / Team)
   - Compact Live Match HUD + floating Live Detailed Stats modal
   - Pre-Match Coach Directive with real Trust & Chemistry defiance penalties
   - Clickable Player Detail Cards everywhere
   - Clean talent roll without avg diffs & robust tutorial match
   ========================================================================= */

window.BTUI = (() => {
  const getSeason = () => (typeof Season !== "undefined" ? Season : null);
  const getDB = () => (typeof DB !== "undefined" ? DB : null);
  const getMatch = () => (typeof Match !== "undefined" ? Match : null);
  const getPosHeightBase = () =>
    (typeof POS_HEIGHT_BASE !== "undefined" ? POS_HEIGHT_BASE : { PG: 178, SG: 185, SF: 192, PF: 198, C: 205 });

  let rosterExpanded = false;
  let currentCreateStep = 1;
  let pendingFocusAction = null;
  let activeCoachFocus = null;
  let isTutorialMatch = false;
  let preMatchSnapshot = null;
  let settlementOnContinue = null;
  let settlementUnlockTimer = null;
  let activeDrawerSectionId = null;
  let phaseBeforeLiveDetail = null;

  const COACH_FOCUS_OPTIONS = [
    {
      id: "SCORE_ATTACK",
      icon: "🔥",
      title: "火力全開 · 進攻終結",
      tag: "得分專注",
      quote: "「拉開空間，這場你負責終結！」",
      fx: "出手權重↑ · 命中 +3.5% · 張力 +15%（體力消耗 +6%）",
      buildGoal: (rotKey, uOvr = 72) => {
        const roleBase = rotKey === "ACE" ? 18 : (rotKey === "STAR" ? 15 : (rotKey === "STARTER" ? 12 : (rotKey === "ROTATION" ? 8 : 5)));
        const target = Math.max(6, Math.round(roleBase + Math.max(-2, Math.min(4, (uOvr - 72) * 0.2))));
        return {
          target,
          label: `本場得分 ≥ ${target} 分`,
          rewardText: "達標：教練信任 +4、個人名氣 +3",
          check: (u) => (u.pts || 0) >= target,
          progressText: (u) => `得分 ${u.pts || 0} / ${target}`,
          applyReward: (p) => {
            p.coachTrust = Math.min(100, (p.coachTrust || 35) + 4);
            p.reputation = Math.min(100, (p.reputation || 45) + 3);
            return "教練信任 +4、名氣 +3";
          }
        };
      }
    },
    {
      id: "PLAYMAKE_LINK",
      icon: "🧠",
      title: "串聯全隊 · 戰術組織",
      tag: "組織專注",
      quote: "「多看空檔，用傳球撕開防線！」",
      fx: "失誤率 -2.5% · 隊友命中 +3% · 助攻權重↑",
      buildGoal: (rotKey, uOvr = 72, pos = "SG") => {
        const roleBase = (rotKey === "ACE" || rotKey === "STAR") ? 6 : (rotKey === "STARTER" ? 5 : (rotKey === "ROTATION" ? 3 : 2));
        const posAdj = (pos === "C") ? -2 : ((pos === "PF") ? -1 : 0);
        const target = Math.max(2, roleBase + posAdj);
        return {
          target,
          label: `本場助攻 ≥ ${target} 次且失誤 ≤ 3`,
          rewardText: "達標：教練信任 +5、球隊化學反應 +2",
          check: (u) => (u.ast || 0) >= target && (u.tov || 0) <= 3,
          progressText: (u) => `助攻 ${u.ast || 0}/${target} · 失誤 ${u.tov || 0}`,
          applyReward: (p, season) => {
            p.coachTrust = Math.min(100, (p.coachTrust || 35) + 5);
            if (typeof adjustTeamChemistry === "function") adjustTeamChemistry(2);
            else if (season && season.teamOps) season.teamOps.chemistry = Math.min(100, (season.teamOps.chemistry || 65) + 2);
            return "教練信任 +5、球隊化學 +2";
          }
        };
      }
    },
    {
      id: "LOCKDOWN_DEF",
      icon: "🛡️",
      title: "鐵血鎖死 · 防守籃板",
      tag: "防守專注",
      quote: "「貼死對方王牌，拚下每個籃板！」",
      fx: "對手命中 -3.5% · 抄截／封阻／籃板權重↑",
      buildGoal: (rotKey, uOvr = 72, pos = "SG") => {
        const roleBase = (rotKey === "ACE" || rotKey === "STAR") ? 9 : (rotKey === "STARTER" ? 7 : (rotKey === "ROTATION" ? 5 : 3));
        const posAdj = (pos === "PG" || pos === "SG") ? -2 : ((pos === "SF") ? -1 : 0);
        const target = Math.max(3, roleBase + posAdj);
        return {
          target,
          label: `防守貢獻（板 + 抄×2 + 帽×2）≥ ${target}`,
          rewardText: "達標：教練信任 +4、賽後體能額外保留 +4%",
          check: (u) => ((u.oreb || 0) + (u.dreb || 0) + (u.stl || 0) * 2 + (u.blk || 0) * 2) >= target,
          progressText: (u) => {
            const val = (u.oreb || 0) + (u.dreb || 0) + (u.stl || 0) * 2 + (u.blk || 0) * 2;
            return `防守分 ${val} / ${target}`;
          },
          applyReward: (p) => {
            p.coachTrust = Math.min(100, (p.coachTrust || 35) + 4);
            p.condition = Math.min(100, (typeof p.condition === "number" ? p.condition : 80) + 4);
            return "教練信任 +4、狀態回復 +4%";
          }
        };
      }
    }
  ];

  const POS_CARDS = [
    { code: "PG", shortName: "控球後衛", name: "控球後衛 (PG)", height: "~176cm", tags: ["組織", "速度", "外防"], desc: "全隊大腦 · 節奏掌控、快攻突破與外線壓迫" },
    { code: "SG", shortName: "得分後衛", name: "得分後衛 (SG)", height: "~183cm", tags: ["三分", "中投", "意志"], desc: "外線殺手 · 冷血三分、關鍵球與無球跑位火力" },
    { code: "SF", shortName: "小前鋒",   name: "小前鋒 (SF)",   height: "~189cm", tags: ["全能", "切投", "攻守"], desc: "全能搖擺 · 攻防一體、最容易上手的王牌翼側" },
    { code: "PF", shortName: "大前鋒",   name: "大前鋒 (PF)",   height: "~195cm", tags: ["籃板", "力量", "終結"], desc: "禁區鐵閘 · 硬漢對抗、二次進攻與協防護框" },
    { code: "C",  shortName: "中鋒",     name: "中鋒 (C)",      height: "~201cm", tags: ["護框", "籃板", "內線"], desc: "內線支柱 · 身高壓制、制空封阻與禁區統治力" }
  ];
  const ROOKIE_RANDOM_NAMES = [
    "林逸風", "陳冠宇", "張翔", "許明軒", "周子豪",
    "黃俊傑", "江柏翰", "吳承恩", "鄭浩然", "葉星辰",
    "梁凱文", "高志遠", "謝明哲", "蘇宇軒", "彭家豪"
  ];

  function escAttr(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function playerNameLinkHtml(name, teamHint = "", extraLabel = "") {
    const display = _esc(extraLabel || name);
    return `<button type="button" class="player-name-link" data-player-name="${escAttr(name)}" data-player-team="${escAttr(teamHint)}">${display}</button>`;
  }

  /* -------------------- DRILL-DOWN SECTION MODAL (ONE-PAGE HUB) -------------------- */
  function openSectionModal(title, badge, sectionId) {
    const modal = document.getElementById("hubDetailModal");
    const host = document.getElementById("hubDetailModalBody");
    const shelf = document.getElementById("hubDrawerShelf");
    const sec = document.getElementById(sectionId);
    if (!modal || !host || !shelf || !sec) return;

    // Return any previously mounted section back to shelf
    if (activeDrawerSectionId && activeDrawerSectionId !== sectionId) {
      const prev = document.getElementById(activeDrawerSectionId);
      if (prev) shelf.appendChild(prev);
    }
    activeDrawerSectionId = sectionId;
    document.getElementById("hubDetailModalTitle").textContent = title;
    const badgeEl = document.getElementById("hubDetailModalBadge");
    if (badgeEl) {
      badgeEl.textContent = badge || "";
      badgeEl.style.display = badge ? "" : "none";
    }
    host.appendChild(sec);
    modal.classList.remove("hidden");
  }

  function closeSectionModal() {
    const modal = document.getElementById("hubDetailModal");
    const shelf = document.getElementById("hubDrawerShelf");
    if (activeDrawerSectionId && shelf) {
      const prev = document.getElementById(activeDrawerSectionId);
      if (prev) shelf.appendChild(prev);
      activeDrawerSectionId = null;
    }
    if (modal) modal.classList.add("hidden");
  }

  function toggleBoxScoreFullMode(forceVal = null) {
    const wrap = document.getElementById("bsRosterWrap");
    const btn = document.getElementById("btnBsToggleFull");
    if (!wrap) return;
    const isFull = forceVal !== null ? Boolean(forceVal) : !wrap.classList.contains("bs-full-mode");
    wrap.classList.toggle("bs-full-mode", isFull);
    wrap.style.touchAction = isFull ? "pan-x pan-y" : "";
    if (btn) {
      btn.textContent = isFull ? "📱 切換精簡 6 欄" : "📊 展開詳盡 16 欄";
      btn.className = `manga-btn ${isFull ? "gold" : ""}`;
    }
  }

  function openPlayerMatchStatsPopup(pl, teamName, scoreSub = "") {
    const modal = document.getElementById("liveDetailStatsModal");
    if (!modal || !pl) return;
    phaseBeforeLiveDetail = null;
    document.getElementById("ldsSub").textContent = scoreSub || `${teamName || "單場詳盡數據"}`;
    document.getElementById("ldsPlayerName").innerHTML = `${playerNameLinkHtml(pl.name, teamName, `#${pl.num !== undefined ? pl.num : "--"} ${pl.name} (${pl.pos || "SG"})`)} <span class="tag gold">${pl.role === "STARTER" ? "先發" : "替補"}</span>`;

    const fgPct = pl.fga ? `${Math.round((pl.fgm / pl.fga) * 100)}%` : "—";
    const tpPct = pl.tpa ? `${Math.round((pl.tpm / pl.tpa) * 100)}%` : "—";
    const ftPct = pl.fta ? `${Math.round((pl.ftm / pl.fta) * 100)}%` : "—";
    const reb = (pl.oreb || 0) + (pl.dreb || 0);
    const minStr = typeof formatClock === "function" ? formatClock(pl.secPlayed || 0) : `${Math.round((pl.secPlayed || 0) / 60)}:00`;
    document.getElementById("ldsStatGrid").innerHTML = `
      <div class="live-stat-box"><div class="lbl">得分 PTS</div><div class="val">${pl.pts || 0}</div></div>
      <div class="live-stat-box"><div class="lbl">籃板 (進/防)</div><div class="val" style="font-size:15px;">${reb} (${pl.oreb || 0}/${pl.dreb || 0})</div></div>
      <div class="live-stat-box"><div class="lbl">助攻 AST</div><div class="val">${pl.ast || 0}</div></div>
      <div class="live-stat-box"><div class="lbl">抄截 / 封阻</div><div class="val">${pl.stl || 0} / ${pl.blk || 0}</div></div>
      <div class="live-stat-box"><div class="lbl">投籃 FG</div><div class="val" style="font-size:14.5px;">${pl.fgm || 0}/${pl.fga || 0} (${fgPct})</div></div>
      <div class="live-stat-box"><div class="lbl">三分 3PT</div><div class="val" style="font-size:14.5px;">${pl.tpm || 0}/${pl.tpa || 0} (${tpPct})</div></div>
      <div class="live-stat-box"><div class="lbl">罰球 FT</div><div class="val" style="font-size:14.5px;">${pl.ftm || 0}/${pl.fta || 0} (${ftPct})</div></div>
      <div class="live-stat-box"><div class="lbl">失誤 / 犯規</div><div class="val">${pl.tov || 0} / ${pl.pf || 0}</div></div>
      <div class="live-stat-box"><div class="lbl">上場 / +/-</div><div class="val" style="font-size:14.5px;">${minStr} · ${(pl.plusMinus || 0) > 0 ? "+" + pl.plusMinus : (pl.plusMinus || 0)}</div></div>
    `;
    const focusBox = document.getElementById("ldsFocusBox");
    if (focusBox) focusBox.style.display = "none";
    const fullBtn = document.getElementById("btnLiveOpenFullBox");
    if (fullBtn) fullBtn.style.display = "none";
    // Top-right circular X (#btnCloseLiveDetailStats) keeps fixed "✕" glyph
    modal.classList.remove("hidden");
  }

  function openPastMatchBoxScore(roundIdx) {
    const season = getSeason();
    const match = getMatch();
    if (!season || !Array.isArray(season.schedule) || !match) return;
    const g = season.schedule[roundIdx];
    if (!g || !g.played) return;

    closeSectionModal();
    const userTeam = (season.standings || []).find(t => t.isUserTeam) || { name: "我方" };
    const bs = g.boxScore;
    if (!bs) {
      if (typeof showToast === "function") {
        showToast(`R${g.round} ${userTeam.name} ${g.userScore}-${g.oppScore} ${g.oppName}${g.mvp ? ` ｜ 🏆MVP：${g.mvp.name} (${g.mvp.line})` : ""}`);
      }
      return;
    }

    // 舊存檔歷史數據一致性校驗：若橫幅 MVP 數據與實際數據表不符，直接依勝方最高效球員同步校正
    const won = bs.homeScore > bs.awayScore;
    const winRows = won ? (bs.homeTeam || []) : (bs.awayTeam || []);
    if (winRows.length) {
      const mvpRow = bs.mvp ? winRows.find(r => r && r.name === bs.mvp.name) : null;
      const expectedLine = mvpRow ? `${mvpRow.pts || 0}分 ${(mvpRow.oreb || 0) + (mvpRow.dreb || 0)}板 ${mvpRow.ast || 0}助` : "";
      if (!mvpRow || (bs.mvp && bs.mvp.line !== expectedLine)) {
        const gsOf = (r) => (r.pts || 0) + ((r.oreb || 0) + (r.dreb || 0)) + (r.ast || 0) * 1.3 + (r.stl || 0) * 2 + (r.blk || 0) * 2 - (r.tov || 0) * 0.8;
        const best = [...winRows].sort((a, b) => gsOf(b) - gsOf(a))[0];
        if (best) {
          bs.mvp = {
            name: best.name,
            team: won ? bs.homeName : bs.awayName,
            line: `${best.pts || 0}分 ${(best.oreb || 0) + (best.dreb || 0)}板 ${best.ast || 0}助`,
            isUser: Boolean(won && best.isUser)
          };
          g.mvp = bs.mvp;
        }
      }
    }
    match._historyView = bs;
    if (typeof activePauseTab !== "undefined") activePauseTab = "HOME";
    const stageLbl = g.stageLabel || `第 ${g.round} 輪`;
    document.getElementById("bsHeaderSub").textContent = `📜 歷史賽果回顧 · ${stageLbl}（${won ? "勝" : "負"}）`;
    document.getElementById("bsHeaderScore").textContent = `${bs.homeName} ${bs.homeScore} - ${bs.awayScore} ${bs.awayName}`;

    const stamp = document.getElementById("bsRankStamp");
    if (stamp) stamp.style.display = "none";

    const mvpEl = document.getElementById("bsMvpBanner");
    if (mvpEl) {
      if (bs.mvp) {
        mvpEl.style.display = "flex";
        mvpEl.innerHTML = `
          <div>
            <div style="font-size:11px; font-weight:900; color:#92400E;">🏆 本場最有價值球員 (MATCH MVP)</div>
            <div style="font-size:15.5px; font-weight:900;">${playerNameLinkHtml(bs.mvp.name, bs.mvp.team)}（${bs.mvp.team}）${bs.mvp.isUser ? " ⭐" : ""}</div>
          </div>
          <div style="font-size:12px; font-weight:900; text-align:right;">${bs.mvp.line || ""}</div>`;
      } else {
        mvpEl.style.display = "none";
      }
    }

    const qhArr = bs.qScoresHome || [bs.homeScore];
    const qaArr = bs.qScoresAway || [bs.awayScore];
    let qh = "<th>球隊</th>";
    for (let i = 0; i < qhArr.length; i++) qh += `<th>${i < 4 ? "Q" + (i + 1) : "OT" + (i - 3)}</th>`;
    qh += "<th>總分</th>";
    document.getElementById("bsQuarterHead").innerHTML = qh;
    document.getElementById("bsQuarterBody").innerHTML =
      `<tr><td class="left">${_esc(bs.homeName)}</td>${qhArr.map(v => `<td>${v}</td>`).join("")}<td><strong>${bs.homeScore}</strong></td></tr>` +
      `<tr><td class="left">${_esc(bs.awayName)}</td>${qaArr.map(v => `<td>${v}</td>`).join("")}<td><strong>${bs.awayScore}</strong></td></tr>`;

    document.getElementById("btnBsHomeTab").textContent = `${bs.homeName} (${(bs.homeTeam || []).length}人)`;
    document.getElementById("btnBsAwayTab").textContent = `${bs.awayName} (${(bs.awayTeam || []).length}人)`;
    toggleBoxScoreFullMode(false);
    if (typeof renderPauseTab === "function") renderPauseTab();

    const footer = document.getElementById("bsFooterBtns");
    if (footer) {
      footer.innerHTML = "";
    }
    document.getElementById("boxScoreModal").classList.remove("hidden");
  }

  /* -------------------- COMPACT LIVE MATCH DETAILED STATS MODAL -------------------- */
  function openLiveDetailStats() {
    const match = getMatch();
    const modal = document.getElementById("liveDetailStatsModal");
    if (!match || !modal || match.phase === "IDLE") return;

    if (match.phase !== "PAUSED_MENU" && match.phase !== "ENDED") {
      phaseBeforeLiveDetail = match.phase;
      match.phase = "PAUSED_MENU";
    } else {
      phaseBeforeLiveDetail = null;
    }

    const u = match.userPlayer || { num: 10, name: "主角", pts: 0, oreb: 0, dreb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, plusMinus: 0, secPlayed: 0, stamina: 100 };
    const qLbl = match.quarter <= 4 ? `Q${match.quarter}` : `OT${match.quarter - 4}`;
    document.getElementById("ldsSub").textContent = `${qLbl} · ${match.homeName} ${match.homeScore} - ${match.awayScore} ${match.awayName}`;
    document.getElementById("ldsPlayerName").innerHTML = `${playerNameLinkHtml(u.name, match.homeName, `#${u.num} ${u.name}`)} <span class="tag gold">${u.onFloor ? "場上作戰" : "場下休息"}</span>`;

    const fgPct = u.fga ? `${Math.round((u.fgm / u.fga) * 100)}%` : "—";
    const tpPct = u.tpa ? `${Math.round((u.tpm / u.tpa) * 100)}%` : "—";
    document.getElementById("ldsStatGrid").innerHTML = `
      <div class="live-stat-box"><div class="lbl">得分 PTS</div><div class="val">${u.pts}</div></div>
      <div class="live-stat-box"><div class="lbl">籃板 REB</div><div class="val">${(u.oreb || 0) + (u.dreb || 0)}</div></div>
      <div class="live-stat-box"><div class="lbl">助攻 AST</div><div class="val">${u.ast}</div></div>
      <div class="live-stat-box"><div class="lbl">抄截 / 封阻</div><div class="val">${u.stl} / ${u.blk}</div></div>
      <div class="live-stat-box"><div class="lbl">投籃 FG</div><div class="val" style="font-size:15px;">${u.fgm}/${u.fga} (${fgPct})</div></div>
      <div class="live-stat-box"><div class="lbl">三分 3PT</div><div class="val" style="font-size:15px;">${u.tpm}/${u.tpa} (${tpPct})</div></div>
      <div class="live-stat-box"><div class="lbl">失誤 / 犯規</div><div class="val">${u.tov} / ${u.pf}</div></div>
      <div class="live-stat-box"><div class="lbl">正負值 +/-</div><div class="val">${u.plusMinus > 0 ? "+" + u.plusMinus : u.plusMinus}</div></div>
      <div class="live-stat-box"><div class="lbl">體力剩餘</div><div class="val">${Math.round(u.stamina || 0)}%</div></div>
    `;

    const focusBox = document.getElementById("ldsFocusBox");
    const f = match._legendsCupMode ? null : getActiveCoachFocus();
    if (focusBox) {
      if (f) {
        const opt = COACH_FOCUS_OPTIONS.find(x => x.id === f.id);
        const season = getSeason();
        const goal = opt ? opt.buildGoal((season && season.rotationKey) || "ROOKIE") : null;
        const met = goal ? goal.check(u) : false;
        const prog = goal ? goal.progressText(u) : "";
        focusBox.style.display = "block";
        focusBox.innerHTML = `
          <div style="font-weight:900; font-size:12px; color:${f.defied ? "#C81E1E" : "#111"};">
            ${f.icon} 本場專注：${f.title} ${f.defied ? `<span class="tag loss">⚠️ 違背教練指示</span>` : `<span class="tag win">🎯 執行教練指令</span>`}
          </div>
          <div style="font-size:12px; margin-top:4px; font-weight:800; color:${met ? "#15803D" : "var(--ink-soft)"};">
            進度：${prog}（目標：${f.label}）${met ? " ✅ 已達標！" : ""}
          </div>`;
      } else {
        focusBox.style.display = "none";
      }
    }

    const fullBtn = document.getElementById("btnLiveOpenFullBox");
    if (fullBtn) {
      fullBtn.style.display = "inline-flex";
      fullBtn.textContent = match._legendsCupMode ? "📋 查看雙方完整 Box Score" : "📋 查看雙方 12 人完整 Box Score";
    }
    // Top-right circular X (#btnCloseLiveDetailStats) keeps fixed "✕" glyph
    modal.classList.remove("hidden");
  }

  function sanitizeResumePhase(candidatePhase) {
    const match = getMatch();
    if (!match) return "PLAYING";
    let next = candidatePhase || "PLAYING";
    if (next === "PAUSED_MENU" || next === "IDLE" || next === "ENDED") next = "PLAYING";
    if (next === "BULLET" && !match.activeScenario) next = "PLAYING";
    if (next === "QTE" && !match.qte) next = "PLAYING";
    if (next === "CUTIN" && !match.activeCutIn) next = "PLAYING";
    if (next === "RESULT_SPLASH" && !match.resultSplash) next = "PLAYING";
    if (typeof setDockMode === "function") {
      if (next === "BULLET") setDockMode("BULLET");
      else if (next === "QTE") setDockMode("QTE");
      else setDockMode("NONE");
    }
    return next;
  }

  function closeLiveDetailStats() {
    const match = getMatch();
    const modal = document.getElementById("liveDetailStatsModal");
    if (modal) modal.classList.add("hidden");
    const bsModal = document.getElementById("boxScoreModal");
    const bsStillOpen = bsModal && !bsModal.classList.contains("hidden");
    if (match && !bsStillOpen && match.phase === "PAUSED_MENU") {
      match.phase = sanitizeResumePhase(phaseBeforeLiveDetail);
      if (typeof window._btSyncLastMs === "function") window._btSyncLastMs();
    }
    phaseBeforeLiveDetail = null;
  }

  /* -------------------- LEAGUE BENCHMARK COMPUTATION -------------------- */
  function computeLeagueBenchmarks() {
    const match = getMatch();
    const season = getSeason();
    const db = getDB();
    if (match && match._legendsCupMode && Array.isArray(match.homeTeam) && match.homeTeam.length) {
      const allPlayers = [...match.homeTeam, ...(match.awayTeam || [])].map(pl => ({
        name: pl.name,
        ovr: pl.ovr || 85,
        pos: pl.pos || "SG",
        heightCm: pl.heightCm || 195,
        isUser: Boolean(pl.isUser),
        stats: pl.stats || null
      }));
      const totalPlayers = Math.max(1, allPlayers.length);
      const playerAvgOvr = Math.round(allPlayers.reduce((s, x) => s + x.ovr, 0) / totalPlayers);
      const sortedAll = [...allPlayers].sort((a, b) => b.ovr - a.ovr);
      const getOverallRank = (val) => 1 + sortedAll.filter(x => x.ovr > val).length;
      const getPosRank = (val, posCode) => {
        const pool = allPlayers.filter(x => x.pos === posCode);
        return { rank: 1 + pool.filter(x => x.ovr > val).length, total: Math.max(1, pool.length) };
      };
      const uObj = match.userPlayer || allPlayers[0];
      const userOvr = (uObj && uObj.ovr) || 85;
      const userPos = (uObj && uObj.pos) || "SG";
      const upr = getPosRank(userOvr, userPos);
      return {
        leagueName: "經典傳奇盃",
        userOvr, playerAvgOvr, playerOvrDiff: userOvr - playerAvgOvr,
        playerOvrRank: getOverallRank(userOvr), totalPlayers,
        allPlayersSorted: sortedAll, getOverallRank, getPosRank,
        userPos, posRank: upr.rank, posTotal: upr.total, posAvgHeight: 196,
        userTeamOvr: playerAvgOvr, teamAvgOvr: playerAvgOvr, teamOvrDiff: 0,
        teamOvrRank: 1, teamCount: 8, standingRank: 1,
        statAvgs: {}, avgBase: { ppg: 18.0, rpg: 6.5, apg: 4.5, spg: 1.4, bpg: 1.0 }
      };
    }
    if (!season || !db || !db.leagues) return null;
    const league = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const pObj = season.player;
    const userOvr = pObj ? calcOVR(pObj.stats, pObj.pos, season.equippedTraits) : 72;
    const userTeamOvr = calcTeamStrength(season.userRoster || []);

    const teamOvrs = (season.standings || []).map(t => ({
      id: t.id, name: t.name, isUserTeam: Boolean(t.isUserTeam),
      ovr: t.isUserTeam ? userTeamOvr : (t.ovr || 78)
    })).sort((a, b) => b.ovr - a.ovr);
    const teamCount = Math.max(1, teamOvrs.length);
    const teamAvgOvr = Math.round(teamOvrs.reduce((s, t) => s + t.ovr, 0) / teamCount);
    const teamOvrRank = Math.max(1, teamOvrs.findIndex(t => t.isUserTeam) + 1);

    const sortedSt = [...(season.standings || [])].sort((a, b) => (b.w - a.w) || ((b.pf - b.pa) - (a.pf - a.pa)));
    const standingRank = Math.max(1, sortedSt.findIndex(t => t.isUserTeam) + 1);

    const allPlayers = [];
    for (const pl of (season.userRoster || [])) {
      const prof = (!pl.isUser && (!pl.stats || !pl.heightCm) && typeof generateNpcProfile === "function")
        ? generateNpcProfile({ ...pl }) : pl;
      allPlayers.push({
        name: prof.name,
        ovr: pl.isUser ? userOvr : (prof.ovr || 72),
        pos: prof.pos || "SG",
        heightCm: pl.isUser && pObj ? (pObj.heightCm || 185) : (prof.heightCm || 185),
        isUser: Boolean(pl.isUser),
        stats: pl.isUser && pObj ? pObj.stats : (prof.stats || null)
      });
    }
    for (const tm of (league.teams || [])) {
      const isUT = season.standings && season.standings.some(s => s.isUserTeam && s.id === tm.id);
      if (isUT) continue;
      const r = (typeof window.getLiveTeamRoster === "function")
        ? window.getLiveTeamRoster(tm.id, season.leagueId)
        : (Array.isArray(tm.roster) && tm.roster.length ? tm.roster : (typeof buildOpponentRoster === "function" ? buildOpponentRoster(tm) : []));
      for (const pl of r) {
        const prof = (!pl.stats || !pl.heightCm) && typeof generateNpcProfile === "function"
          ? generateNpcProfile({ ...pl }) : pl;
        allPlayers.push({
          name: prof.name,
          ovr: prof.ovr || tm.ovr || 74,
          pos: prof.pos || "SG",
          heightCm: prof.heightCm || 185,
          isUser: false,
          stats: prof.stats || null
        });
      }
    }

    const totalPlayers = Math.max(1, allPlayers.length);
    const playerAvgOvr = Math.round(allPlayers.reduce((s, x) => s + x.ovr, 0) / totalPlayers);
    const sortedAll = [...allPlayers].sort((a, b) => b.ovr - a.ovr);
    const getOverallRank = (val) => 1 + sortedAll.filter(x => x.ovr > val).length;
    const getPosRank = (val, posCode) => {
      const pool = allPlayers.filter(x => x.pos === posCode);
      return { rank: 1 + pool.filter(x => x.ovr > val).length, total: Math.max(1, pool.length) };
    };
    const playerOvrRank = getOverallRank(userOvr);

    const userPos = (pObj && pObj.pos) || "SG";
    const samePos = allPlayers.filter(x => x.pos === userPos).sort((a, b) => b.ovr - a.ovr);
    const userPosRankObj = getPosRank(userOvr, userPos);
    const posRank = userPosRankObj.rank;
    const posTotal = userPosRankObj.total;
    const posHeights = samePos.map(x => x.heightCm).filter(h => typeof h === "number" && h > 140);
    const posAvgHeight = posHeights.length
      ? Math.round(posHeights.reduce((a, b) => a + b, 0) / posHeights.length)
      : (getPosHeightBase()[userPos] || 186);

    const statAvgs = {};
    const posTpl = (db.origins && db.origins.posTemplates && db.origins.posTemplates[userPos]) || {};
    const leagueShift = Math.round((playerAvgOvr - 72) * 0.72);
    for (const d of (db.origins ? db.origins.statDefs : [])) {
      const k = d.k;
      const samples = samePos.filter(x => x.stats && typeof x.stats[k] === "number").map(x => x.stats[k]);
      statAvgs[k] = samples.length >= 4
        ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length)
        : Math.max(50, Math.min(92, (posTpl[k] || 66) + leagueShift));
    }

    const qScale = (league.quarterMinutes || 8) / 8;
    const avgBase = {
      ppg: Number((12.5 * qScale).toFixed(1)),
      rpg: Number((4.8 * qScale).toFixed(1)),
      apg: Number((3.2 * qScale).toFixed(1)),
      spg: Number((1.1 * qScale).toFixed(1)),
      bpg: Number((0.7 * qScale).toFixed(1))
    };

    return {
      leagueName: league.name,
      userOvr, playerAvgOvr, playerOvrDiff: userOvr - playerAvgOvr, playerOvrRank, totalPlayers,
      allPlayersSorted: sortedAll, getOverallRank, getPosRank, userPos, posRank, posTotal, posAvgHeight,
      userTeamOvr, teamAvgOvr, teamOvrDiff: userTeamOvr - teamAvgOvr, teamOvrRank, teamCount, standingRank,
      statAvgs, avgBase
    };
  }

  /* -------------------- CLICKABLE PLAYER DETAIL CARD MODAL -------------------- */
  function findPlayerRecord(name, teamHint = "") {
    const season = getSeason();
    const db = getDB();
    const match = getMatch();
    if (!name) return null;
    const rawTarget = String(name).trim();
    const cleanTarget = rawTarget.replace(/^#\d+\s*/, "").replace(/\s*\((?:PG|SG|SF|PF|C)\)\s*$/i, "").trim();
    const isMatchName = (plName) => {
      if (!plName) return false;
      const s = String(plName).trim();
      return s === rawTarget || s === cleanTarget;
    };
    const ensureProfiled = (pl, overrideName) => {
      if (!pl) return null;
      const base = overrideName ? { ...pl, name: overrideName } : pl;
      return (base.stats && base.heightCm) ? base : (typeof generateNpcProfile === "function" ? generateNpcProfile({ ...base }) : base);
    };
    const resolveTeamName = (tid, lid) => {
      if (season && Array.isArray(season.standings)) {
        const st = season.standings.find(t => t && t.id === tid);
        if (st && st.name) return st.name;
      }
      if (db && db.leagues && Array.isArray(db.leagues.leagues)) {
        const lg = lid ? db.leagues.leagues.find(l => l.id === lid) : null;
        const pool = lg ? [lg, ...db.leagues.leagues] : db.leagues.leagues;
        for (const l of pool) {
          const tm = (l.teams || []).find(t => t && t.id === tid);
          if (tm && tm.name) return tm.name;
        }
      }
      return teamHint || "球隊";
    };

    // 1. Active match rosters first
    if (match && match.phase !== "IDLE") {
      for (const pl of [...(match.homeTeam || []), ...(match.awayTeam || [])]) {
        if (pl && isMatchName(pl.name)) return { player: ensureProfiled(pl), teamName: pl.team === "HOME" ? match.homeName : match.awayName };
      }
    }
    // 2. User roster
    if (season && Array.isArray(season.userRoster)) {
      const ut = (season.standings || []).find(t => t.isUserTeam);
      for (const pl of season.userRoster) {
        if (pl && isMatchName(pl.name)) {
          const merged = pl.isUser && season.player
            ? { ...pl, stats: season.player.stats, heightCm: season.player.heightCm, skills: season.equippedTraits, ovr: calcOVR(season.player.stats, season.player.pos, season.equippedTraits), age: season.player.age }
            : ensureProfiled(pl);
          return { player: merged, teamName: ut ? ut.name : "本隊" };
        }
      }
    }
    // 3. Direct search across ALL live season.leagueRosters (works even when MOD changed team IDs or viewing other leagues)
    if (season && season.leagueRosters && typeof season.leagueRosters === "object") {
      const leagueIds = Object.keys(season.leagueRosters).sort((a, b) => (a === season.leagueId ? -1 : (b === season.leagueId ? 1 : 0)));
      for (const lid of leagueIds) {
        const lr = season.leagueRosters[lid];
        if (!lr || typeof lr !== "object") continue;
        for (const [tid, list] of Object.entries(lr)) {
          if (!Array.isArray(list)) continue;
          const found = list.find(pl => pl && isMatchName(pl.name));
          if (found) return { player: ensureProfiled(found), teamName: resolveTeamName(tid, lid) };
        }
      }
    }
    // 4. Search ALL leagues & teams in active DB.leagues (current league first, then World Leagues / overseas)
    if (db && db.leagues && Array.isArray(db.leagues.leagues)) {
      const curLgId = season ? season.leagueId : null;
      const orderedLeagues = [...db.leagues.leagues].sort((a, b) => (a.id === curLgId ? -1 : (b.id === curLgId ? 1 : 0)));
      for (const league of orderedLeagues) {
        const orderedTeams = [...(league.teams || [])].sort((a, b) => (a.name === teamHint ? -1 : (b.name === teamHint ? 1 : 0)));
        for (const tm of orderedTeams) {
          const liveList = (season && typeof window.getLiveTeamRoster === "function")
            ? window.getLiveTeamRoster(tm.id, league.id)
            : null;
          const rawList = (Array.isArray(tm.roster) && tm.roster.length)
            ? tm.roster
            : (typeof buildOpponentRoster === "function" ? buildOpponentRoster(tm) : []);
          for (const list of [liveList, rawList]) {
            if (!Array.isArray(list) || !list.length) continue;
            const found = list.find(pl => pl && isMatchName(pl.name));
            if (found) return { player: ensureProfiled(found), teamName: tm.name };
          }
          if (isMatchName(tm.ace)) {
            const srcList = (Array.isArray(liveList) && liveList.length) ? liveList : rawList;
            const aceObj = srcList.find(pl => pl && pl.isRival) || srcList[0];
            if (aceObj) return { player: ensureProfiled(aceObj, tm.ace), teamName: tm.name };
          }
        }
      }
    }
    // 5. Free agent pools (current teamOps + all league FA pools)
    if (season) {
      const faLists = [];
      if (season.teamOps && Array.isArray(season.teamOps.freeAgents)) faLists.push(season.teamOps.freeAgents);
      if (season.freeAgentPools && typeof season.freeAgentPools === "object") {
        for (const pool of Object.values(season.freeAgentPools)) {
          if (Array.isArray(pool)) faLists.push(pool);
        }
      }
      for (const pool of faLists) {
        const found = pool.find(pl => pl && isMatchName(pl.name));
        if (found) return { player: ensureProfiled(found), teamName: teamHint || "自由球員" };
      }
    }
    // 6. Idle / post-match team fallback
    if (match) {
      for (const pl of [...(match.homeTeam || []), ...(match.awayTeam || [])]) {
        if (pl && isMatchName(pl.name)) return { player: ensureProfiled(pl), teamName: pl.team === "HOME" ? match.homeName : match.awayName };
      }
    }
    // 7. Fallback to original default leagues (e.g. clicking a pre-MOD historical name on an older save)
    if (db && db._defaultLeagues && Array.isArray(db._defaultLeagues.leagues)) {
      for (const league of db._defaultLeagues.leagues) {
        for (const tm of (league.teams || [])) {
          const rawList = Array.isArray(tm.roster) ? tm.roster : [];
          const found = rawList.find(pl => pl && isMatchName(pl.name));
          if (found) return { player: ensureProfiled(found), teamName: tm.name };
        }
      }
    }
    return null;
  }

  function openPlayerCardByName(name, teamHint = "") {
    const rec = findPlayerRecord(name, teamHint);
    if (!rec) {
      if (typeof showToast === "function") showToast(`暫無 ${name} 的詳細球探檔案`);
      return;
    }
    openPlayerCard(rec.player, rec.teamName);
  }

  function renderGroupedSkillsHtml(skillIds, opts = {}) {
    const db = getDB();
    const allSkills = (db && db.skills && Array.isArray(db.skills.skills)) ? db.skills.skills : [];
    const skMap = Object.fromEntries(allSkills.map(s => [s.id, s]));
    const uniqIds = Array.from(new Set(Array.isArray(skillIds) ? skillIds : []));
    const resolved = uniqIds.map(id => skMap[id]).filter(s => s && s.category !== "SYSTEM");

    const badges = resolved.filter(s => s.category === "BADGE");
    const blues  = resolved.filter(s => s.category === "BLUE_TRAIT" || s.category === "PHYSICAL");
    const reds   = resolved.filter(s => s.category === "RED_TRAIT");
    const hTag   = opts.heightTag || null;
    const totalCount = badges.length + blues.length + reds.length + (hTag ? 1 : 0);

    if (totalCount === 0) {
      return `<div class="pd-sk-empty">
        <span class="pd-sk-empty-ico">🏀</span>
        <div class="pd-sk-empty-txt">${opts.isUser ? "尚無特殊徽章或特質，可透過【極限特訓】或實戰里程碑解鎖！" : "基礎均衡球風，暫無特殊徽章與特質。"}</div>
      </div>`;
    }

    const renderGroup = (title, cls, items, extraTag = null, hint = "") => {
      const count = items.length + (extraTag ? 1 : 0);
      if (!count) return "";
      const extraHtml = extraTag ? `<span class="pd-sk-chip is-phys">${_esc(extraTag.label)}</span>` : "";
      const pillsHtml = items.map(s =>
        `<button type="button" class="pd-sk-chip ${cls}" data-skill-id="${escAttr(s.id)}">${_esc(s.name)}</button>`
      ).join("");
      return `
        <div class="pd-sk-group">
          <div class="pd-sk-ghead"><span class="pd-sk-gtitle ${cls}">${title} (${count})</span>${hint ? `<span class="pd-sk-ghint">${hint}</span>` : ""}</div>
          <div class="pd-sk-pill-grid">${extraHtml}${pillsHtml}</div>
        </div>`;
    };

    return [
      renderGroup("🥇 徽章絕技", "is-badge", badges, null, "點擊查看詳情"),
      renderGroup("💠 天賦與特質", "is-blue", blues, hTag, badges.length ? "" : "點擊查看詳情"),
      renderGroup("⚠️ 負面紅特", "is-red", reds, null, opts.isUser ? "極限特訓可洗走" : "")
    ].filter(Boolean).join("");
  }

  function switchPlayerDetailTab(tab) {
    const bar = document.getElementById("pdTabBar");
    const pStats = document.getElementById("pdPanelStats");
    const pSkills = document.getElementById("pdPanelSkills");
    if (!bar || !pStats || !pSkills) return;
    const isSkills = tab === "skills";
    bar.querySelectorAll("[data-pd-tab]").forEach(b => {
      const act = b.dataset.pdTab === (isSkills ? "skills" : "stats");
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    pStats.classList.toggle("active", !isSkills);
    pSkills.classList.toggle("active", isSkills);
  }

  function switchMeStatsTab(tab) {
    const bar = document.getElementById("meStatsTabBar");
    const pStats = document.getElementById("meStatsPanelStats");
    const pSkills = document.getElementById("meStatsPanelSkills");
    if (!bar || !pStats || !pSkills) return;
    const isSkills = tab === "skills";
    bar.querySelectorAll("[data-mestats-tab]").forEach(b => {
      const act = b.dataset.mestatsTab === (isSkills ? "skills" : "stats");
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    pStats.classList.toggle("active", !isSkills);
    pSkills.classList.toggle("active", isSkills);
  }

  function openPlayerCard(pl, teamName = "") {
    const modal = document.getElementById("playerDetailModal");
    const db = getDB();
    if (!modal || !pl || !db) return;
    if (document.body && modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
    modal.style.setProperty("z-index", "9900", "important");

    const bm = computeLeagueBenchmarks();
    const ovr = pl.ovr || 74;
    const avgOvr = bm ? bm.playerAvgOvr : 74;
    const diff = ovr - avgOvr;
    let rankStr = "";
    if (bm && typeof bm.getOverallRank === "function") {
      const rAll = bm.getOverallRank(ovr);
      const rPos = bm.getPosRank(ovr, pl.pos || "SG");
      rankStr = `聯盟 #${rAll}/${bm.totalPlayers} · ${pl.pos || "SG"} #${rPos.rank}/${rPos.total}`;
    }

    const roleTxt = pl.isUser ? "★ 主角球員" : (pl.role === "STARTER" ? "先發主力" : "替補輪換");
    const gtMap = { EARLY: "早熟型", NORMAL: "標準型", LATE: "晚熟型" };
    const potStr = (!pl.isUser && pl.potential) ? ` · 潛力${"★".repeat(pl.potential)}` : "";
    const gtStr = (!pl.isUser && pl.growthType) ? `(${gtMap[pl.growthType] || "標準型"})` : "";
    const sDelta = (!pl.isUser && typeof pl.seasonOvrStart === "number") ? (ovr - pl.seasonOvrStart) : 0;
    const sDeltaStr = sDelta > 0 ? ` · 本季▲+${sDelta}` : (sDelta < 0 ? ` · 本季▼${sDelta}` : "");
    const nameEl = document.getElementById("pdHeroName");
    if (nameEl) {
      const _resolvedNum = (typeof pl.num === "number") ? pl.num : ((typeof pl.jerseyNum === "number") ? pl.jerseyNum : ((pl.isUser && getSeason() && Array.isArray(getSeason().userRoster)) ? ((getSeason().userRoster.find(x => x && x.isUser) || {}).num) : undefined)); const numStr = (_resolvedNum !== undefined && _resolvedNum !== null) ? `#${_resolvedNum}` : "#--";
      const rawName = String(pl.name || "球員");
      const nameLen = Array.from(rawName).length;
      nameEl.classList.toggle("is-long-name", nameLen >= 7 && nameLen <= 9);
      nameEl.classList.toggle("is-xlong-name", nameLen >= 10);
      nameEl.innerHTML = `<span class="pd-num-badge">${_esc(numStr)}</span><span class="pd-name-text"></span>`;
      const txtSpan = nameEl.querySelector(".pd-name-text");
      if (txtSpan) txtSpan.textContent = rawName;
    }
    const displayAge = (pl.isUser && getSeason() && getSeason().player) ? getSeason().player.age : pl.age;
    const metaChips = [
      teamName || "所屬球隊",
      `${pl.pos || "SG"} · ${roleTxt}`,
      `${pl.heightCm || 185}cm${displayAge ? ` / ${displayAge}歲` : ""}`
    ];
    if (pl.isUser && getSeason() && getSeason().player) {
      const _up = getSeason().player;
      const _ilv = typeof window.getInjuryLevel === "function" ? window.getInjuryLevel(_up) : (_up.injured ? 1 : 0);
      if (_ilv >= 3) metaChips.push("🏥 嚴重拉傷・強制休戰");
      else if (_ilv === 2) metaChips.push("🚑 中度扭傷");
      else if (_ilv === 1) metaChips.push("🩹 輕微拉傷");
    }
    if (!pl.isUser && pl.potential) metaChips.push(`潛力${"★".repeat(pl.potential)}${gtStr}`);
    if (sDelta > 0) metaChips.push(`本季▲+${sDelta}`);
    else if (sDelta < 0) metaChips.push(`本季▼${sDelta}`);
    if (rankStr) metaChips.push(rankStr);
    const subEl = document.getElementById("pdHeroSub");
    if (subEl) {
      subEl.innerHTML = metaChips.map(t => `<span class="pd-meta-chip">${_esc(t)}</span>`).join("");
    }
    document.getElementById("pdOvrVal").textContent = ovr;
    document.getElementById("pdOvrCmp").textContent = `均${avgOvr} (${diff >= 0 ? "+" : ""}${diff})`;

    const stats = pl.stats || {};
    const statDefs = (db.origins && db.origins.statDefs) || [];
    const defMap = Object.fromEntries(statDefs.map(d => [d.k, d.l]));

    // v19.6: Position-specific manga hero banner illustration
    const heroEl = modal.querySelector(".pdetail-hero");
    if (heroEl) {
      const rawPos = String(pl.pos || "SG").toLowerCase();
      const posKey = ["pg", "sg", "sf", "pf", "c"].includes(rawPos) ? rawPos : "sg";
      heroEl.dataset.pos = posKey;
      heroEl.style.setProperty("--pd-pos-bg", `url("assets/images/pos_bg_${posKey}.webp?v=20261205v20")`);
    }

    const offKeys = ["threePt", "midRange", "inside", "playmaking"];
    const defKeys = ["perimDef", "intDef", "rebound"];
    const phyKeys = ["speed", "vertical", "strength", "iq", "grit"];
    const avgOf = (keys) => Math.round(keys.reduce((a, k) => a + (stats[k] || 70), 0) / keys.length);
    const offAvg = avgOf(offKeys), defAvg = avgOf(defKeys), phyAvg = avgOf(phyKeys);

    // Interleaved 2-column order grouped cleanly by category with matching color coding:
    // Left column: 4 Offense (crimson) + 2 Defense (cobalt)
    // Right column: 1 Defense (cobalt) + 5 Physical/Mental (emerald)
    const ordered12 = [
      { k: "threePt",    cat: "off" }, { k: "rebound",  cat: "def" },
      { k: "midRange",   cat: "off" }, { k: "speed",    cat: "phy" },
      { k: "inside",     cat: "off" }, { k: "vertical", cat: "phy" },
      { k: "playmaking", cat: "off" }, { k: "strength", cat: "phy" },
      { k: "perimDef",   cat: "def" }, { k: "iq",       cat: "phy" },
      { k: "intDef",     cat: "def" }, { k: "grit",     cat: "phy" }
    ];
    const gradeOf = (v) => v >= 90 ? { g: "S", cls: "tier-s" } : (v >= 80 ? { g: "A", cls: "tier-a" } : (v >= 70 ? { g: "B", cls: "tier-b" } : (v >= 60 ? { g: "C", cls: "tier-c" } : (v >= 50 ? { g: "D", cls: "tier-d" } : { g: "E", cls: "tier-e" }))));

    document.getElementById("pdStatsGrid").innerHTML = `
      <div class="pd-v195-summary">
        <span class="pd-cat-pill cat-off"><i class="pd-cat-dot"></i>進攻 <strong>${offAvg}</strong></span>
        <span class="pd-cat-pill cat-def"><i class="pd-cat-dot"></i>防守 <strong>${defAvg}</strong></span>
        <span class="pd-cat-pill cat-phy"><i class="pd-cat-dot"></i>體能心智 <strong>${phyAvg}</strong></span>
        <span style="margin-left:auto; font-size:10px; font-weight:800; color:var(--ink-soft);">± 本季累積</span>
      </div>
      <div class="pd-v195-grid2">
        ${ordered12.map(item => {
          const v = Math.round(stats[item.k] || 70);
          const pct = Math.max(8, Math.min(100, v));
          const gr = gradeOf(v);
          const seasonObj = getSeason();
          const ldMap = (pl.isUser && seasonObj && seasonObj.player && seasonObj.player.lastDelta) ? seasonObj.player.lastDelta : (pl.lastDelta || null);
          const startMap = (pl.isUser && seasonObj && seasonObj.player && seasonObj.player.seasonStatsStart) ? seasonObj.player.seasonStatsStart : (pl.seasonStatsStart || null);
          // v20.3: Always display cumulative seasonal delta (current - seasonStatsStart), resetting cleanly each new season
          let delta = 0;
          if (startMap && typeof startMap[item.k] === "number") {
            delta = Math.round(v - startMap[item.k]);
          } else if (ldMap && typeof ldMap[item.k] === "number" && ldMap[item.k] !== 0) {
            delta = Math.round(ldMap[item.k]);
          }
          const deltaHtml = delta > 0
            ? `<span class="pd-delta-up">+${delta}</span>`
            : (delta < 0 ? `<span class="pd-delta-dn">${delta}</span>` : "");
          const basePct = delta > 0 ? Math.max(4, pct - Math.min(pct - 4, delta * 2.5)) : pct;
          const gainPct = delta > 0 ? Math.max(0, pct - basePct) : 0;
          return `
            <div class="pd-v195-cell cat-${item.cat}">
              <div class="pd-v195-top">
                <span class="pd-v195-lbl">${defMap[item.k] || item.k}</span>
                <span class="pd-v195-right">${deltaHtml}<span class="stat-grade-pill ${gr.cls}">${gr.g}</span><strong>${v}</strong></span>
              </div>
              <div class="pd-v195-track">
                <div class="pd-v195-fill cat-${item.cat}" style="width:${basePct}%;"></div>${gainPct > 0 ? `<div class="pd-v195-delta-seg" style="width:${gainPct}%;"></div>` : ""}
              </div>
            </div>`;
        }).join("")}
      </div>`;

    const rawSkills = pl.isUser && getSeason() && Array.isArray(getSeason().equippedTraits)
      ? getSeason().equippedTraits
      : (Array.isArray(pl.skills) ? pl.skills : []);
    const allSk = (db && db.skills && Array.isArray(db.skills.skills)) ? db.skills.skills : [];
    const skMap = Object.fromEntries(allSk.map(s => [s.id, s]));
    const validSkills = Array.from(new Set(rawSkills)).filter(id => skMap[id] && skMap[id].category !== "SYSTEM");
    const hasRed = validSkills.some(id => skMap[id] && skMap[id].category === "RED_TRAIT");
    const cntEl = document.getElementById("pdSkillCount");
    if (cntEl) {
      cntEl.textContent = String(validSkills.length);
      cntEl.classList.toggle("has-red", hasRed);
    }
    const skBox = document.getElementById("pdSkillsBox");
    if (skBox) {
      skBox.innerHTML = renderGroupedSkillsHtml(validSkills, { isUser: Boolean(pl.isUser) });
    }
    switchPlayerDetailTab("stats");
    modal.classList.remove("hidden");
  }

  /* -------------------- 1. TOP STICKY CTA & 3-TAB CONTROLLER -------------------- */
  function switchHubTab(tabId) {
    const valid = ["htab-match", "htab-me", "htab-team"];
    const target = valid.includes(tabId) ? tabId : "htab-match";
    document.querySelectorAll("#hubNavTabs .nav-tab").forEach(b => {
      b.classList.toggle("active", b.dataset.htab === target);
    });
    document.querySelectorAll(".hub-panel").forEach(p => {
      p.style.display = (p.id === target) ? "block" : "none";
    });
  }

  function updateTopStickyCTA() {
    const season = getSeason();
    const db = getDB();
    const btn = document.getElementById("btnTopBigCta");
    const titleEl = document.getElementById("topCtaTitle");
    const subEl = document.getElementById("topCtaSub");
    if (!btn || !titleEl || !subEl || !season || !db) return;

    const league = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const userTeam = season.standings.find(t => t.isUserTeam) || { name: "我方", w: 0, l: 0 };
    const seasonDone = season.currentRoundIdx >= season.schedule.length;
    const apLeft = (season.player && typeof season.player.ap === "number") ? season.player.ap : 0;

    btn.classList.remove("gold-mode");
    if (season.retired) {
      btn.classList.add("gold-mode");
      titleEl.textContent = "✨ 開啟全新球員生涯";
      subEl.textContent = `傳奇已謝幕（共 ${season.careerYear} 季）· 點擊重新創角`;
      btn.dataset.ctaMode = "NEW_CAREER";
    } else if (seasonDone) {
      btn.classList.add("gold-mode");
      titleEl.textContent = "🏆 壓縮賽季進入下一年";
      subEl.textContent = `${league.name} 戰績 ${userTeam.w}勝${userTeam.l}負 · 進入休賽季抉擇`;
      btn.dataset.ctaMode = "NEXT_SEASON";
    } else {
      const nextG = season.schedule[season.currentRoundIdx];
      const stageTxt = nextG.stageLabel || `第 ${nextG.round} 輪`;
      titleEl.textContent = "🏀 開始下一場比賽";
      subEl.textContent = `${stageTxt} · ${userTeam.name} VS ${nextG.oppName}${apLeft > 0 ? `（尚餘 ${apLeft} 行動力可訓練）` : ""}`;
      btn.dataset.ctaMode = "PLAY_NEXT";
    }

    const meApBadge = document.getElementById("navMeApBadge");
    if (meApBadge) {
      meApBadge.textContent = `${apLeft} 行動`;
      meApBadge.style.display = apLeft > 0 ? "inline-flex" : "none";
    }
  }

  /* -------------------- 4. COMPACT 12-MAN ROSTER CARDS (DEFAULT 5 STARTERS) -------------------- */
  function renderRosterCards(bm) {
    const season = getSeason();
    const wrap = document.getElementById("hubTeamRosterCards");
    const toggleBtn = document.getElementById("btnToggleBenchRoster");
    if (!wrap || !season) return;

    const rotWin = getEffectiveRotationWindow();
    const ut = (season.standings || []).find(t => t.isUserTeam);
    const teamName = ut ? ut.name : "本隊";
    const rosterSorted = [...(season.userRoster || [])].sort((a, b) =>
      (a.role === "STARTER" ? 0 : 1) - (b.role === "STARTER" ? 0 : 1) || b.ovr - a.ovr
    );

    const starters = rosterSorted.slice(0, 5);
    const bench = rosterSorted.slice(5);
    const listToShow = rosterExpanded ? rosterSorted : starters;
    const avgOvr = bm ? bm.playerAvgOvr : 74;

    wrap.innerHTML = listToShow.map((pl, idx) => {
      const isStarter = idx < 5;
      const roleTxt = pl.isUser ? `${rotWin.label}` : (isStarter ? "先發" : "替補");
      const diff = (pl.ovr || 72) - avgOvr;
      const diffStr = diff > 0 ? `均+${diff}` : (diff < 0 ? `均${diff}` : "持平");
      const sDelta = (!pl.isUser && typeof pl.seasonOvrStart === "number") ? ((pl.ovr || 72) - pl.seasonOvrStart) : 0;
      const growthTag = sDelta > 0
        ? `<span class="tag win" style="font-size:10px; padding:1px 5px;">▲+${sDelta}</span>`
        : (sDelta < 0 ? `<span class="tag loss" style="font-size:10px; padding:1px 5px;">▼${sDelta}</span>` : "");
      const potBadge = (!pl.isUser && pl.potential) ? `<span style="font-size:10px; color:#92400E; font-weight:800;">潛${"★".repeat(pl.potential)}</span>` : "";

      return `
        <article class="roster-player-card ${pl.isUser ? "is-user" : (!isStarter ? "is-bench" : "")}" data-player-card-name="${escAttr(pl.name)}" data-player-card-team="${escAttr(teamName)}">
          <div class="rpc-left">
            <div class="rpc-name">${playerNameLinkHtml(pl.name, teamName, `#${pl.num} ${pl.name}${pl.isUser ? " ★" : ""}`)} ${growthTag}</div>
            <div class="rpc-meta">
              <span class="tag">${pl.pos}</span>
              <span class="tag ${isStarter ? "gold" : ""}">${roleTxt}</span>
              <span>${pl.heightCm || 185}cm${(pl.isUser && season.player ? season.player.age : pl.age) ? ` · ${pl.isUser && season.player ? season.player.age : pl.age}歲` : ""}</span>
              ${potBadge}
            </div>
          </div>
          <div class="rpc-right">
            <div class="rpc-ovr-box">
              <div class="rpc-ovr-num">${pl.ovr}</div>
              <div class="rpc-ovr-cmp">${diffStr}</div>
            </div>
            <span class="rpc-chev">›</span>
          </div>
        </article>`;
    }).join("");

    if (toggleBtn) {
      if (bench.length > 0) {
        toggleBtn.style.display = "inline-flex";
        toggleBtn.textContent = rosterExpanded
          ? `▲ 收合替補陣容（只顯示先發 5 人）`
          : `👥 展開替補陣容（+${bench.length} 人 · 共 ${rosterSorted.length} 人）▼`;
      } else {
        toggleBtn.style.display = "none";
      }
    }
  }

  /* -------------------- 5. ONE-PAGE HUB DISPLAYS & BENCHMARKS -------------------- */
  function enhanceHubDisplays() {
    const season = getSeason();
    const db = getDB();
    if (!season || !season.player || !db) return;
    const bm = computeLeagueBenchmarks();
    if (!bm) return;
    const p = season.player;
    const rotWin = getEffectiveRotationWindow();
    const st = season.seasonTotals || { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, mvps: 0 };
    const gp = Math.max(1, st.gp);
    const ops = ensureTeamOps();

    updateTopStickyCTA();

    // --- 【比賽】Tab: Scouting bar + 4-game mini schedule preview + button labels ---
    const scoutBox = document.getElementById("nmScoutCompareBox");
    if (scoutBox) {
      const seasonDone = season.currentRoundIdx >= season.schedule.length;
      if (!season.retired && !seasonDone) {
        const nextG = season.schedule[season.currentRoundIdx];
        const oppStanding = (season.standings || []).find(t => t.id === nextG.oppId);
        const oppOvr = oppStanding ? (oppStanding.ovr || 78) : 78;
        const pct = Math.max(25, Math.min(75, Math.round(50 + (bm.userTeamOvr - oppOvr) * 2.5)));
        scoutBox.style.display = "block";
        scoutBox.innerHTML = `
          <div class="match-ovr-compare">
            <span>我方 OVR ${bm.userTeamOvr}</span>
            <div class="match-ovr-bar"><div class="match-ovr-fill-home" style="width:${pct}%;"></div></div>
            <span>對手 OVR ${oppOvr}</span>
          </div>
          <div style="font-size:11.5px; color:#FDE68A; font-weight:800; margin-top:5px;">
            對手王牌：${playerNameLinkHtml(nextG.oppAce, nextG.oppName)}（點名字看能力）
          </div>`;
      } else {
        scoutBox.style.display = "none";
      }
    }

    // Mini schedule preview (last 1 + current + next 2 = max 4 games)
    const miniSched = document.getElementById("miniSchedulePreview");
    if (miniSched && Array.isArray(season.schedule)) {
      const startIdx = Math.max(0, season.currentRoundIdx - 1);
      const slice = season.schedule.slice(startIdx, startIdx + 4);
      miniSched.innerHTML = slice.map((g, offset) => {
        const i = startIdx + offset;
        const cls = g.played ? "done clickable-match" : (i === season.currentRoundIdx ? "current" : "");
        const attr = g.played ? `data-past-match-idx="${i}"` : "";
        const right = g.played
          ? `<span style="display:inline-flex; align-items:center;"><span class="tag ${g.userScore > g.oppScore ? "win" : "loss"}">${g.userScore > g.oppScore ? "勝" : "負"} ${g.userScore}:${g.oppScore}</span><span class="sched-replay-pill">📊 數據</span></span>`
          : (i === season.currentRoundIdx ? `<span class="tag gold">下一場</span>` : `<span class="tag">未賽</span>`);
        return `<div class="sched-item ${cls}" ${attr}>
          <span>${g.stage === 'PLAYOFF_FINALS' ? '🏆總決賽' : (g.stage === 'PLAYOFF_SF' ? '🔥準決賽' : 'R' + g.round)} · ${g.isHome ? "主" : "客"} vs <a href="javascript:void(0)" class="team-scout-link" data-team-id="${_esc(g.oppId || "")}" data-team-name="${_esc(g.oppName)}" style="color:var(--ink);font-weight:900;text-decoration:underline;text-underline-offset:2px;">${_esc(g.oppName)}</a> (${playerNameLinkHtml(g.oppAce, g.oppName)})</span>
          ${right}
        </div>`;
      }).join("");
    }

    // Full schedule & standings (inside drawer shelf) with clickable names
    const schedEl = document.getElementById("scheduleListBox");
    if (schedEl && Array.isArray(season.schedule)) {
      schedEl.innerHTML = season.schedule.map((g, i) => {
        const cls = g.played ? "done clickable-match" : (i === season.currentRoundIdx ? "current" : "");
        const attr = g.played ? `data-past-match-idx="${i}"` : "";
        const right = g.played
          ? `<span style="display:inline-flex; align-items:center;"><span class="tag ${g.userScore > g.oppScore ? "win" : "loss"}">${g.userScore > g.oppScore ? "勝" : "負"} ${g.userScore}:${g.oppScore}</span><span class="sched-replay-pill">📊 看數據</span></span>`
          : (i === season.currentRoundIdx ? `<span class="tag gold">下一場</span>` : `<span class="tag">未賽</span>`);
        const mvpTag = g.played && g.mvp ? ` <span style="font-size:10.5px; color:#92400E; font-weight:800;">🏆MVP: ${playerNameLinkHtml(g.mvp.name, g.mvp.team)}</span>` : "";
        return `<div class="sched-item ${cls}" ${attr}>
          <span>${g.stage === 'PLAYOFF_FINALS' ? '🏆總決賽' : (g.stage === 'PLAYOFF_SF' ? '🔥準決賽' : 'R' + g.round)} · ${g.isHome ? "主場" : "客場"} vs <a href="javascript:void(0)" class="team-scout-link" data-team-id="${_esc(g.oppId || "")}" data-team-name="${_esc(g.oppName)}" style="color:var(--ink);font-weight:900;text-decoration:underline;text-underline-offset:2px;">${_esc(g.oppName)}</a> (${playerNameLinkHtml(g.oppAce, g.oppName)})${mvpTag}</span>
          ${right}
        </div>`;
      }).join("");
    }

    const stBody = document.getElementById("standingsBody");
    if (stBody && Array.isArray(season.standings)) {
      const sorted = [...season.standings].sort((a, b) => (b.w - a.w) || ((b.pf - b.pa) - (a.pf - a.pa)));
      const leadW = sorted[0].w, leadL = sorted[0].l;
      stBody.innerHTML = sorted.map((t, idx) => {
        const gpT = t.w + t.l;
        const pct = gpT ? (t.w / gpT).toFixed(3) : ".000";
        const gb = ((leadW - t.w) + (t.l - leadL)) / 2;
        const avg = gpT ? `${(t.pf / gpT).toFixed(1)} / ${(t.pa / gpT).toFixed(1)}` : "0 / 0";
        return `<tr class="${t.isUserTeam ? "hl-row" : ""}">
          <td>${idx + 1}</td><td class="left"><a href="javascript:void(0)" class="team-scout-link" data-team-id="${_esc(t.id || "")}" data-team-name="${_esc(t.name)}" style="color:var(--ink);font-weight:900;text-decoration:underline;text-underline-offset:2px;">${_esc(t.name)}</a>${t.isUserTeam ? " ★" : ""}</td>
          <td>${t.w}</td><td>${t.l}</td><td>${pct}</td><td>${gb === 0 ? "—" : gb.toFixed(1)}</td>
          <td>${avg}</td><td>${playerNameLinkHtml(t.ace, t.name)}</td>
        </tr>`;
      }).join("");
    }

    const standBtnSub = document.getElementById("btnOpenStandingsSub");
    if (standBtnSub) standBtnSub.textContent = `目前第 #${bm.standingRank} / ${bm.teamCount} 名`;

    // --- 【培育】Tab: One-Page KPI + Compact Avg + Train CTA Button + 3 Drawer Buttons ---
    const strip = document.getElementById("meOvrCompareStrip");
    if (strip) {
      const ovrDiffTxt = bm.playerOvrDiff >= 0 ? `+${bm.playerOvrDiff}` : `${bm.playerOvrDiff}`;
      const ovrColor = bm.playerOvrDiff >= 0 ? "var(--ok-green)" : "var(--crimson)";
      const trust = p.coachTrust || 35;
      strip.innerHTML = `
        <div class="ovr-kpi-card highlight">
          <div class="ovr-kpi-lbl">個人 OVR</div>
          <div class="ovr-kpi-val">${bm.userOvr}</div>
          <div class="ovr-kpi-cmp" style="color:${ovrColor};">均${bm.playerAvgOvr} (${ovrDiffTxt}) · #${bm.playerOvrRank}</div>
        </div>
        <div class="ovr-kpi-card">
          <div class="ovr-kpi-lbl">地位 / 教練信任</div>
          <div class="ovr-kpi-val" style="font-size:15.5px;">${rotWin.label}</div>
          <div class="ovr-kpi-cmp">信任 ${trust}/100 · ${bm.userPos} #${bm.posRank}</div>
        </div>
        <div class="ovr-kpi-card">
          <div class="ovr-kpi-lbl">賽季狀態</div>
          ${(() => {
            const cp = typeof window.getConditionProfile === "function"
              ? window.getConditionProfile(p.condition, typeof window.getInjuryLevel === "function" ? window.getInjuryLevel(p) : p.injured)
              : { label: p.injured ? "輕微拉傷" : "狀態良好", color: p.condition < 55 ? "var(--crimson)" : "var(--ok-green)", shortEffect: "" };
            return `<div class="ovr-kpi-val" style="color:${cp.color};">${p.condition}%</div>
          <div class="ovr-kpi-cmp" style="color:${cp.color};">${cp.label}</div>`;
          })()}
        </div>`;
    }

    const avgStrip = document.getElementById("meCompactAvgStrip");
    if (avgStrip) {
      const ppg = st.gp ? Number((st.pts / gp).toFixed(1)) : 0;
      const rpg = st.gp ? Number((st.reb / gp).toFixed(1)) : 0;
      const apg = st.gp ? Number((st.ast / gp).toFixed(1)) : 0;
      const fmtCmp = (val, base) => {
        if (!st.gp) return `<span style="color:var(--ink-soft);">聯盟均 ${base}</span>`;
        const d = Number((val - base).toFixed(1));
        return `<span style="color:${d >= 0 ? "#15803D" : "#C81E1E"};">${d >= 0 ? "+" : ""}${d} vs 均${base}</span>`;
      };
      avgStrip.innerHTML = `
        <div class="me-avg-cell"><div class="me-avg-lbl">場均得分 PPG</div><div class="me-avg-val">${ppg.toFixed(1)}</div><div class="me-avg-cmp">${fmtCmp(ppg, bm.avgBase.ppg)}</div></div>
        <div class="me-avg-cell"><div class="me-avg-lbl">場均籃板 RPG</div><div class="me-avg-val">${rpg.toFixed(1)}</div><div class="me-avg-cmp">${fmtCmp(rpg, bm.avgBase.rpg)}</div></div>
        <div class="me-avg-cell"><div class="me-avg-lbl">場均助攻 APG</div><div class="me-avg-val">${apg.toFixed(1)}</div><div class="me-avg-cmp">${fmtCmp(apg, bm.avgBase.apg)}</div></div>
      `;
    }

    const codexSub = document.getElementById("btnOpenSkillCodexSub");
    if (codexSub && typeof window.getActiveSynergies === "function") {
      const ownedCnt = (season.equippedTraits || []).length;
      const synCnt = window.getActiveSynergies(season.equippedTraits || []).length;
      codexSub.textContent = `已擁有 ${ownedCnt} 項技能 · 啟動 ${synCnt} 組 A＋B 隱藏聯動`;
    }
    const trainBtnTitle = document.getElementById("btnOpenTrainTitle");
    const trainBtnSub = document.getElementById("btnOpenTrainSub");
    if (trainBtnTitle) trainBtnTitle.textContent = `🏋️ 培育特訓（剩餘 ${p.ap} 行動力）`;
    if (trainBtnSub) {
      trainBtnSub.textContent = p.ap > 0
        ? (p.injured ? "⚠️ 輕微拉傷中，點擊理療或特訓" : "點開選擇特訓、恢復與極限挑戰")
        : "本週行動力已用完，下場賽後補滿";
    }

    // Update detailed player summary inside drawer shelf too
    const summaryEl = document.getElementById("hubPlayerSummary");
    if (summaryEl) {
      const eqSet = new Set(season.equippedTraits);
      const noise = getJudgmentNoiseBand(season.careerYear, eqSet, 100);
      summaryEl.innerHTML = `
        <div style="font-size:12px; display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
          <span class="cmp-badge">出賽 ${st.gp} 場</span>
          <span class="cmp-badge gold">單場 MVP ×${st.mvps || 0}</span>
          <span class="cmp-badge">判讀誤差 ±${noise}%</span>
          <span class="cmp-badge">年齡 ${p.age} 歲 · 上限 ${p.cap}</span>
        </div>`;
    }

    const rtBox = document.getElementById("hubRoleTrustBox");
    const rtBoxP1 = document.getElementById("btP1RoleTrustCard");
    if (rtBox || rtBoxP1) {
      const trust = p.coachTrust || 35;
      const G = window.ROLE_TRUST_GATES || { ROOKIE: 28, SIXTH_MAN: 50, STARTER: 70, STAR: 88, STARTER_MIN_GP: 5, STAR_MIN_GP: 8 };
      const isVet = (season.leagueYear || 1) >= 2;
      const gpReqStart = isVet ? "需達 OVR（留隊免場次）" : `需達 OVR 與 ${G.STARTER_MIN_GP} 場出賽`;
      const gpReqStar = isVet ? "需達全隊頂尖 OVR" : `需達頂尖 OVR 與 ${G.STAR_MIN_GP} 場出賽`;
      const nextGate = trust < G.ROOKIE
        ? { lbl: `輪換門檻(${G.ROOKIE})`, v: G.ROOKIE, req: "" }
        : (trust < G.SIXTH_MAN
          ? { lbl: `第六人門檻(${G.SIXTH_MAN})`, v: G.SIXTH_MAN, req: "" }
          : (trust < G.STARTER
            ? { lbl: `先發門檻(${G.STARTER})`, v: G.STARTER, req: gpReqStart }
            : (trust < G.STAR
              ? { lbl: `王牌門檻(${G.STAR})`, v: G.STAR, req: gpReqStar }
              : { lbl: `絕對王牌(${G.STAR}+)`, v: G.STAR, req: "" })));
      const gap = Math.max(0, nextGate.v - trust);
      const gateExtra = (gap === 0 && season.rotationKey !== "STAR" && trust >= G.STARTER)
        ? (isVet ? " · 尚需 OVR 達標" : " · 尚需 OVR／出賽場次達標")
        : (nextGate.req ? ` · ${nextGate.req}` : "");
      const _rtHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; font-weight:900;">
          <span>🏅 球隊地位：<strong style="color:var(--crimson);">${rotWin.label}</strong></span>
          <span>教練信任：<strong>${trust}/100</strong> <span class="cmp-badge ${gap === 0 ? "pos" : "gold"}">${gap > 0 ? `距${nextGate.lbl}差 ${gap}` : `已達${nextGate.lbl}`}</span></span>
        </div>
        <div style="margin-top:3px; font-size:11px; color:var(--ink-soft);">📌 晉升條件：${G.ROOKIE} 輪換 ／ ${G.SIXTH_MAN} 第六人 ／ ${G.STARTER} 先發（${isVet ? "留隊免場次" : `${G.STARTER_MIN_GP}場+OVR`}） ／ ${G.STAR} 王牌（${isVet ? "頂尖OVR" : `${G.STAR_MIN_GP}場+OVR`}）${gateExtra}</div>
        <div style="margin-top:4px; color:var(--ink-soft);">預估上場：<strong>${Math.round(rotWin.minPct * 100)}%–${Math.round(rotWin.maxPct * 100)}%</strong></div>
      `;
      if (rtBox) rtBox.innerHTML = _rtHtml;
      if (rtBoxP1) rtBoxP1.innerHTML = _rtHtml;
    }

    // --- 【球隊】Tab: 3-KPI + Tactics Drawer Button + Compact Starters 5 ---
    const rTag = document.getElementById("hubTeamStrengthTag");
    if (rTag) {
      const diffTxt = bm.teamOvrDiff >= 0 ? `+${bm.teamOvrDiff}` : `${bm.teamOvrDiff}`;
      rTag.textContent = `戰力 OVR ${bm.userTeamOvr}（均 ${bm.teamAvgOvr} ${diffTxt} · #${bm.teamOvrRank}/${bm.teamCount}）`;
    }
    const teamKpiStrip = document.getElementById("teamBenchmarkStrip");
    if (teamKpiStrip) {
      const chemDiff = (ops.chemistry || 65) - 65;
      teamKpiStrip.innerHTML = `
        <div class="ovr-kpi-card highlight">
          <div class="ovr-kpi-lbl">球隊戰力 OVR</div>
          <div class="ovr-kpi-val">${bm.userTeamOvr}</div>
          <div class="ovr-kpi-cmp">聯賽均 ${bm.teamAvgOvr}（${bm.teamOvrDiff >= 0 ? "+" : ""}${bm.teamOvrDiff}）</div>
        </div>
        <div class="ovr-kpi-card">
          <div class="ovr-kpi-lbl">戰力 / 積分排名</div>
          <div class="ovr-kpi-val">#${bm.teamOvrRank} / #${bm.standingRank}</div>
          <div class="ovr-kpi-cmp">共 ${bm.teamCount} 支球隊</div>
        </div>
        <div class="ovr-kpi-card">
          <div class="ovr-kpi-lbl">球隊磨合度</div>
          <div class="ovr-kpi-val">${ops.chemistry}</div>
          <div class="ovr-kpi-cmp">均線 65（${chemDiff >= 0 ? "+" : ""}${chemDiff}）</div>
        </div>`;
    }

    const teamOpsSub = document.getElementById("btnOpenTeamOpsSub");
    if (teamOpsSub) {
      const tac = getActiveTactic();
      const osrBtn = document.getElementById("btnOpenOffseasonReport");
    const osrSub = document.getElementById("btnOpenOffseasonSub");
    if (osrBtn) {
      if (season.offseasonReport) {
        osrBtn.style.display = "flex";
        const aceChgCnt = (season.offseasonReport.aceBoard || []).filter(x => x.aceChanged).length;
        if (osrSub) osrSub.textContent = `第 ${season.offseasonReport.year} 季休賽季異動 · ${aceChgCnt} 隊王牌易主 · 點擊詳閱`;
      } else {
        osrBtn.style.display = "none";
      }
    }
    const logCount = (ops.offseasonLog && ops.offseasonLog.length) || 0;
      teamOpsSub.textContent = `目前戰術：${tac.name}${logCount ? ` · 近期異動 ${logCount} 筆` : ""}`;
    }

    renderRosterCards(bm);
  }

  function render12StatGridWithCompare(st, lastDelta = null, heightCm = null, showCompare = true) {
    const season = getSeason();
    const db = getDB();
    const bm = showCompare ? computeLeagueBenchmarks() : null;
    const fmtD = (k) => {
      if (!lastDelta || !lastDelta[k]) return "";
      const v = lastDelta[k];
      return v > 0
        ? `<span style="color:#15803D; font-size:10px; margin-left:2px;">▲+${v}</span>`
        : `<span style="color:#C81E1E; font-size:10px; margin-left:2px;">▼${v}</span>`;
    };
    const posHMap = getPosHeightBase();
    const posBaseH = (bm && typeof bm.posAvgHeight === "number")
      ? bm.posAvgHeight
      : ((season && season.player) ? (posHMap[season.player.pos] || 186) : 186);
    const hDiff = heightCm !== null ? heightCm - posBaseH : 0;
    const hCell = heightCm !== null
      ? `<div class="stat-mini-box" style="background:#FEFCE8; border-color:var(--ink);">
           <div class="stat-mini-top"><span>身高</span><span style="color:#1D4ED8; font-weight:900;">${heightCm}cm${fmtD("heightCm")}</span></div>
           ${showCompare ? `<div class="stat-mini-cmp ${hDiff >= 0 ? "up" : "down"}">同位均${posBaseH} (${hDiff >= 0 ? "+" : ""}${hDiff})</div>` : ""}
         </div>`
      : "";

    const statDefs = (db && db.origins && db.origins.statDefs) ? db.origins.statDefs : [];
    return `<div class="stat-mini-grid" style="grid-template-columns:repeat(auto-fit, minmax(100px, 1fr));">` +
      hCell +
      statDefs.map(d => {
        const val = st[d.k] || 60;
        if (!showCompare) {
          return `<div class="stat-mini-box"><div class="stat-mini-top"><span>${d.l}</span><span style="color:${val >= 80 ? "#C81E1E" : "#111"}; font-weight:900;">${val}${fmtD(d.k)}</span></div></div>`;
        }
        const avg = (bm && bm.statAvgs && bm.statAvgs[d.k]) ? bm.statAvgs[d.k] : 70;
        const diff = val - avg;
        const cls = diff >= 2 ? "up" : (diff <= -2 ? "down" : "");
        return `<div class="stat-mini-box">
          <div class="stat-mini-top"><span>${d.l}</span><span style="color:${val >= 80 ? "#C81E1E" : "#111"}; font-weight:900;">${val}${fmtD(d.k)}</span></div>
          <div class="stat-mini-cmp ${cls}">均${avg} (${diff >= 0 ? "+" : ""}${diff})</div>
        </div>`;
      }).join("") +
      `</div>`;
  }

  /* -------------------- 3. PRE-MATCH COACH DIRECTIVE + DEFIANCE PENALTY -------------------- */
  let cachedDirectiveRoundKey = "";
  let cachedDirectiveObj = null;

  function chooseDynamicCoachDirective(season, nextG) {
    const roundKey = `${season ? season.careerYear : 1}:${season ? season.currentRoundIdx : 0}`;
    if (cachedDirectiveRoundKey === roundKey && cachedDirectiveObj) return cachedDirectiveObj;

    const p = season && season.player;
    const s = (p && p.stats) || {};
    const rotKey = (season && season.rotationKey) || "ROOKIE";
    const cond = (p && typeof p.condition === "number") ? p.condition : 100;
    const ops = ensureTeamOps();
    const chem = (ops && typeof ops.chemistry === "number") ? ops.chemistry : 65;
    const bm = computeLeagueBenchmarks();
    const oppStanding = nextG && season && (season.standings || []).find(t => t.id === nextG.oppId);
    const oppOvr = oppStanding ? (oppStanding.ovr || 78) : 78;
    const teamGap = (bm ? bm.userTeamOvr : 75) - oppOvr;

    const scoreBase = ((s.threePt || 60) + (s.midRange || 60) + (s.inside || 60)) / 3;
    const playBase = ((s.playmaking || 60) * 1.2 + (s.iq || 60) * 0.8) / 2;
    const defBase = ((s.perimDef || 60) + (s.intDef || 60) + (s.rebound || 60)) / 3;

    // Weight by Player Ability + Team Role + Opponent + Condition + Chemistry
    let wScore = Math.max(10, scoreBase - 42);
    let wPlay = Math.max(10, playBase - 42);
    let wDef = Math.max(10, defBase - 42);
    const reasons = [];

    if (rotKey === "ROOKIE" || rotKey === "ROTATION") {
      wDef += 24;
      wPlay += 14;
      wScore = Math.max(6, wScore - 16);
      reasons.push("目前為新人／輪換定位，教練優先考驗防守態度與團隊配合");
    } else if (rotKey === "ACE" || rotKey === "STAR") {
      wScore += 22;
      reasons.push("身為球隊核心主力，教練期望你主動接管比賽節奏");
    } else {
      wScore += 8; wPlay += 8; wDef += 8;
    }

    if (cond < 65) {
      wPlay += 20;
      wScore = Math.max(6, wScore - 12);
      reasons.push(`體能偏低（${cond}%），教練建議多用傳導減輕消耗`);
    }
    if (chem < 58) {
      wPlay += 18;
      reasons.push(`球隊磨合度偏低（${chem}），急需串聯隊友找回化學反應`);
    }
    if (teamGap <= -2) {
      wDef += 18;
      reasons.push(`對手戰力佔優（OVR ${oppOvr}），教練強調先靠鐵血防守咬住比分`);
    } else if (teamGap >= 3 && (rotKey === "STARTER" || rotKey === "STAR" || rotKey === "ACE")) {
      wScore += 12;
      reasons.push("我方戰力佔優，教練鼓勵強勢拉開比分");
    }

    // Deterministic per-round variation so directives genuinely rotate across games
    const seedVal = ((season ? season.careerYear * 31 + season.currentRoundIdx * 17 : 7) + (oppOvr * 3)) % 100;
    const total = wScore + wPlay + wDef;
    const roll = (seedVal / 100) * total;
    let id = "SCORE_ATTACK";
    if (roll < wScore) id = "SCORE_ATTACK";
    else if (roll < wScore + wPlay) id = "PLAYMAKE_LINK";
    else id = "LOCKDOWN_DEF";

    const idDesc = id === "SCORE_ATTACK" ? "強攻終結" : (id === "PLAYMAKE_LINK" ? "串聯組織" : "鐵血防守");
    const reasonText = reasons.length
      ? `📋 教練考量：${reasons[0]}，本場欽點【${idDesc}】。`
      : `📋 教練考量：結合你的技術特點與對手陣容，本場欽點【${idDesc}】。`;

    cachedDirectiveRoundKey = roundKey;
    cachedDirectiveObj = { id, reasonText };
    return cachedDirectiveObj;
  }

  function getCoachDirectiveId(p) {
    const season = getSeason();
    const nextG = season && season.schedule ? season.schedule[season.currentRoundIdx] : null;
    return chooseDynamicCoachDirective(season, nextG).id;
  }

  function calcDefianceProfile(trust, chem) {
    if (trust >= 75 && chem >= 75) {
      return {
        tier: "HIGH",
        tipTrust: 0, tipChem: 0, failExtraTrust: -2, teamMakeDrag: 0,
        warnText: `⚠️ 違背指示（信任 ${trust} / 磨合 ${chem}）：未達標額外 信任 -2`
      };
    }
    if (trust < 45 || chem < 45) {
      return {
        tier: "LOW",
        tipTrust: -4, tipChem: -3, failExtraTrust: -4, teamMakeDrag: -0.02,
        warnText: `🚨 違背指示（信任 ${trust} / 磨合 ${chem} 偏低）：開賽 信任 -4、磨合 -3、隊友命中 -2%；未達標再扣 信任 -4`
      };
    }
    return {
      tier: "MID",
      tipTrust: -2, tipChem: -2, failExtraTrust: -3, teamMakeDrag: 0,
      warnText: `⚠️ 違背指示（信任 ${trust} / 磨合 ${chem}）：開賽 信任 -2、磨合 -2；未達標再扣 信任 -3`
    };
  }

  function openPreMatchFocus(actionType) {
    const season = getSeason();
    pendingFocusAction = actionType;
    const modal = document.getElementById("preMatchFocusModal");
    if (!modal || !season) {
      if (actionType === "SIM") simCurrentRoundQuick();
      else launchSeasonMatch();
      return;
    }

    const g = season.schedule[season.currentRoundIdx];
    const userTeam = season.standings.find(t => t.isUserTeam) || { name: "我方" };
    const bm = computeLeagueBenchmarks();
    const rotKey = season.rotationKey || "ROOKIE";
    const dirObj = chooseDynamicCoachDirective(season, g);
    const directiveId = dirObj.id;
    const uOvrNow = season.player ? calcOVR(season.player.stats, season.player.pos, season.equippedTraits) : 72;
    const reasonEl = document.getElementById("pmFocusReason");
    if (reasonEl) reasonEl.textContent = dirObj.reasonText;
    const trust = (season.player && typeof season.player.coachTrust === "number") ? season.player.coachTrust : 35;
    const ops = ensureTeamOps();
    const chem = (ops && typeof ops.chemistry === "number") ? ops.chemistry : 65;
    const defyProf = calcDefianceProfile(trust, chem);

    const oppObj = season.standings.find(t => t.id === (g && g.oppId));
    const oppOvr = oppObj ? (oppObj.ovr || 78) : 78;
    const headerSub = document.getElementById("pmFocusMatchup");
    if (headerSub && g) {
      headerSub.innerHTML = `${_esc(userTeam.name)} (OVR ${bm ? bm.userTeamOvr : "--"}) VS ${_esc(g.oppName)} (OVR ${oppOvr}) · 王牌 ${playerNameLinkHtml(g.oppAce, g.oppName)}`;
    }
    const modeTag = document.getElementById("pmFocusModeTag");
    if (modeTag) modeTag.textContent = actionType === "SIM" ? "快速模擬模式" : "親自落場作戰";

    const grid = document.getElementById("pmFocusGrid");
    grid.dataset.directiveId = directiveId;
    grid.innerHTML = COACH_FOCUS_OPTIONS.map(opt => {
      const goal = opt.buildGoal(rotKey, uOvrNow, season && season.player ? season.player.pos : 'SG');
      const isDirective = opt.id === directiveId;
      return `
        <button type="button" class="focus-card ${isDirective ? "recommended" : ""}" data-focus-id="${opt.id}">
          <div class="focus-card-top">
            <span class="focus-card-title">${opt.icon} ${opt.title}</span>
            <span style="display:inline-flex; gap:4px; align-items:center; flex-shrink:0;">
              ${isDirective ? `<span class="focus-rec-badge">🎯 教練欽點</span>` : `<span class="tag loss">違背 信任-2</span>`}
            </span>
          </div>
          <div class="focus-card-fx">${opt.fx}</div>
          <div class="focus-card-reward">🎯 ${goal.label} → ${goal.rewardText}</div>
        </button>`;
    }).join("");

    modal.classList.remove("hidden");
  }

  function selectCoachFocusAndStart(focusId) {
    const season = getSeason();
    const match = getMatch();
    const grid = document.getElementById("pmFocusGrid");
    const directiveId = (grid && grid.dataset.directiveId) || getCoachDirectiveId(season && season.player);
    const opt = COACH_FOCUS_OPTIONS.find(x => x.id === focusId) || COACH_FOCUS_OPTIONS[0];
    const rotKey = (season && season.rotationKey) || "ROOKIE";
    const uOvrNow = (season && season.player) ? calcOVR(season.player.stats, season.player.pos, season.equippedTraits) : 72;
    const goal = opt.buildGoal(rotKey, uOvrNow, season && season.player ? season.player.pos : 'SG');
    const defied = opt.id !== directiveId;

    const trust = (season && season.player && typeof season.player.coachTrust === "number") ? season.player.coachTrust : 35;
    const ops = ensureTeamOps();
    const chem = (ops && typeof ops.chemistry === "number") ? ops.chemistry : 65;
    const defyProf = calcDefianceProfile(trust, chem);

    capturePreMatchSnapshot();

    // Apply immediate defiance penalty if player chose a non-directive focus
    let tipPenaltyNote = "";
    if (defied && season && season.player) {
      if (defyProf.tipTrust !== 0) {
        season.player.coachTrust = Math.max(5, (season.player.coachTrust || 35) + defyProf.tipTrust);
      }
      if (defyProf.tipChem !== 0 && typeof adjustTeamChemistry === "function") {
        adjustTeamChemistry(defyProf.tipChem);
      }
      if (defyProf.tipTrust || defyProf.tipChem) {
        tipPenaltyNote = `違背指示（信任 ${defyProf.tipTrust}、磨合 ${defyProf.tipChem}）`;
      }
    }

    activeCoachFocus = {
      id: opt.id, icon: opt.icon, title: opt.title, tag: opt.tag,
      target: goal.target, label: goal.label, rewardText: goal.rewardText,
      defied, defyProf, tipPenaltyNote
    };
    if (match) match.coachFocus = { ...activeCoachFocus };

    document.getElementById("preMatchFocusModal").classList.add("hidden");
    const act = pendingFocusAction;
    pendingFocusAction = null;
    if (act === "SIM") simCurrentRoundQuick();
    else launchSeasonMatch();
  }

  function getActiveCoachFocus() {
    const match = getMatch();
    if (match && match.coachFocus) return match.coachFocus;
    return activeCoachFocus;
  }

  function evaluateCoachFocusPostMatch(userBox) {
    const season = getSeason();
    const match = getMatch();
    const f = getActiveCoachFocus();
    if (!f || !season || !season.player) return null;
    const opt = COACH_FOCUS_OPTIONS.find(x => x.id === f.id);
    if (!opt) return null;
    const uOvrNow = (season && season.player) ? calcOVR(season.player.stats, season.player.pos, season.equippedTraits) : 72;
    const goal = opt.buildGoal(season.rotationKey || "ROOKIE", uOvrNow, season && season.player ? season.player.pos : 'SG');
    const minPlayed = (userBox && typeof userBox.secPlayed === "number") ? Math.round(userBox.secPlayed / 60) : ((userBox && typeof userBox.min === "number") ? userBox.min : 18);
    const rawMet = goal.check(userBox || {});
    const lowMinProtected = !rawMet && minPlayed < 10;
    const met = rawMet || lowMinProtected;
    let rewardApplied = "";
    let penaltyApplied = f.tipPenaltyNote || "";

    if (rawMet) {
      rewardApplied = goal.applyReward(season.player, season);
      if (f.defied && f.defyProf && f.defyProf.tier === "HIGH") {
        season.player.coachTrust = Math.min(100, (season.player.coachTrust || 35) + 2);
        rewardApplied += "、王牌正名信任 +2";
      }
    } else if (lowMinProtected) {
      penaltyApplied = "";
      rewardApplied = `本場僅出賽 ${minPlayed} 分鐘，教練免責（不扣信任）`;
    } else if (f.defied && f.defyProf && f.defyProf.failExtraTrust) {
      season.player.coachTrust = Math.max(5, (season.player.coachTrust || 35) + f.defyProf.failExtraTrust);
      penaltyApplied = penaltyApplied
        ? `${penaltyApplied} ＋ 未達標追加信任 ${f.defyProf.failExtraTrust}`
        : `違背指示且未達標：教練信任 ${f.defyProf.failExtraTrust}`;
    }

    const result = {
      id: f.id, icon: f.icon || opt.icon, title: f.title || opt.title, label: goal.label,
      met: rawMet, lowMinProtected, minPlayed, defied: Boolean(f.defied),
      progress: goal.progressText(userBox || {}),
      rewardApplied, penaltyApplied
    };
    activeCoachFocus = null;
    if (match) match.coachFocus = null;
    return result;
  }

  function capturePreMatchSnapshot() {
    const season = getSeason();
    if (!season || !season.player) return;
    const p = season.player;
    const bm = computeLeagueBenchmarks();
    preMatchSnapshot = {
      ovr: calcOVR(p.stats, p.pos, season.equippedTraits),
      trust: p.coachTrust || 35,
      condition: typeof p.condition === "number" ? p.condition : 100,
      reputation: p.reputation || 45,
      heightCm: p.heightCm || 185,
      stats: { ...(p.stats || {}) },
      standingRank: bm ? bm.standingRank : 1
    };
  }

  function takePlayerSnapshot() {
    const season = getSeason();
    if (!season || !season.player) return null;
    const p = season.player;
    return {
      ovr: calcOVR(p.stats, p.pos, season.equippedTraits),
      trust: p.coachTrust || 35,
      condition: typeof p.condition === "number" ? p.condition : 100,
      reputation: p.reputation || 45,
      rivalHeat: p.rivalHeat || 35,
      heightCm: p.heightCm || 185,
      ap: p.ap || 0,
      stats: { ...(p.stats || {}) },
      traitsCount: (season.equippedTraits || []).length
    };
  }

  /* -------------------- 2. UNIFIED SETTLEMENT MODAL -------------------- */
  function buildNextMatchGoalText() {
    const season = getSeason();
    if (!season) return "繼續備戰下一場比賽！";
    if (season.retired) return "生涯已榮耀謝幕，隨時可點擊「新建生涯」開啟下一段籃球傳奇！";
    if (season.currentRoundIdx >= season.schedule.length) {
      return "本季賽程已全部結束！點擊頂部「🏆 壓縮賽季進入下一年」邁向新階段。";
    }
    const g = season.schedule[season.currentRoundIdx];
    const p = season.player;
    if (p && p.ap > 0) {
      return p.condition < 65
        ? `下一戰對決 ${g.oppName}（王牌：${g.oppAce}）· 尚餘 ${p.ap} AP，建議先去【培育】做冰浴恢復。`
        : `下一戰對決 ${g.oppName}（王牌：${g.oppAce}）· 尚餘 ${p.ap} AP，可先去【培育】提升能力！`;
    }
    const trust = (p && p.coachTrust) || 35;
    const _gStart = (window.ROLE_TRUST_GATES && window.ROLE_TRUST_GATES.STARTER) || 70;
    const trustGoal = trust < _gStart ? `並衝刺教練信任至 ${_gStart} 搶佔先發` : "穩固主力地位衝擊季後賽";
    return `下一戰 ${g.isHome ? "主場" : "客場"} 迎戰 ${g.oppName}（王牌：${g.oppAce}）：鎖定勝利${trustGoal}！`;
  }

  function showUnifiedSettlement(cfg) {
    const season = getSeason();
    const modal = document.getElementById("unifiedSettlementModal");
    if (!modal) return;

    // Close hub detail drawer if training was launched from it
    closeSectionModal();

    document.getElementById("settleKindStamp").textContent = cfg.stamp || "結算報告";
    document.getElementById("settleSubTag").textContent = cfg.subTag || "";
    document.getElementById("settleMvpBadge").textContent = cfg.mvpBadge || "🏆 MVP 時刻";
    document.getElementById("settleMvpTitle").textContent = cfg.mvpTitle || "";
    document.getElementById("settleMvpSub").textContent = cfg.mvpSub || "";

    const fvEl = document.getElementById("settleFocusVerdict");
    if (fvEl) {
      if (cfg.focusResult) {
        const fr = cfg.focusResult;
        fvEl.style.display = "block";
        fvEl.className = `focus-verdict-pill ${fr.met ? "met" : "missed"}`;
        if (fr.met) {
          fvEl.innerHTML = `${fr.defied ? "⚡ 違背指示但用實力正名！" : "🎯 教練指令達成！"}【${_esc(fr.title)}】（${_esc(fr.progress)}）→ 獲得：<strong>${_esc(fr.rewardApplied)}</strong>${fr.penaltyApplied ? `<br/>⚠️ 開賽磨合代價：${_esc(fr.penaltyApplied)}` : ""}`;
        } else {
          fvEl.innerHTML = `${fr.defied ? "🚨 違背教練指示且未達標！" : "📋 教練指令未達標"}【${_esc(fr.title)}】（${_esc(fr.progress)} · 目標：${_esc(fr.label)}）${fr.penaltyApplied ? `<br/>懲罰：<strong>${_esc(fr.penaltyApplied)}</strong>` : ""}`;
        }
      } else {
        fvEl.style.display = "none";
      }
    }

    const gains = (cfg.gains || []).slice(0, 3);
    while (gains.length < 3) {
      gains.push({
        label: "目前總評 OVR",
        value: `${season && season.player ? calcOVR(season.player.stats, season.player.pos, season.equippedTraits) : "--"}`,
        dir: "flat",
        note: "穩步累積"
      });
    }
    document.getElementById("settleGainsGrid").innerHTML = gains.map(g => `
      <div class="progress-item-card">
        <div class="progress-item-label">${g.label}</div>
        <div class="progress-item-val ${g.dir || "flat"}">${g.value}</div>
        ${g.note ? `<div class="progress-item-note">${g.note}</div>` : ""}
      </div>
    `).join("");

    document.getElementById("settleNextGoalText").textContent = cfg.nextGoal || buildNextMatchGoalText();

    const extraBtn = document.getElementById("btnSettleViewBoxScore");
    if (extraBtn) {
      if (cfg.onViewBoxScore) {
        extraBtn.style.display = "inline-flex";
        extraBtn.onclick = () => {
          modal.classList.add("hidden");
          cfg.onViewBoxScore();
        };
      } else {
        extraBtn.style.display = "none";
        extraBtn.onclick = null;
      }
    }

    const contBtn = document.getElementById("btnSettleContinue");
    const bar = document.getElementById("settleUnlockBar");
    settlementOnContinue = cfg.onContinue || null;

    if (settlementUnlockTimer) clearTimeout(settlementUnlockTimer);
    contBtn.disabled = true;
    contBtn.querySelector(".cont-txt").textContent = cfg.continueLabel || "繼續 ▶";
    if (bar) {
      bar.style.transition = "none";
      bar.style.width = "0%";
      requestAnimationFrame(() => {
        bar.style.transition = "width 0.42s linear";
        bar.style.width = "100%";
      });
    }
    settlementUnlockTimer = setTimeout(() => { contBtn.disabled = false; }, 420);

    modal.classList.remove("hidden");
  }

  function buildGainsFromSnapshots(before, after, extras = []) {
    const db = getDB();
    const gains = [];
    const statDefs = (db && db.origins && db.origins.statDefs) || [];
    if (before && after && before.stats && after.stats) {
      for (const d of statDefs) {
        const b = before.stats[d.k], a = after.stats[d.k];
        if (typeof b === "number" && typeof a === "number" && a !== b) {
          gains.push({ label: d.l, value: `${b}→${a}${a > b ? "↑" : "↓"}`, dir: a > b ? "up" : "down", note: a > b ? `+${a - b} 成長` : `${a - b} 變動` });
        }
      }
    }
    if (before && after && after.heightCm !== before.heightCm) {
      gains.push({ label: "身高發育", value: `${before.heightCm}→${after.heightCm}cm↑`, dir: "up", note: `+${after.heightCm - before.heightCm}cm` });
    }
    if (before && after && after.ovr !== before.ovr) {
      gains.push({ label: "總評 OVR", value: `${before.ovr}→${after.ovr}${after.ovr > before.ovr ? "↑" : "↓"}`, dir: after.ovr > before.ovr ? "up" : "down", note: "綜合戰力變化" });
    }
    if (before && after && after.trust !== before.trust) {
      gains.push({ label: "教練信任", value: `${before.trust}→${after.trust}${after.trust > before.trust ? "↑" : "↓"}`, dir: after.trust > before.trust ? "up" : "down", note: after.trust > before.trust ? "輪換更穩固" : "信任下滑" });
    }
    if (before && after && after.reputation !== before.reputation) {
      gains.push({ label: "個人名氣", value: `${before.reputation}→${after.reputation}${after.reputation > before.reputation ? "↑" : "↓"}`, dir: after.reputation > before.reputation ? "up" : "down", note: "球探關注度" });
    }
    if (before && after && after.condition !== before.condition) {
      const _cdDiff = after.condition - before.condition; const _cdNote = _cdDiff < 0 ? (after.condition < 55 ? `消耗 ${_cdDiff}% · 建議恢復` : `體能消耗 ${_cdDiff}%`) : (after.condition >= 80 ? "狀態火熱" : "體能回復"); gains.push({ label: "賽季狀態", value: `${before.condition}%→${after.condition}%${_cdDiff > 0 ? "↑" : "↓"}`, dir: _cdDiff > 0 ? "up" : "down", note: _cdNote });
    }
    for (const ex of extras) {
      if (gains.length < 3) gains.push(ex);
    }
    return gains.slice(0, 3);
  }

  function showPostMatchSettlement(opts) {
    const after = takePlayerSnapshot() || { ovr: "--", trust: 35, condition: 100, reputation: 45 };
    const bm = computeLeagueBenchmarks();
    const extras = [
      { label: "本場個人表現", value: `${opts.userPts}分 ${opts.userReb}板 ${opts.userAst}助`, dir: opts.won ? "up" : "flat", note: opts.won ? "率隊取勝" : "吸取經驗" },
      { label: "總評 OVR 對比", value: `${bm ? bm.userOvr : after.ovr}（均${bm ? bm.playerAvgOvr : "--"}）`, dir: (bm && bm.playerOvrDiff >= 0) ? "up" : "flat", note: bm ? `全聯盟 #${bm.playerOvrRank}/${bm.totalPlayers}` : "" },
      { label: "本週行動點", value: `已補滿 2 AP↑`, dir: "up", note: "可回【培育】養成" }
    ];
    const gains = buildGainsFromSnapshots(preMatchSnapshot, after, extras);
    preMatchSnapshot = null;

    const _injBanner = (opts.injuryAlert && opts.injuryAlert.escalated)
      ? `🚑 傷病警示：比賽過勞導致【${opts.injuryAlert.label}】${opts.injuryAlert.chronicAdded ? `（並留下舊患：${opts.injuryAlert.chronicAdded}）` : ""}，請至【培育】理療！`
      : null;
    showUnifiedSettlement({
      stamp: opts.isTutorial ? "🎓 教學賽完場" : (_injBanner ? "🚑 賽後結算 · 傷病警示" : (opts.won ? "🏆 賽後結算 · VICTORY" : "🏀 賽後結算 · FINAL")),
      subTag: opts.scoreLine || "",
      mvpBadge: _injBanner ? "⚠️ 身體負荷亮紅燈" : (opts.isTutorial ? "⭐ 新秀初登場時刻" : "🏆 本場 MVP 時刻"),
      mvpTitle: opts.mvpTitle,
      mvpSub: _injBanner || opts.mvpSub,
      focusResult: opts.focusResult || null,
      gains,
      nextGoal: opts.nextGoal || buildNextMatchGoalText(),
      continueLabel: opts.continueLabel || "繼續 ▶",
      onViewBoxScore: opts.onViewBoxScore || null,
      onContinue: opts.onContinue || null
    });
  }

  function showTrainingSettlement(before, title, detail, tier, onContinue = null) {
    const after = takePlayerSnapshot();
    if (!before || !after) return;
    const bm = computeLeagueBenchmarks();
    const extras = [
      { label: "總評 OVR", value: `${after.ovr}（均${bm ? bm.playerAvgOvr : "--"}）`, dir: after.ovr > before.ovr ? "up" : "flat", note: bm ? `聯盟 #${bm.playerOvrRank}` : "" },
      { label: "剩餘行動點", value: `${before.ap}→${after.ap} AP`, dir: "flat", note: after.ap > 0 ? "還可繼續安排" : "可開打下場比賽" },
      { label: "賽季狀態", value: `${after.condition}%`, dir: after.condition >= 75 ? "up" : "down", note: after.condition >= 75 ? "狀態良好" : "注意疲勞" }
    ];
    const gains = buildGainsFromSnapshots(before, after, extras);
    const badgeMap = { GREAT: "✨ 特訓大成功時刻", SUCCESS: "✅ 訓練達標時刻", FAIL: "⚠️ 訓練波折時刻", INJURY: "🚑 傷病警示時刻" };
    showUnifiedSettlement({
      stamp: "🏋️ 場外訓練結算", subTag: `尚餘 ${after.ap} AP`,
      mvpBadge: badgeMap[tier] || "🏋️ 訓練時刻", mvpTitle: title, mvpSub: detail,
      gains, nextGoal: buildNextMatchGoalText(), continueLabel: "繼續 ▶", onContinue
    });
  }

  function showEventSettlement(before, evtTitle, ok, outText) {
    const after = takePlayerSnapshot();
    if (!before || !after) return;
    const bm = computeLeagueBenchmarks();
    const extras = [
      { label: "總評 OVR", value: `${after.ovr}（均${bm ? bm.playerAvgOvr : "--"}）`, dir: after.ovr > before.ovr ? "up" : "flat", note: bm ? `聯盟 #${bm.playerOvrRank}` : "" },
      { label: "教練信任", value: `${after.trust} / 100`, dir: after.trust > before.trust ? "up" : "flat", note: "隊內地位指標" },
      { label: "個人名氣", value: `${after.reputation} / 100`, dir: after.reputation > before.reputation ? "up" : "flat", note: "球探與媒體熱度" }
    ];
    const gains = buildGainsFromSnapshots(before, after, extras);
    showUnifiedSettlement({
      stamp: "📅 生涯事件結算", subTag: ok ? "✅ 順利化解" : "⚠️ 歷練考驗",
      mvpBadge: ok ? "🌟 關鍵人生時刻" : "⚡ 成長轉折時刻", mvpTitle: evtTitle, mvpSub: outText,
      gains, nextGoal: buildNextMatchGoalText(), continueLabel: "繼續 ▶"
    });
  }

  /* -------------------- 6. TITLE SCREEN & 3-STEP ONBOARDING + TUTORIAL MATCH -------------------- */
  let activeCodexTab = "unlocks";

  function openSkillCodex(tab = "unlocks") {
    const modal = document.getElementById("skillCodexModal");
    if (!modal) return;
    activeCodexTab = tab || "unlocks";
    renderSkillCodexTab(activeCodexTab);
    modal.classList.remove("hidden");
  }

  function renderSkillCodexTab(tab) {
    const season = getSeason();
    const db = getDB();
    const body = document.getElementById("codexBody");
    if (!body || !season || !db || !db.skills) return;
    activeCodexTab = tab;
    document.querySelectorAll("#codexTabBar .osr-tab").forEach(b => b.classList.toggle("active", b.dataset.codexTab === tab));

    const owned = new Set(season.equippedTraits || []);
    const allSkills = db.skills.skills || [];
    const skMap = new Map(allSkills.map(s => [s.id, s]));
    const prog = typeof window.ensureSkillProgress === "function" ? window.ensureSkillProgress(season) : {};
    const chains = window.SKILL_UNLOCK_CHAINS || [];
    const syns = window.SKILL_SYNERGIES || [];

    if (tab === "unlocks") {
      body.innerHTML = chains.map(ch => {
        const sk = skMap.get(ch.skillId);
        const name = sk ? sk.name : ch.skillId;
        const isDone = owned.has(ch.skillId);
        const cur = Math.min(ch.target, prog[ch.metric] || 0);
        const pct = isDone ? 100 : Math.round((cur / Math.max(1, ch.target)) * 100);
        return `
          <div class="codex-card ${isDone ? "unlocked" : ""}">
            <div class="osr-team-top">
              <strong>${name}</strong>
              <span class="tag ${isDone ? "gold" : ""}">${isDone ? "✅ 已領悟" : `${cur} / ${ch.target}`}</span>
            </div>
            <div style="font-size:11.5px; color:var(--ink); font-weight:800;">條件：${ch.condText}</div>
            <div class="codex-prog-track"><div class="codex-prog-fill ${isDone ? "done" : ""}" style="width:${pct}%;"></div></div>
            <div class="codex-story">${ch.story}</div>
          </div>`;
      }).join("");
    } else if (tab === "synergies") {
      body.innerHTML = syns.map(syn => {
        const hasA = owned.has(syn.req[0]);
        const hasB = owned.has(syn.req[1]);
        const active = hasA && hasB;
        const skA = skMap.get(syn.req[0]);
        const skB = skMap.get(syn.req[1]);
        const statusTag = active
          ? `<span class="tag gold">🔥 已啟動聯動</span>`
          : ((hasA || hasB) ? `<span class="tag win">差 1 項即可啟動</span>` : `<span class="tag">未啟動</span>`);
        return `
          <div class="codex-card ${active ? "synergy-active" : ""}">
            <div class="osr-team-top">
              <strong>${syn.name}</strong>
              ${statusTag}
            </div>
            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap; margin:5px 0;">
              <span class="tag ${hasA ? "win" : ""}">${hasA ? "✓ " : ""}${skA ? skA.name : syn.req[0]}</span>
              <span style="font-weight:900;">＋</span>
              <span class="tag ${hasB ? "win" : ""}">${hasB ? "✓ " : ""}${skB ? skB.name : syn.req[1]}</span>
            </div>
            <div style="font-size:12px; font-weight:900; color:var(--crimson);">隱藏效果：${syn.desc}</div>
            <div class="codex-story">${syn.story}</div>
          </div>`;
      }).join("");
    } else {
      const visible = allSkills.filter(s => s.category !== "SYSTEM");
      body.innerHTML = visible.map(sk => {
        const has = owned.has(sk.id);
        const story = typeof window.getSkillStory === "function" ? window.getSkillStory(sk) : "";
        return `
          <div class="codex-card ${has ? "unlocked" : ""}">
            <div class="osr-team-top">
              <strong>${sk.name}</strong>
              <span class="tag ${has ? "gold" : (sk.category === "RED_TRAIT" ? "loss" : "")}">${has ? "已裝備" : (sk.category === "RED_TRAIT" ? "負面特質" : "未擁有")}</span>
            </div>
            <div style="font-size:11.5px; color:var(--ink); margin-top:2px;">${sk.desc || ""}</div>
            <div class="codex-story">${story}</div>
          </div>`;
      }).join("");
    }
  }

  let activeOsrTab = "myteam";

  function openOffseasonReport(tab = "myteam") {
    const season = getSeason();
    const modal = document.getElementById("offseasonReportModal");
    if (!modal || !season || !season.offseasonReport) return;
    activeOsrTab = tab || "myteam";
    const rep = season.offseasonReport;
    const stamp = document.getElementById("osrSeasonStamp");
    const title = document.getElementById("osrTitle");
    if (stamp) stamp.textContent = `第 ${rep.year} 季開季前`;
    if (title) title.textContent = `${rep.leagueName}・休賽季異動快報`;
    renderOffseasonReportTab(activeOsrTab);
    modal.classList.remove("hidden");
  }

  function renderOffseasonReportTab(tab) {
    const season = getSeason();
    const body = document.getElementById("osrBody");
    if (!body || !season || !season.offseasonReport) return;
    const rep = season.offseasonReport;
    activeOsrTab = tab;

    document.querySelectorAll("#osrTabBar .osr-tab").forEach(b => {
      b.classList.toggle("active", b.dataset.osrTab === tab);
    });

    if (tab === "myteam") {
      const logs = rep.myTeamLogs || [];
      body.innerHTML = `
        <div class="osr-section-head">🏠 ${_esc(rep.myTeamName)} 本季陣容異動</div>
        ${logs.length
          ? logs.map(line => `<div class="osr-log-row">${line}</div>`).join("")
          : `<div class="osr-empty">本隊維持既有班底，默契持續升溫！</div>`}`;
    } else if (tab === "league") {
      const moves = rep.leagueMoves || [];
      const retired = rep.retiredLegends || [];
      const retBanner = retired.length
        ? `<div class="osr-team-card" style="background:#FEFCE8; border-color:#CA8A04; margin-bottom:8px;">
            <div class="osr-team-top"><strong>🏛️ 本季光榮退役名將</strong><span class="tag gold">球衣封存</span></div>
            <div class="osr-move-line">${retired.map(r => `<span class="tag" style="margin:2px 3px 2px 0; background:#181614; color:#FACC15;">🏛️ ${r.name}(${r.pos}·${r.age}歲·OVR ${r.ovr}·${r.teamName})${r.wasAce ? "👑" : ""}</span>`).join("")}</div>
          </div>`
        : "";
      body.innerHTML = retBanner + (moves.map(m => {
        const depHtml = (m.departures || []).length
          ? m.departures.map(d => `<span class="tag loss" style="margin:2px 3px 2px 0;">${d.reason} ${d.name}(${d.pos}·${d.ovr})${d.wasAce ? "👑" : ""}</span>`).join("")
          : `<span style="font-size:11px; color:var(--ink-soft);">無主力離隊</span>`;
        const arrHtml = (m.arrivals || []).length
          ? m.arrivals.map(a => {
              const prefix = a.isTransfer ? "✈️簽下" : (a.isSuperRookie ? "🌟" : "+");
              const extra = a.isTransfer && a.fromTeam ? `·前${a.fromTeam}` : "";
              const cls = a.isTransfer ? "gold" : (a.isSuperRookie ? "gold" : "win");
              return `<span class="tag ${cls}" style="margin:2px 3px 2px 0;">${prefix}${playerNameLinkHtml(a.name, m.teamName, `${a.name}(${a.pos}·${a.ovr}${extra})`)}</span>`;
            }).join("")
          : `<span style="font-size:11px; color:var(--ink-soft);">無新援加盟</span>`;
        const aceBadge = m.aceChanged ? `<span class="tag gold">🔥 新王牌：${playerNameLinkHtml(m.newAce, m.teamName)}</span>` : `<span style="font-size:11px; color:var(--ink-soft);">王牌：${playerNameLinkHtml(m.newAce, m.teamName)}</span>`;
        return `
          <div class="osr-team-card">
            <div class="osr-team-top">
              <strong>${m.teamName}（戰力 ${m.teamOvr}）</strong>
              ${aceBadge}
            </div>
            <div class="osr-move-line"><span class="osr-lbl">離隊：</span>${depHtml}</div>
            <div class="osr-move-line"><span class="osr-lbl">加盟：</span>${arrHtml}</div>
            ${(m.growths && m.growths.length) ? `<div class="osr-move-line"><span class="osr-lbl">成長：</span>${m.growths.map(g => `<span class="tag" style="margin:2px 3px 2px 0; background:#EFF6FF; color:#1D4ED8;">▲${playerNameLinkHtml(g.name, m.teamName, `${g.name}+${g.delta}→${g.ovr}`)}</span>`).join("")}</div>` : ""}
          </div>`;
      }).join("") || `<div class="osr-empty">本季無聯賽異動紀錄。</div>`);
    } else if (tab === "rookies") {
      const rookies = rep.topRookies || [];
      body.innerHTML = `
        <div class="osr-section-head">🌟 本季全聯賽焦點新人（點擊姓名查看詳細球探卡）</div>
        ${rookies.map(r => {
          const skChips = (r.skills || []).slice(0, 3).map(id => renderSkillChip(id, "font-size:10px; padding:2px 5px;")).join("");
          return `
            <div class="osr-rookie-card ${r.isSuperRookie ? "super" : ""}">
              <div class="osr-team-top">
                <div>
                  ${r.isSuperRookie ? '<span class="tag gold">🌟 天選超級新人</span> ' : '<span class="tag">新秀</span> '}
                  <strong>${playerNameLinkHtml(r.name, r.teamName)}</strong>
                  <span style="font-size:11px; color:var(--ink-soft);">(${r.pos} · ${r.age}歲 · ${r.teamName})</span>
                </div>
                <strong style="font-size:15px; color:var(--crimson);">評級 ${r.ovr}</strong>
              </div>
              <div style="font-size:11px; color:#92400E; font-weight:800; margin:3px 0;">潛力 ${"★".repeat(r.potential || 3)} ${r.archetypeTag ? `· 球風【${r.archetypeTag}】` : ""}</div>
              <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">${skChips || '<span style="font-size:11px; color:var(--ink-soft);">基礎潛力新秀</span>'}</div>
            </div>`;
        }).join("") || `<div class="osr-empty">本季無焦點新人資料。</div>`}`;
    } else if (tab === "aces") {
      const board = rep.aceBoard || [];
      body.innerHTML = `
        <div class="osr-section-head">👑 新球季各隊頭號王牌與球隊戰力</div>
        ${board.map((row, idx) => `
          <div class="osr-ace-row ${row.isUserTeam ? "is-user" : ""}">
            <div class="osr-ace-left">
              <span class="osr-rank">#${idx + 1}</span>
              <div>
                <div style="font-weight:900; font-size:13px;">${playerNameLinkHtml(row.aceName, row.teamName)} <span class="tag">${row.acePos}</span> ${row.aceChanged ? '<span class="tag gold">🔥 新王牌</span>' : ''}</div>
                <div style="font-size:11px; color:var(--ink-soft);">${row.teamName}（球隊戰力 ${row.teamOvr}）${row.aceChanged ? ` · 接替 ${row.oldAce}` : ""}</div>
              </div>
            </div>
            <div class="osr-ace-ovr">${row.aceOvr}</div>
          </div>`).join("")}`;
    }
  }

  async function renderTitleSaveSlots() {
    const wrap = document.getElementById("titleSaveSlots");
    if (!wrap || typeof SaveManager === "undefined" || !SaveManager.listSlots) return;
    const slots = await SaveManager.listSlots();
    const active = SaveManager.getActiveSlot();
    const allEmpty = slots.every(s => s.empty || !s.meta);

    let envWarnHtml = "";
    if (typeof SaveManager.getStorageEnvironment === "function") {
      const env = SaveManager.getStorageEnvironment();
      if (env.isInAppBrowser) {
        envWarnHtml = `
          <div class="save-slot-card bt-env-warn-banner" style="background:#FFF4E5;border:2px solid #D97706;color:#7C2D12;padding:10px 12px;margin-bottom:8px;font-size:12.5px;line-height:1.45;border-radius:10px;">
            <strong>⚠️ 偵測到 ${env.inAppName} 內建瀏覽器</strong>：關閉視窗後存檔極易被系統清空！強烈建議點右上角改用 <strong>Safari / Chrome</strong> 開啟，或定期點擊 📤 匯出存檔備份。
          </div>`;
      } else if (!env.canUseLocalStorage) {
        envWarnHtml = `
          <div class="save-slot-card bt-env-warn-banner" style="background:#FEF2F2;border:2px solid #DC2626;color:#7F1D1D;padding:10px 12px;margin-bottom:8px;font-size:12.5px;line-height:1.45;border-radius:10px;">
            <strong>⚠️ 偵測到無痕模式或瀏覽器封鎖本機儲存</strong>：關閉視窗將無法保留進度，請改用一般瀏覽模式或點擊 📤 匯出備份。
          </div>`;
      }
    }
    wrap.innerHTML = envWarnHtml + slots.map(s => {
      const isAct = s.slot === active;
      if (s.empty || !s.meta) {
        if (allEmpty && s.slot === 1) {
          return `
            <div class="save-slot-card empty featured-new">
              <div class="bt-slot-featured-head">
                <span class="save-slot-badge gold">存檔 1 · 推薦開局</span>
                <span class="bt-slot-new-hint">15 歲高一新秀起跑</span>
              </div>
              <div class="bt-slot-featured-copy">挑選你的主打位置、鑑定天生球星天賦，踏上稱霸高校與職業聯賽的旅程！</div>
              <button type="button" class="manga-btn primary bt-slot-cta bt-slot-hero-cta" data-slot-new="${s.slot}">🏀 立即開啟生涯</button>
            </div>`;
        }
        return `
          <div class="save-slot-card empty compact-empty ${isAct && !allEmpty ? "active-slot" : ""}">
            <div class="bt-slot-empty-row">
              <div class="bt-slot-empty-meta">
                <span class="save-slot-badge">存檔 ${s.slot}</span>
                <span class="bt-slot-empty-lbl">空存檔槽位</span>
              </div>
              <button type="button" class="manga-btn bt-slot-secondary-cta" data-slot-new="${s.slot}">＋ 新建生涯</button>
            </div>
          </div>`;
      }
      const m = s.meta;
      const posTxt = _esc(m.pos || "SG");
      const jNum = m.jerseyNum || 10;
      const shortLg = (m.leagueName || "").replace(/（[^）]*）/g, "").trim(); const lgTxt = shortLg ? ` · ${_esc(shortLg)}` : "";
      return `
        <div class="save-slot-card filled ${isAct ? "active-slot" : ""}">
          <div class="bt-slot-filled-row">
            <div class="bt-slot-profile">
              <div class="bt-slot-crest">
                <span class="bt-slot-jnum">#${jNum}</span>
                <span class="bt-slot-pos">${posTxt}</span>
              </div>
              <div class="bt-slot-info">
                <div class="bt-slot-title">
                  <span class="save-slot-badge ${isAct ? "gold" : ""}">存檔 ${s.slot}</span>
                  <span class="bt-slot-name">${_esc(m.name)}</span>
                  <span class="bt-slot-ovr">OVR ${m.ovr}</span>
                </div>
                <div class="bt-slot-sub">第 ${m.careerYear} 季 · ${_esc(m.teamName)} (${_esc(m.wl)})${lgTxt}${m.retired ? " · 🏛️ 名人堂" : ""}</div>
              </div>
            </div>
            <div class="bt-slot-btns">
              <button type="button" class="manga-btn primary bt-slot-cta" data-slot-load="${s.slot}">▶ 繼續征戰</button>
              <button type="button" class="manga-btn bt-slot-mini" data-slot-export="${s.slot}" title="備份存檔">📤</button>
              <button type="button" class="manga-btn bt-slot-mini bt-slot-del" data-slot-delete="${s.slot}" title="刪除存檔">🗑️</button>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  async function showTitleScreen(hasSave) {
    ["viewHub", "viewMatch", "viewCreate"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove("active");
    });
    const titleView = document.getElementById("viewTitle");
    if (!titleView) return;
    titleView.classList.add("active");
    await renderTitleSaveSlots();
  }

  function syncCreateNextBtnLabel(posCode) {
    const btn = document.getElementById("btnStep1Next");
    if (!btn) return;
    const info = POS_CARDS.find(p => p.code === posCode) || POS_CARDS[1];
    btn.textContent = `以【${info.shortName} ${info.code}】鑑定天賦 →`;
  }

  function selectCreatePos(posCode, triggerRebuild = true) {
    const valid = ["PG", "SG", "SF", "PF", "C"];
    const nextPos = valid.includes(posCode) ? posCode : "SG";
    window.__btSelectedPos = nextPos;
    const sel = document.getElementById("inpPlayerPos");
    if (sel) {
      sel.value = nextPos;
    }
    const box = document.getElementById("posPickGrid");
    if (box) {
      box.querySelectorAll("[data-pick-pos]").forEach(btn => {
        const isSel = btn.dataset.pickPos === nextPos;
        btn.classList.toggle("selected", isSel);
        btn.setAttribute("aria-pressed", isSel ? "true" : "false");
      });
    }
    syncCreateNextBtnLabel(nextPos);
    if (triggerRebuild && typeof buildCreationDraft === "function") {
      buildCreationDraft(false);
    }
  }

  function renderPosPickCards() {
    const box = document.getElementById("posPickGrid");
    const sel = document.getElementById("inpPlayerPos");
    if (!box || !sel) return;
    const cur = (typeof window.getSelectedCreatePos === "function")
      ? window.getSelectedCreatePos()
      : (window.__btSelectedPos || sel.value || "SG");
    window.__btSelectedPos = cur;
    sel.value = cur;
    box.innerHTML = POS_CARDS.map(p => {
      const isSel = p.code === cur;
      const tagsHtml = p.tags.map(t => `<span class="pos-pick-tag">${t}</span>`).join("");
      return `
        <button type="button" class="pos-pick-card ${isSel ? "selected" : ""}" data-pick-pos="${p.code}" aria-pressed="${isSel ? "true" : "false"}">
          <div class="pos-pick-left">
            <span class="pos-pick-badge">${p.code}</span>
            <span class="pos-pick-ht">${p.height}</span>
          </div>
          <div class="pos-pick-main">
            <div class="pos-pick-head">
              <span class="pos-pick-code">${p.name}</span>
              <span class="pos-pick-lock">✓ 已鎖定</span>
            </div>
            <div class="pos-pick-tags">${tagsHtml}</div>
            <div class="pos-pick-desc">${p.desc}</div>
          </div>
        </button>`;
    }).join("");
    syncCreateNextBtnLabel(cur);
  }

  function setCreateStep(step) {
    const season = getSeason();
    currentCreateStep = step;
    [1, 2, 3].forEach(n => {
      const pill = document.getElementById(`onboardStepPill${n}`);
      if (pill) {
        pill.classList.remove("active", "done");
        if (n < step) pill.classList.add("done");
        else if (n === step) pill.classList.add("active");
      }
      const panel = document.getElementById(`createStep${n}`);
      if (panel) panel.style.display = (n === step) ? "block" : "none";
    });
    if (step === 1) renderPosPickCards();
    if (step === 2 && typeof buildCreationDraft === "function") {
      const activePos = (typeof window.getSelectedCreatePos === "function")
        ? window.getSelectedCreatePos()
        : (window.__btSelectedPos || document.getElementById("inpPlayerPos")?.value || "SG");
      selectCreatePos(activePos, false);
      buildCreationDraft(false);
      const card = document.getElementById("createPreviewCard");
      if (card) {
        card.classList.remove("gacha-reveal");
        void card.offsetWidth;
        card.classList.add("gacha-reveal");
      }
    }
    if (step === 3) {
      const sum = document.getElementById("step3PlayerSummary");
      if (sum && season && season.player) {
        const p = season.player;
        const ovr = calcOVR(p.stats, p.pos, season.equippedTraits);
        sum.innerHTML = `<strong>#${p.jerseyNum || 16} ${_esc(p.name)}</strong>（${p.pos} · ${p.heightCm}cm）｜天賦：<strong>${p.rarityName}</strong>（上限 ${p.cap}）｜初始 OVR：<strong>${ovr}</strong>`;
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function launchTutorialMatch() {
    const season = getSeason();
    const db = getDB();
    const match = getMatch();
    if (!season || !season.player || !db || !match) return;
    isTutorialMatch = true;
    clearPendingEventTimer();
    hideSkillPopover();

    const league = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const userTeamObj = league.teams.find(t => t.isUserTeam) || league.teams[0];
    const oppTeamObj = league.teams.find(t => !t.isUserTeam) || league.teams[1];

    match.league = { ...league, quarterMinutes: 2, otMinutes: 1 };
    match.homeName = `${userTeamObj.name} · 新秀隊`;
    match.awayName = `${oppTeamObj.name} · 試訓隊`;
    syncUserTeamRole(false);
    match.homeTeam = season.userRoster.map(p => createPlayer(p, "HOME"));
    match.awayTeam = buildOpponentRoster(oppTeamObj).map(p => createPlayer(p, "AWAY"));
    match.userPlayer = match.homeTeam.find(p => p.isUser) || match.homeTeam[1];
    match.rivalPlayer = match.awayTeam.find(p => p.isRival) || match.awayTeam[2];

    if (!match.userPlayer.onFloor) {
      const swapOut = match.homeTeam.find(p => !p.isUser && p.onFloor);
      if (swapOut) swapOut.onFloor = false;
      match.userPlayer.onFloor = true;
    }
    match.userPlayer.stamina = 100;
    match.userPlayer.maxStaminaCap = 100;

    match.quarter = 4; match.timeLeftSec = 120;
    match.homeScore = 18; match.awayScore = 16;
    match.qScoresHome = [6, 6, 6, 0]; match.qScoresAway = [6, 5, 5, 0];
    match.benchReason = ""; match.totalGameSec = 0; match.tension = 82;
    match.cooldownSec = 0; match.userSubCooldownSec = 999; match.rivalHardTriggersThisQ = 0; match.tutorialBulletCount = 0;
    match.makeStreak = 0; match.missStreak = 0; match.perfectStreak = 0; match.perfectsTotal = 0;
    match.isZone = false; match.zonePossessionsLeft = 0; match.isGrit = false;
    match.recentActionIds = []; match.commHistory = []; match.shotAnim = null;
    match.activeScenario = null; match.pendingPostCutIn = null; match.coachFocus = null;

    document.getElementById("pbpLog").innerHTML = "";
    document.getElementById("viewCreate").classList.remove("active");
    document.getElementById("viewHub").classList.remove("active");
    document.getElementById("viewTitle").classList.remove("active");
    document.getElementById("viewMatch").classList.add("active");
    document.getElementById("boxScoreModal").classList.add("hidden");
    setDockMode("NONE");
    resizeCanvas();

    match.fastSimming = false;
    const fbtn = document.getElementById("btnFastSimMatch");
    if (fbtn) fbtn.disabled = false;
    match.phase = "PLAYING";
    match.simAccumulator = 0;
    SoundFX.whistle();
    broadcast("🎓 【新手教學賽】最後 2 分鐘決勝試訓！留意「子彈時間」選卡與黃金區間精準鎖定！", true);
    updateHUD();
  }

  function handleTutorialMatchEnd() {
    const season = getSeason();
    const match = getMatch();
    isTutorialMatch = false;
    const u = (match && match.userPlayer) || { pts: 0, oreb: 0, dreb: 0, ast: 0, stl: 0, blk: 0 };
    if (season && season.player) {
      season.player.tutorialDone = true;
      SaveManager.save(season);
    }
    if (match) match.phase = "IDLE";
    document.getElementById("viewMatch").classList.remove("active");
    document.getElementById("viewHub").classList.add("active");
    switchHubTab("htab-match");
    renderHub();

    showUnifiedSettlement({
      stamp: "🎓 教學賽完成！",
      subTag: `試訓比分 ${match ? match.homeScore : 0} : ${match ? match.awayScore : 0}`,
      mvpBadge: "⭐ 新手引導 3/3 達成",
      mvpTitle: `${season && season.player ? season.player.name : "新秀"} 完成高一入隊試訓！`,
      mvpSub: `教學賽拿下 ${u.pts} 分 ${(u.oreb || 0) + (u.dreb || 0)} 板 ${u.ast} 助（本場不計入正式戰績）。你已經掌握子彈時間與出手判定節奏！`,
      gains: [
        { label: "教學賽得分", value: `${u.pts} 分`, dir: u.pts > 0 ? "up" : "flat", note: "試訓手感熱身" },
        { label: "完美判定次數", value: `${(match && match.perfectsTotal) || 0} 次`, dir: (match && match.perfectsTotal) > 0 ? "up" : "flat", note: "時機精準鎖定" },
        { label: "正式球季 AP", value: "2 / 2 AP↑", dir: "up", note: "已解鎖場外特訓" }
      ],
      nextGoal: "正式踏入日本全國高校大賽！點頂部「開始下一場比賽」或去【培育】。",
      continueLabel: "🏀 進入球季大廳 ▶"
    });
  }

  /* -------------------- LEAGUE STAT LEADERS & SEASON AWARDS CEREMONY -------------------- */
  let activeLeaderCat = "ppg";
  let awardsProceedCb = null;

  function ensureLeaguePlayerTotals() {
    const season = getSeason();
    if (!season) return {};
    if (!season.leaguePlayerTotals || typeof season.leaguePlayerTotals !== "object") {
      season.leaguePlayerTotals = {};
    }
    return season.leaguePlayerTotals;
  }

  function recordMatchToLeagueTotals(teamId, teamName, playerList, oppName = "") {
    const season = getSeason();
    const totals = ensureLeaguePlayerTotals();
    if (!Array.isArray(playerList)) return;
    const fallbackAgeByLg = season && season.leagueId === "hs_nationals" ? 16 : (season && season.leagueId === "ncaa_madness" ? 20 : 26);
    const liveRosterForTeam = (season && season.standings && season.standings.some(t => t.id === teamId && t.isUserTeam))
      ? (season.userRoster || [])
      : ((season && season.leagueRosters && season.leagueRosters[season.leagueId] && season.leagueRosters[season.leagueId][teamId]) || []);
    for (const pl of playerList) {
      if (!pl || !pl.name) continue;
      const key = `${teamId}::${pl.name}`;
      const liveMatch = (!pl.isUser && Array.isArray(liveRosterForTeam)) ? liveRosterForTeam.find(x => x && x.name === pl.name) : null;
      const resolvedAge = (pl.isUser && season && season.player)
        ? season.player.age
        : ((typeof pl.age === "number" && pl.age >= 14) ? pl.age : ((liveMatch && typeof liveMatch.age === "number") ? liveMatch.age : null));
      const resolvedArrived = (liveMatch && liveMatch.arrivedCareerYear) || pl.arrivedCareerYear || null;
      if (!totals[key]) {
        totals[key] = {
          name: pl.name, teamId, teamName, pos: pl.pos || "SG",
          age: resolvedAge || fallbackAgeByLg, arrivedCareerYear: resolvedArrived,
          ovr: pl.ovr || (liveMatch && liveMatch.ovr) || 70, isUser: Boolean(pl.isUser),
          gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
        };
      }
      const rec = totals[key];
      rec.teamName = teamName;
      rec.isUser = Boolean(pl.isUser);
      if (pl.ovr) rec.ovr = pl.ovr;
      else if (liveMatch && liveMatch.ovr) rec.ovr = liveMatch.ovr;
      if (resolvedAge) rec.age = resolvedAge;
      if (resolvedArrived) rec.arrivedCareerYear = resolvedArrived;
      rec.gp += 1;
      rec.pts += (pl.pts || 0);
      rec.reb += ((pl.oreb || 0) + (pl.dreb || 0));
      rec.ast += (pl.ast || 0);
      rec.stl += (pl.stl || 0);
      rec.blk += (pl.blk || 0);
      if (season && typeof window.recordSingleGameHistory === "function") {
        window.recordSingleGameHistory(season, {
          name: pl.name, isUser: Boolean(pl.isUser),
          pts: pl.pts || 0, reb: (pl.oreb || 0) + (pl.dreb || 0),
          ast: pl.ast || 0, stl: pl.stl || 0, blk: pl.blk || 0
        }, { teamName, oppName: oppName || "" });
      }
    }
  }

  function recordSimulatedTeamGame(teamId, teamName, teamPts, leagueObj, oppName = "") {
    const db = getDB();
    const lg = leagueObj || (db && db.leagues && db.leagues.leagues.find(l => l.id === (getSeason() && getSeason().leagueId)));
    if (!lg) return;
    const tm = (lg.teams || []).find(t => t.id === teamId);
    if (!tm) return;
    const rawRoster = (typeof window.getLiveTeamRoster === "function")
      ? window.getLiveTeamRoster(tm.id, lg.id)
      : ((Array.isArray(tm.roster) && tm.roster.length) ? tm.roster : (typeof buildOpponentRoster === "function" ? buildOpponentRoster(tm) : []));
    const profiled = rawRoster.map(pl =>
      (!pl.stats || !pl.heightCm) && typeof generateNpcProfile === "function" ? generateNpcProfile({ ...pl }) : pl
    );
    const qScale = (lg.quarterMinutes || 8) / 8;
    // Distribute exact integer teamPts across 12 players (sum === teamPts!), and realistic team reb/ast/stl/blk
    const teamReb = Math.max(20, Math.round((24 + Math.random() * 10) * qScale));
    const teamAst = Math.max(8, Math.round(teamPts * (0.22 + Math.random() * 0.08)));
    const teamStl = Math.max(2, Math.round((4 + Math.random() * 4) * qScale));
    const teamBlk = Math.max(1, Math.round((2 + Math.random() * 3.5) * qScale));

    const distributeInt = (total, weights) => {
      const sumW = weights.reduce((a, b) => a + b, 0) || 1;
      const out = weights.map(w => Math.floor((total * w) / sumW));
      let rem = total - out.reduce((a, b) => a + b, 0);
      const order = weights.map((w, i) => ({ i, frac: ((total * w) / sumW) - out[i] })).sort((a, b) => b.frac - a.frac);
      for (let k = 0; k < rem; k++) out[order[k % order.length].i] += 1;
      return out;
    };

    const ptsW = profiled.map(p => {
      const s = p.stats || {};
      const m = p.role === "STARTER" ? 1.85 : 0.45;
      return Math.max(1, ((s.threePt || 60) + (s.midRange || 60) + (s.inside || 60) - 120 + (p.isRival ? 28 : 0)) * m * (0.75 + Math.random() * 0.5));
    });
    const rebW = profiled.map(p => {
      const s = p.stats || {};
      const m = p.role === "STARTER" ? 1.75 : 0.45;
      return Math.max(1, ((s.rebound || 60) - 35 + Math.max(0, (p.heightCm || 185) - 178) * 1.2) * m * (0.75 + Math.random() * 0.5));
    });
    const astW = profiled.map(p => {
      const s = p.stats || {};
      const m = p.role === "STARTER" ? 1.8 : 0.42;
      return Math.max(1, ((s.playmaking || 60) + (s.iq || 60) - 85 + (p.pos === "PG" ? 24 : 0)) * m * (0.7 + Math.random() * 0.6));
    });
    const stlW = profiled.map(p => {
      const s = p.stats || {};
      const m = p.role === "STARTER" ? 1.65 : 0.45;
      return Math.max(1, ((s.perimDef || 60) + (s.speed || 60) - 90) * m * (0.6 + Math.random() * 0.8));
    });
    const blkW = profiled.map(p => {
      const s = p.stats || {};
      const m = p.role === "STARTER" ? 1.7 : 0.4;
      return Math.max(1, ((s.intDef || 60) + (s.vertical || 60) - 95 + Math.max(0, (p.heightCm || 185) - 186) * 2.0) * m * (0.6 + Math.random() * 0.8));
    });

    const ptsArr = distributeInt(teamPts, ptsW);
    const rebArr = distributeInt(teamReb, rebW);
    const astArr = distributeInt(teamAst, astW);
    const stlArr = distributeInt(teamStl, stlW);
    const blkArr = distributeInt(teamBlk, blkW);

    const boxList = profiled.map((p, i) => ({
      name: p.name, pos: p.pos, age: p.age, ovr: p.ovr, isUser: false,
      pts: ptsArr[i], oreb: Math.floor(rebArr[i] * 0.3), dreb: Math.ceil(rebArr[i] * 0.7),
      ast: astArr[i], stl: stlArr[i], blk: blkArr[i]
    }));
    recordMatchToLeagueTotals(teamId, teamName, boxList, oppName || "");
  }

  function backfillTotalsFromLegacySave() {
    const season = getSeason();
    const db = getDB();
    if (!season || !db || !db.leagues) return;
    const totals = ensureLeaguePlayerTotals();
    if (Object.keys(totals).length > 0) return;
    const league = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const uTeam = (season.standings || []).find(t => t.isUserTeam);
    if (!uTeam) return;
    // Replay actual recorded boxScores from schedule
    for (const g of (season.schedule || [])) {
      if (g.played && g.boxScore) {
        recordMatchToLeagueTotals(uTeam.id, uTeam.name, g.boxScore.homeTeam || [], g.oppName || "");
        recordMatchToLeagueTotals(g.oppId, g.oppName, g.boxScore.awayTeam || [], uTeam.name || "");
      }
    }
    // Backfill remaining teams up to their actual standings GP & PF
    for (const st of (season.standings || [])) {
      if (st.id === uTeam.id) continue;
      const gpTarget = (st.w || 0) + (st.l || 0);
      const existingRec = Object.values(totals).find(r => r.teamId === st.id);
      const curGp = existingRec ? existingRec.gp : 0;
      const curPf = Object.values(totals).filter(r => r.teamId === st.id).reduce((s, r) => s + r.pts, 0);
      const remGp = Math.max(0, gpTarget - curGp);
      let remPf = Math.max(0, (st.pf || 0) - curPf);
      for (let k = 0; k < remGp; k++) {
        const gamePts = k === remGp - 1 ? remPf : Math.max(30, Math.round(remPf / (remGp - k)));
        remPf = Math.max(0, remPf - gamePts);
        recordSimulatedTeamGame(st.id, st.name, gamePts, league, "聯盟對手");
      }
    }
  }

  function computeLeagueStatLeaders() {
    const season = getSeason();
    if (!season) return [];
    backfillTotalsFromLegacySave();
    const totals = ensureLeaguePlayerTotals();
    const standingMap = Object.fromEntries((season.standings || []).map(t => [t.id, t]));
    const uTeam = (season.standings || []).find(t => t.isUserTeam) || { id: "user", name: "我方", w: 0, l: 0 };

    // Build profile lookup so OVR & age stay live
    const bm = computeLeagueBenchmarks();
    const rows = [];
    for (const rec of Object.values(totals)) {
      if (!rec || !rec.gp) continue;
      const tmSt = standingMap[rec.teamId] || { w: 0, l: 0 };
      const tmGp = Math.max(1, (tmSt.w || 0) + (tmSt.l || 0));
      const winPct = tmGp ? (tmSt.w / tmGp) : 0.5;

      // For user, reconcile strictly with Season.seasonTotals if present
      let gp = rec.gp, pts = rec.pts, reb = rec.reb, ast = rec.ast, stl = rec.stl, blk = rec.blk;
      let ovr = rec.ovr || 70;
      const fallbackAgeByLg = season.leagueId === "hs_nationals" ? 16 : (season.leagueId === "ncaa_madness" ? 20 : 26);
      let liveAge = rec.isUser && season.player ? season.player.age : (rec.age || fallbackAgeByLg);
      let arrivedCareerYear = rec.arrivedCareerYear || null;
      if (rec.isUser && season.player && season.seasonTotals && season.seasonTotals.gp > 0) {
        gp = season.seasonTotals.gp;
        pts = season.seasonTotals.pts;
        reb = season.seasonTotals.reb;
        ast = season.seasonTotals.ast;
        stl = season.seasonTotals.stl;
        blk = season.seasonTotals.blk;
        ovr = calcOVR(season.player.stats, season.player.pos, season.equippedTraits);
      } else {
        const liveRosterMatch = (season.userRoster || []).find(x => x && !x.isUser && x.name === rec.name)
          || ((season.leagueRosters && season.leagueRosters[season.leagueId] && season.leagueRosters[season.leagueId][rec.teamId] || []).find(x => x && x.name === rec.name));
        if (liveRosterMatch) {
          if (liveRosterMatch.ovr) ovr = liveRosterMatch.ovr;
          if (typeof liveRosterMatch.age === "number") liveAge = liveRosterMatch.age;
          if (liveRosterMatch.arrivedCareerYear) arrivedCareerYear = liveRosterMatch.arrivedCareerYear;
        } else if (bm && Array.isArray(bm.allPlayersSorted)) {
          const matchP = bm.allPlayersSorted.find(x => x.name === rec.name);
          if (matchP && matchP.ovr) ovr = matchP.ovr;
          if (matchP && typeof matchP.age === "number") liveAge = matchP.age;
        }
      }

      const ppg = Number((pts / gp).toFixed(1));
      const rpg = Number((reb / gp).toFixed(1));
      const apg = Number((ast / gp).toFixed(1));
      const spg = Number((stl / gp).toFixed(1));
      const bpg = Number((blk / gp).toFixed(1));
      const mvpScore = ppg * 1.15 + rpg * 0.95 + apg * 1.35 + spg * 2.2 + bpg * 2.0 + winPct * 12;
      const dpoyScore = spg * 3.8 + bpg * 3.6 + rpg * 0.55 + ovr * 0.12 + winPct * 4;

      rows.push({
        name: rec.name, teamName: rec.teamName || uTeam.name, pos: rec.pos || "SG",
        age: liveAge, arrivedCareerYear, ovr, isUser: Boolean(rec.isUser), gp,
        ppg, rpg, apg, spg, bpg, mvpScore, dpoyScore, winPct
      });
    }
    return rows;
  }

  function renderLeagueLeadersTab(cat = null) {
    if (cat) activeLeaderCat = cat;
    const box = document.getElementById("leagueLeadersList");
    if (!box) return;
    document.querySelectorAll("#leadersTabRow .leaders-tab-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.lcat === activeLeaderCat);
    });
    const season = getSeason();
    if (!season || (season.currentRoundIdx || 0) === 0) {
      box.innerHTML = `<div style="padding:18px 12px; text-align:center; border:2px dashed var(--ink); background:#FFFDF7; font-size:12.5px; font-weight:800; color:var(--ink-soft); line-height:1.6;">📅 新賽季尚未開打！<br/>完成第 1 輪比賽後，系統將即時統計全聯盟五大數據排行榜。</div>`;
      return;
    }
    const rows = computeLeagueStatLeaders();
    const sorted = [...rows].sort((a, b) => (b[activeLeaderCat] - a[activeLeaderCat]) || (b.ovr - a.ovr));
    const unitMap = { ppg: "PPG", rpg: "RPG", apg: "APG", spg: "SPG", bpg: "BPG" };
    const top10 = sorted.slice(0, 10);
    const userIdx = sorted.findIndex(x => x.isUser);
    const showList = [...top10];
    if (userIdx >= 10) showList.push({ ...sorted[userIdx], _actualRank: userIdx + 1 });

    box.innerHTML = showList.map((r, i) => {
      const rank = r._actualRank || (i + 1);
      return `
        <div class="leader-row ${r.isUser ? "is-user" : ""}">
          <div style="display:flex; align-items:center; gap:6px; min-width:0;">
            <span class="leader-rank">#${rank}</span>
            <div style="min-width:0;">
              <div>${playerNameLinkHtml(r.name, r.teamName)}${r.isUser ? " ★" : ""} <span class="tag">${r.pos}</span></div>
              <div style="font-size:10.5px; color:var(--ink-soft);">${r.teamName} · OVR ${r.ovr}</div>
            </div>
          </div>
          <div class="leader-val">${r[activeLeaderCat].toFixed(1)} <span style="font-size:10px; color:var(--ink-soft);">${unitMap[activeLeaderCat]}</span></div>
        </div>`;
    }).join("");
  }

  function openSeasonAwardsCeremony(onProceed) {
    const season = getSeason();
    const db = getDB();
    const modal = document.getElementById("seasonAwardsModal");
    if (!modal || !season || !db) {
      if (typeof onProceed === "function") onProceed();
      return;
    }
    awardsProceedCb = onProceed;
    const league = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const rows = computeLeagueStatLeaders();
    if (!rows.length) {
      if (typeof onProceed === "function") onProceed();
      return;
    }

    const mvp = [...rows].sort((a, b) => b.mvpScore - a.mvpScore)[0];
    const dpoy = [...rows].sort((a, b) => b.dpoyScore - a.dpoyScore)[0];
    const maxRookieAge = season.leagueId === "hs_nationals" ? 15 : (season.leagueId === "ncaa_madness" ? 19 : 22);
    const rookies = rows.filter(r => {
      if (r.isUser) return (season.leagueYear || 1) === 1;
      if (r.arrivedCareerYear && r.arrivedCareerYear === season.careerYear && r.age <= maxRookieAge + 2) return true;
      return r.age <= maxRookieAge;
    });
    let royPool = rookies;
    if (!royPool.length) {
      const minAge = Math.min(...rows.map(r => r.age || 25));
      royPool = rows.filter(r => (r.age || 25) <= minAge + 1);
    }
    const roy = [...(royPool.length ? royPool : rows)].sort((a, b) => b.mvpScore - a.mvpScore)[0];

    const ppgKing = [...rows].sort((a, b) => b.ppg - a.ppg)[0];
    const rpgKing = [...rows].sort((a, b) => b.rpg - a.rpg)[0];
    const apgKing = [...rows].sort((a, b) => b.apg - a.apg)[0];
    const spgKing = [...rows].sort((a, b) => b.spg - a.spg)[0];
    const bpgKing = [...rows].sort((a, b) => b.bpg - a.bpg)[0];

    const positions = ["PG", "SG", "SF", "PF", "C"];
    const firstTeam = positions.map(pos => {
      const pool = rows.filter(r => r.pos === pos);
      const best = (pool.length ? pool : rows).sort((a, b) => b.mvpScore - a.mvpScore)[0];
      return { pos, player: best };
    });

    const fmvpName = (season.playoffs && season.playoffs.finalsMvp && season.playoffs.finalsMvp.name) || null;
    const fmvpIsUser = Boolean(season.playoffs && season.playoffs.finalsMvp && season.playoffs.finalsMvp.isUser);

    // Record user's awards for hall of fame archive
    const userHonors = [];
    if (mvp && mvp.isUser) userHonors.push("👑 例行賽MVP");
    if (dpoy && dpoy.isUser) userHonors.push("🛡️ 最佳防守球員");
    if (roy && roy.isUser) userHonors.push("🌟 最佳新秀");
    if (ppgKing && ppgKing.isUser) userHonors.push("🔥 得分王");
    if (rpgKing && rpgKing.isUser) userHonors.push("🧲 籃板王");
    if (apgKing && apgKing.isUser) userHonors.push("🎯 助攻王");
    if (spgKing && spgKing.isUser) userHonors.push("⚡ 抄截王");
    if (bpgKing && bpgKing.isUser) userHonors.push("🧱 封阻王");
    if (firstTeam.some(x => x.player && x.player.isUser)) userHonors.push("🏅 最佳一陣");
    season._seasonAwardsHonors = userHonors;

    document.getElementById("awardsHeroSub").textContent = `第 ${season.careerYear} 季 · ${league.name} 年度頒獎典禮`;
    document.getElementById("awardsHeroUserSummary").textContent = userHonors.length
      ? `🎉 你本季斬獲榮譽：${userHonors.join(" · ")}`
      : "本季所有個人獎項與最佳一陣正式揭曉！";

    const majorCards = [
      { lbl: "👑 例行賽 MVP", w: mvp, stat: `${mvp.ppg}分 ${mvp.rpg}板 ${mvp.apg}助` },
      { lbl: "🛡️ 最佳防守 DPOY", w: dpoy, stat: `${dpoy.spg}抄 ${dpoy.bpg}帽 ${dpoy.rpg}板` },
      { lbl: "🌟 最佳新秀 ROY", w: roy, stat: `${roy.age}歲 · ${roy.ppg}分 ${roy.apg}助` },
      fmvpName
        ? { lbl: "🏆 總決賽 FMVP", w: { name: fmvpName, teamName: season.playoffs.result === "CHAMPION" ? "總冠軍" : "決賽", isUser: fmvpIsUser }, stat: "季後賽最高榮耀" }
        : { lbl: "🔥 聯賽得分王", w: ppgKing, stat: `場均 ${ppgKing.ppg} 分` }
    ];
    document.getElementById("awardsMajorGrid").innerHTML = majorCards.map(c => `
      <div class="award-card ${c.w && c.w.isUser ? "user-won" : ""}">
        <div class="award-lbl">${c.lbl}</div>
        <div class="award-winner">${playerNameLinkHtml(c.w.name, c.w.teamName)}${c.w.isUser ? " ⭐" : ""}</div>
        <div class="award-stat">${c.w.teamName} · ${c.stat}</div>
      </div>`).join("");

    const statKings = [
      { lbl: "得分王", w: ppgKing, v: `${ppgKing.ppg} PPG` },
      { lbl: "籃板王", w: rpgKing, v: `${rpgKing.rpg} RPG` },
      { lbl: "助攻王", w: apgKing, v: `${apgKing.apg} APG` },
      { lbl: "抄截王", w: spgKing, v: `${spgKing.spg} SPG` },
      { lbl: "封阻王", w: bpgKing, v: `${bpgKing.bpg} BPG` }
    ];
    document.getElementById("awardsKingsList").innerHTML = statKings.map(k => `
      <div class="leader-row ${k.w.isUser ? "is-user" : ""}" style="padding:5px 8px; font-size:11.5px;">
        <span><strong>${k.lbl}</strong>：${playerNameLinkHtml(k.w.name, k.w.teamName)}${k.w.isUser ? " ⭐" : ""} <span style="color:var(--ink-soft);">(${k.w.teamName})</span></span>
        <strong>${k.v}</strong>
      </div>`).join("");

    document.getElementById("awardsFirstTeamGrid").innerHTML = firstTeam.map(x => `
      <div class="first-team-cell ${x.player && x.player.isUser ? "user-won" : ""}">
        <div style="color:var(--crimson); font-size:10px;">${x.pos}</div>
        <div style="margin-top:2px;">${playerNameLinkHtml(x.player.name, x.player.teamName)}</div>
        <div style="font-size:9.5px; color:var(--ink-soft);">${x.player.ppg}分</div>
      </div>`).join("");

    modal.classList.remove("hidden");
  }

  /* -------------------- BIND REFACTOR EVENTS -------------------- */

  // ============================================================================
  // PHASE 5: SETTINGS CENTER, LEAGUE HISTORICAL RECORD WALL & CAREER POSTER
  // ============================================================================
  function syncSettingsUi() {
    if (!window.GameSettings) return;
    const cfg = window.GameSettings.get();
    const sfxBtn = document.getElementById("btnSettingSfx");
    const vibBtn = document.getElementById("btnSettingVib");
    if (sfxBtn) {
      sfxBtn.dataset.on = cfg.sfx ? "1" : "0";
      sfxBtn.textContent = cfg.sfx ? "開啟" : "靜音";
      sfxBtn.classList.toggle("on", cfg.sfx);
    }
    const bgmBtn = document.getElementById("btnSettingBgm");
    if (bgmBtn) {
      const bgmOn = cfg.bgm !== false;
      bgmBtn.dataset.on = bgmOn ? "1" : "0";
      bgmBtn.textContent = bgmOn ? "開啟" : "關閉";
      bgmBtn.classList.toggle("on", bgmOn);
    }
    if (vibBtn) {
      vibBtn.dataset.on = cfg.vibration ? "1" : "0";
      vibBtn.textContent = cfg.vibration ? "開啟" : "關閉";
      vibBtn.classList.toggle("on", cfg.vibration);
    }
    const paceGroup = document.getElementById("settingPaceGroup");
    if (paceGroup) {
      paceGroup.querySelectorAll(".pace-seg-btn").forEach(b => {
        b.classList.toggle("active", Number(b.dataset.pace) === Number(cfg.pace));
      });
    }
  }

  function openSettingsModal() {
    syncSettingsUi();
    const utilDrawer = document.getElementById("topUtilDrawer");
    if (utilDrawer) utilDrawer.classList.remove("open");
    const modal = document.getElementById("settingsModal");
    if (modal) modal.classList.remove("hidden");
  }

  function closeSettingsModal() {
    const modal = document.getElementById("settingsModal");
    if (modal) modal.classList.add("hidden");
  }

  function renderLeagueRecordsModal(tab = "champions") {
    const season = getSeason();
    const body = document.getElementById("leagueRecordsBody");
    const tabs = document.getElementById("leagueRecordsTabs");
    if (!body) return;
    if (tabs) {
      tabs.querySelectorAll("[data-lrtab]").forEach(b => b.classList.toggle("active", b.dataset.lrtab === tab));
    }
    const lh = (typeof window.ensureLeagueHistory === "function" && season)
      ? window.ensureLeagueHistory(season)
      : { champions: [], singleGameRecords: {} };

    if (tab === "champions") {
      const champs = Array.isArray(lh.champions) ? [...lh.champions].reverse() : [];
      if (!champs.length) {
        body.innerHTML = `<div style="padding:18px; text-align:center; color:var(--ink-soft); font-size:13px; border:2px dashed var(--ink); background:#FFFDF7;">
          🏆 尚未誕生首座聯賽總冠軍！完成本季季後賽與總決賽後，歷屆冠軍與 FMVP 將永久鐫刻於此。
        </div>`;
        return;
      }
      body.innerHTML = champs.map(c => `
        <div class="champ-row ${c.userWon ? "user-champ" : ""}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong>第 ${c.seasonYear} 季 · ${c.leagueName || "聯賽"}</strong>
            ${c.userWon ? '<span class="tag gold">💍 主角奪冠</span>' : '<span class="tag">聯盟紀錄</span>'}
          </div>
          <div style="font-size:14px; font-weight:900; margin-top:4px; color:var(--crimson);">🏆 總冠軍：${c.champion}</div>
          <div style="font-size:12px; color:var(--ink-soft); margin-top:2px;">
            🔥 總決賽 FMVP：<strong>${c.fmvp || "—"}</strong>${c.runnerUp ? ` ｜ 亞軍：${c.runnerUp}` : ""}
          </div>
        </div>
      `).join("");
    } else {
      const recs = lh.singleGameRecords || {};
      const defs = [
        ["pts", "🔥 單場最高得分", "分"],
        ["reb", "🛡️ 單場最高籃板", "板"],
        ["ast", "🎯 單場最高助攻", "助"],
        ["stl", "⚡ 單場最高抄截", "抄"],
        ["blk", "🧱 單場最高封阻", "帽"]
      ];
      body.innerHTML = `<div class="record-grid">` + defs.map(([k, lbl, unit]) => {
        const r = recs[k];
        if (!r) {
          return `<div class="record-card">
            <div class="record-lbl">${lbl}</div>
            <div class="record-val">--</div>
            <div class="record-meta">尚待球員刷新紀錄</div>
          </div>`;
        }
        return `<div class="record-card ${r.isUser ? "is-user" : ""}">
          <div class="record-lbl">${lbl}</div>
          <div class="record-val">${r.val} <span style="font-size:13px;">${unit}</span></div>
          <div class="record-meta"><strong>${r.playerName}</strong>${r.isUser ? ' <span class="tag gold">主角</span>' : ""}</div>
          <div class="record-meta" style="color:var(--ink-soft);">${r.teamName || ""} · 第 ${r.seasonYear || 1} 季</div>
        </div>`;
      }).join("") + `</div>`;
    }
  }

  function openLeagueRecordsModal(tab = "champions") {
    const modal = document.getElementById("leagueRecordsModal");
    if (!modal) return;
    renderLeagueRecordsModal(tab);
    modal.classList.remove("hidden");
  }

  function getCareerSummaryStats(season) {
    const p = season.player;
    const arc = Array.isArray(season.archive) ? season.archive : [];
    const st = season.seasonTotals || { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, mvps: 0 };
    const rings = arc.reduce((s, a) => s + (a.ring || (a.honor && a.honor.includes("總冠軍") ? 1 : 0)), 0);
    const fmvps = arc.reduce((s, a) => s + (a.fmvp || 0), 0);
    const smvps = arc.reduce((s, a) => s + (a.seasonMvp || 0), 0);
    const matchMvps = arc.reduce((s, a) => s + (a.mvps || 0), 0) + (st.mvps || 0);
    const gp = arc.reduce((s, a) => s + (a.gp || 0), 0) + (st.gp || 0);
    const pts = arc.reduce((s, a) => s + (a.ptsTotal || Math.round(Number(a.ppg || 0) * (a.gp || 0))), 0) + (st.pts || 0);
    const reb = arc.reduce((s, a) => s + (a.rebTotal || Math.round(Number(a.rpg || 0) * (a.gp || 0))), 0) + (st.reb || 0);
    const ast = arc.reduce((s, a) => s + (a.astTotal || Math.round(Number(a.apg || 0) * (a.gp || 0))), 0) + (st.ast || 0);
    const stl = arc.reduce((s, a) => s + (a.stlTotal || Math.round(Number(a.spg || 0) * (a.gp || 0))), 0) + (st.stl || 0);
    const blk = arc.reduce((s, a) => s + (a.blkTotal || Math.round(Number(a.bpg || 0) * (a.gp || 0))), 0) + (st.blk || 0);
    const curOvr = typeof calcOVR === "function" ? calcOVR(p.stats, p.pos, season.equippedTraits) : 75;
    const peakOvr = Math.max(curOvr, ...arc.map(a => Number(a.ovr || 0)));
    const natCaps = Array.isArray(season.nationalTeamHistory) ? season.nationalTeamHistory.length : 0;
    const hofPts = Math.min(100, rings * 24 + fmvps * 18 + smvps * 18 + matchMvps * 2 + Math.floor(pts / 120) + natCaps * 5);
    const hofTier = hofPts >= 90 ? "🐐 歷史傳奇 GOAT" : (hofPts >= 70 ? "🏛️ 名人堂一票入選" : (hofPts >= 45 ? "⭐ 全明星級名將" : (hofPts >= 20 ? "🏀 職業主力悍將" : "🌱 崛起新星")));
    const denom = Math.max(1, gp);
    return {
      rings, fmvps, smvps, matchMvps, natCaps, gp, pts, reb, ast, stl, blk,
      ppg: (pts / denom).toFixed(1), rpg: (reb / denom).toFixed(1), apg: (ast / denom).toFixed(1),
      spg: (stl / denom).toFixed(1), bpg: (blk / denom).toFixed(1),
      curOvr, peakOvr, hofPts, hofTier
    };
  }

  let currentPosterTheme = "dark_gold";
  const _posterArtCache = {};

  function _drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function _drawPosterRadar(ctx, cx, cy, R, values, labels, isDark) {
    const n = values.length;
    for (let ring = 1; ring <= 4; ring++) {
      const rr = (R * ring) / 4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = isDark ? "rgba(250,204,21,0.18)" : "rgba(21,19,17,0.15)";
      ctx.lineWidth = ring === 4 ? 2.2 : 1.2;
      ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
      ctx.strokeStyle = isDark ? "rgba(255,255,255,0.14)" : "rgba(21,19,17,0.14)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const ratio = Math.max(0.18, Math.min(1, (values[i] - 30) / 69));
      const px = cx + Math.cos(ang) * R * ratio;
      const py = cy + Math.sin(ang) * R * ratio;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const gFill = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
    if (isDark) {
      gFill.addColorStop(0, "rgba(250,204,21,0.52)");
      gFill.addColorStop(1, "rgba(220,38,38,0.42)");
    } else {
      gFill.addColorStop(0, "rgba(220,38,38,0.42)");
      gFill.addColorStop(1, "rgba(217,119,6,0.34)");
    }
    ctx.fillStyle = gFill;
    ctx.fill();
    ctx.strokeStyle = isDark ? "#FACC15" : "#C81E1E";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const ratio = Math.max(0.18, Math.min(1, (values[i] - 30) / 69));
      const vx = cx + Math.cos(ang) * R * ratio;
      const vy = cy + Math.sin(ang) * R * ratio;
      ctx.beginPath();
      ctx.arc(vx, vy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#FFFBEB" : "#151311";
      ctx.fill();
      ctx.strokeStyle = isDark ? "#FACC15" : "#C81E1E";
      ctx.lineWidth = 2;
      ctx.stroke();

      const lx = cx + Math.cos(ang) * (R + 30);
      const ly = cy + Math.sin(ang) * (R + 24);
      ctx.fillStyle = isDark ? "#FDE68A" : "#151311";
      ctx.font = "900 17px 'Noto Sans TC', sans-serif";
      ctx.fillText(labels[i], lx, ly - 8);
      ctx.fillStyle = isDark ? "#FFFFFF" : "#C81E1E";
      ctx.font = "900 16px 'Noto Sans TC', sans-serif";
      ctx.fillText(String(Math.round(values[i])), lx, ly + 11);
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  function renderCareerPosterCanvas(canvasEl, themeOverride = null) {
    const season = getSeason();
    const db = getDB();
    const canvas = canvasEl || document.getElementById("careerPosterCanvas");
    if (!season || !season.player || !canvas || !canvas.getContext) return false;
    const theme = themeOverride || currentPosterTheme || "dark_gold";
    currentPosterTheme = theme;
    const isDark = theme === "dark_gold";

    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    if (canvas.width !== 900 || canvas.height !== 1440) {
      canvas.width = 900;
      canvas.height = 1440;
    }
    const W = canvas.width, H = canvas.height;
    const p = season.player;
    const s = getCareerSummaryStats(season);
    const uTeam = (season.standings || []).find(t => t.isUserTeam);
    const lgObj = db && db.leagues ? db.leagues.leagues.find(l => l.id === season.leagueId) : null;
    const lgClean = ((lgObj && lgObj.name) || "").replace(/（[^）]*）/g, "").trim();
    const jerseyNum = (typeof p.jerseyNum === "number" ? p.jerseyNum : (typeof p.num === "number" ? p.num : 10));
    const rawPos = String(p.pos || "SG").toLowerCase();
    const posKey = ["pg", "sg", "sf", "pf", "c"].includes(rawPos) ? rawPos : "sg";
    const artUrl = `assets/images/pos_bg_${posKey}.webp?v=20261205v20`;

    let heroImg = _posterArtCache[artUrl];
    if (!heroImg) {
      heroImg = new Image();
      heroImg.crossOrigin = "anonymous";
      heroImg.onload = () => {
        heroImg._loaded = true;
        renderCareerPosterCanvas(canvas, currentPosterTheme);
      };
      heroImg.src = artUrl;
      _posterArtCache[artUrl] = heroImg;
    }

    ctx.clearRect(0, 0, W, H);

    // 1. Backdrop
    if (isDark) {
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.25, 60, W * 0.5, H * 0.5, H * 0.78);
      bgGrad.addColorStop(0, "#231B16");
      bgGrad.addColorStop(0.55, "#141110");
      bgGrad.addColorStop(1, "#090808");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.strokeStyle = "rgba(250,204,21,0.045)";
      ctx.lineWidth = 2;
      for (let d = -H; d < W + H; d += 34) {
        ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + H * 0.45, H); ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = "#F5EFE0";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(21,19,17,0.055)";
      for (let y = 22; y < H; y += 20) {
        for (let x = 22; x < W; x += 20) {
          ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 2. Collector Outer Frame
    if (isDark) {
      const goldGrad = ctx.createLinearGradient(0, 0, W, H);
      goldGrad.addColorStop(0, "#FDE68A");
      goldGrad.addColorStop(0.35, "#D97706");
      goldGrad.addColorStop(0.7, "#FACC15");
      goldGrad.addColorStop(1, "#92400E");
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 8;
      _drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 20);
      ctx.stroke();
      ctx.strokeStyle = "rgba(250,204,21,0.32)";
      ctx.lineWidth = 2;
      _drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 14);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#151311";
      ctx.lineWidth = 10;
      ctx.strokeRect(22, 22, W - 44, H - 44);
      ctx.strokeStyle = "#C81E1E";
      ctx.lineWidth = 3.5;
      ctx.strokeRect(36, 36, W - 72, H - 72);
    }

    // 3. Top Editorial Masthead
    const headY = 50;
    ctx.fillStyle = isDark ? "#FACC15" : "#C81E1E";
    ctx.font = "900 22px 'Noto Sans TC', sans-serif";
    ctx.fillText(isDark ? "★  籃球時光  ·  LEGEND COLLECTOR EDITION" : "週刊・籃球時光  SPECIAL ISSUE", 56, headY + 26);

    ctx.textAlign = "right";
    ctx.fillStyle = isDark ? "rgba(253,230,138,0.85)" : "#151311";
    ctx.font = "900 20px 'Noto Sans TC', sans-serif";
    ctx.fillText(season.retired ? "HALL OF FAME · 退役典藏" : `V2.5 · 第 ${season.careerYear} 季紀念版`, W - 56, headY + 26);
    ctx.textAlign = "left";

    // 4. Hero Artwork Stage (y: 94..518)
    const hx = 52, hy = 94, hw = W - 104, hh = 424;
    ctx.save();
    _drawRoundedRect(ctx, hx, hy, hw, hh, isDark ? 16 : 6);
    ctx.clip();

    const hBg = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
    hBg.addColorStop(0, isDark ? "#1C1412" : "#221614");
    hBg.addColorStop(1, isDark ? "#3B1111" : "#991B1B");
    ctx.fillStyle = hBg;
    ctx.fillRect(hx, hy, hw, hh);

    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      const ir = heroImg.naturalWidth / heroImg.naturalHeight;
      const br = hw / hh;
      let dw = hw, dh = hh, dx = hx, dy = hy;
      if (ir > br) { dh = hh; dw = hh * ir; dx = hx - (dw - hw) * 0.5; }
      else { dw = hw; dh = hw / ir; dy = hy - (dh - hh) * 0.25; }
      ctx.globalAlpha = isDark ? 0.72 : 0.78;
      ctx.drawImage(heroImg, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    const vig = ctx.createLinearGradient(hx, hy, hx, hy + hh);
    vig.addColorStop(0, "rgba(12,10,9,0.22)");
    vig.addColorStop(0.45, "rgba(12,10,9,0.34)");
    vig.addColorStop(0.82, "rgba(12,10,9,0.86)");
    vig.addColorStop(1, "rgba(12,10,9,0.96)");
    ctx.fillStyle = vig;
    ctx.fillRect(hx, hy, hw, hh);

    ctx.fillStyle = "#C81E1E";
    ctx.fillRect(hx, hy + hh - 8, hw, 8);

    ctx.fillStyle = "rgba(250,204,21,0.14)";
    ctx.font = "900 220px 'Noto Sans TC', sans-serif";
    ctx.fillText(`#${jerseyNum}`, hx + 20, hy + 225);

    // Top-Right Peak OVR Metallic Shield
    const sx = hx + hw - 178, sy = hy + 22, sw = 154, sh = 132;
    const shGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    shGrad.addColorStop(0, "#FEF08A");
    shGrad.addColorStop(0.5, "#F59E0B");
    shGrad.addColorStop(1, "#B45309");
    _drawRoundedRect(ctx, sx, sy, sw, sh, 14);
    ctx.fillStyle = shGrad;
    ctx.fill();
    ctx.strokeStyle = "#151311";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#151311";
    ctx.textAlign = "center";
    ctx.font = "900 18px 'Noto Sans TC', sans-serif";
    ctx.fillText("PEAK OVR", sx + sw / 2, sy + 30);
    ctx.font = "900 68px 'Noto Sans TC', sans-serif";
    ctx.fillText(String(s.peakOvr), sx + sw / 2, sy + 96);
    ctx.font = "900 15px 'Noto Sans TC', sans-serif";
    ctx.fillText(`上限 ${p.cap || 95}`, sx + sw / 2, sy + 120);
    ctx.textAlign = "left";

    _drawRoundedRect(ctx, hx + 26, hy + 252, 74, 38, 6);
    ctx.fillStyle = "#C81E1E";
    ctx.fill();
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "900 22px 'Noto Sans TC', sans-serif";
    ctx.fillText(p.pos || "SG", hx + 63, hy + 278);
    ctx.textAlign = "left";

    ctx.fillStyle = "#FDE68A";
    ctx.font = "900 22px 'Noto Sans TC', sans-serif";
    ctx.fillText(`#${jerseyNum}  ·  ${p.heightCm || 185}cm  ·  ${p.age} 歲  ·  第 ${season.careerYear} 季`, hx + 114, hy + 278);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 64px 'Noto Sans TC', sans-serif";
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 10;
    ctx.fillText(String(p.name || "主角").slice(0, 10), hx + 26, hy + 356);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#E7E5E4";
    ctx.font = "800 23px 'Noto Sans TC', sans-serif";
    ctx.fillText(`${uTeam ? uTeam.name : "校隊"}  ｜  ${lgClean || "籃球聯賽"}`, hx + 26, hy + 398);

    ctx.restore();

    _drawRoundedRect(ctx, hx, hy, hw, hh, isDark ? 16 : 6);
    ctx.strokeStyle = isDark ? "#FACC15" : "#151311";
    ctx.lineWidth = isDark ? 3 : 5;
    ctx.stroke();

    // 5. HOF Tier Progress Bar Ribbon (y: 538..606)
    const ry = 538, rh = 68;
    _drawRoundedRect(ctx, 52, ry, W - 104, rh, 10);
    ctx.fillStyle = isDark ? "rgba(250,204,21,0.12)" : "#151311";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(250,204,21,0.55)" : "#151311";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#FACC15";
    ctx.font = "900 26px 'Noto Sans TC', sans-serif";
    ctx.fillText(s.hofTier, 74, ry + 43);

    const barX = W - 340, barY = ry + 34, barW = 262, barH = 14;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    _drawRoundedRect(ctx, barX, barY, barW, barH, 7);
    ctx.fill();
    const fillW = Math.max(12, Math.round((barW * Math.min(100, s.hofPts)) / 100));
    const bGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    bGrad.addColorStop(0, "#DC2626");
    bGrad.addColorStop(1, "#FACC15");
    ctx.fillStyle = bGrad;
    _drawRoundedRect(ctx, barX, barY, fillW, barH, 7);
    ctx.fill();

    ctx.fillStyle = "#FFFDF7";
    ctx.textAlign = "right";
    ctx.font = "900 18px 'Noto Sans TC', sans-serif";
    ctx.fillText(`名人堂指數 ${s.hofPts}%`, W - 78, ry + 26);
    ctx.textAlign = "left";

    // 6. Middle Split Showcase: Left = 6-Axis Radar Chart | Right = 2x2 Foil Trophy Grid
    const my = 630, mh = 354;
    const leftW = 412, rightX = 52 + leftW + 18, rightW = W - 104 - leftW - 18;

    _drawRoundedRect(ctx, 52, my, leftW, mh, 12);
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.045)" : "#FFFDF7";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(250,204,21,0.32)" : "#151311";
    ctx.lineWidth = isDark ? 2 : 3.5;
    ctx.stroke();

    ctx.fillStyle = isDark ? "#FDE68A" : "#151311";
    ctx.font = "900 20px 'Noto Sans TC', sans-serif";
    ctx.fillText("◈ 六維戰力雷達", 74, my + 34);

    const st = p.stats || {};
    const rVals = [
      ((st.threePt || 65) + (st.midRange || 65)) / 2,
      (st.inside || 65),
      (st.playmaking || 65),
      ((st.perimDef || 65) + (st.intDef || 65) + (st.rebound || 65)) / 3,
      ((st.speed || 65) + (st.vertical || 65) + (st.strength || 65)) / 3,
      ((st.iq || 65) + (st.grit || 65)) / 2
    ];
    _drawPosterRadar(ctx, 52 + leftW / 2, my + 200, 108, rVals, ["投射", "內線", "組織", "防守", "體能", "心智"], isDark);

    const trophies = [
      ["💍", "總冠軍戒", String(s.rings), "#FACC15"],
      ["🔥", "總決賽 FMVP", String(s.fmvps), "#F97316"],
      ["👑", "例行賽 MVP", String(s.smvps), "#F59E0B"],
      ["🏅", "國家隊徵召", String(s.natCaps), "#38BDF8"]
    ];
    const tw = (rightW - 14) / 2, th = (mh - 14) / 2;
    trophies.forEach(([ico, lbl, val, acc], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const tx = rightX + col * (tw + 14);
      const ty = my + row * (th + 14);
      _drawRoundedRect(ctx, tx, ty, tw, th, 12);
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.05)" : "#FFFDF7";
      ctx.fill();
      ctx.strokeStyle = isDark ? "rgba(250,204,21,0.32)" : "#151311";
      ctx.lineWidth = isDark ? 2 : 3.5;
      ctx.stroke();

      ctx.fillStyle = isDark ? acc : "#C81E1E";
      ctx.fillRect(tx + 14, ty + 14, 36, 5);

      ctx.fillStyle = isDark ? "#FFFFFF" : "#C81E1E";
      ctx.font = "900 58px 'Noto Sans TC', sans-serif";
      ctx.fillText(val, tx + 18, ty + 102);

      ctx.fillStyle = isDark ? "#D6D3D1" : "#292524";
      ctx.font = "800 18px 'Noto Sans TC', sans-serif";
      ctx.fillText(`${ico} ${lbl}`, tx + 18, ty + 142);
    });

    // 7. Career Averages Scoreboard Strip
    const sy2 = 1006, sh2 = 160;
    _drawRoundedRect(ctx, 52, sy2, W - 104, sh2, 12);
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.05)" : "#FFFDF7";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(250,204,21,0.35)" : "#151311";
    ctx.lineWidth = isDark ? 2 : 4;
    ctx.stroke();

    ctx.fillStyle = isDark ? "#FDE68A" : "#151311";
    ctx.font = "900 20px 'Noto Sans TC', sans-serif";
    ctx.fillText(`📊 生涯場均數據  ·  共出賽 ${s.gp} 場  ｜  單場 MVP ${s.matchMvps} 次`, 76, sy2 + 36);

    const statCols = [
      ["PPG 得分", s.ppg, `總計 ${s.pts}`],
      ["RPG 籃板", s.rpg, `總計 ${s.reb}`],
      ["APG 助攻", s.apg, `總計 ${s.ast}`],
      ["SPG 抄截", s.spg, `總計 ${s.stl}`],
      ["BPG 封阻", s.bpg, `總計 ${s.blk}`]
    ];
    const scW = (W - 148) / 5;
    statCols.forEach(([lbl, avg, tot], idx) => {
      const cx = 74 + idx * scW + scW / 2;
      ctx.textAlign = "center";
      ctx.fillStyle = isDark ? "#A8A29E" : "#57534E";
      ctx.font = "800 16px 'Noto Sans TC', sans-serif";
      ctx.fillText(lbl, cx, sy2 + 72);
      ctx.fillStyle = isDark ? "#FACC15" : "#C81E1E";
      ctx.font = "900 40px 'Noto Sans TC', sans-serif";
      ctx.fillText(avg, cx, sy2 + 116);
      ctx.fillStyle = isDark ? "#E7E5E4" : "#292524";
      ctx.font = "700 15px 'Noto Sans TC', sans-serif";
      ctx.fillText(tot, cx, sy2 + 144);
    });
    ctx.textAlign = "left";

    // 8. Signature Badges & Career Highlights
    const by2 = 1188, bh2 = 140;
    _drawRoundedRect(ctx, 52, by2, W - 104, bh2, 12);
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.04)" : "#FFFDF7";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(250,204,21,0.28)" : "#151311";
    ctx.lineWidth = isDark ? 2 : 3.5;
    ctx.stroke();

    ctx.fillStyle = isDark ? "#FDE68A" : "#151311";
    ctx.font = "900 20px 'Noto Sans TC', sans-serif";
    ctx.fillText("🏅 招牌絕技與生涯印記", 76, by2 + 34);

    const allSk = (db && db.skills && Array.isArray(db.skills.skills)) ? db.skills.skills : [];
    const skNames = (season.equippedTraits || [])
      .map(id => allSk.find(x => x.id === id))
      .filter(sk => sk && sk.category !== "SYSTEM" && sk.category !== "RED_TRAIT")
      .slice(0, 4)
      .map(sk => sk.name);
    const pillList = skNames.length ? skNames : ["🏀 熱血初心・蓄勢待發"];
    let px = 76;
    const py = by2 + 54;
    pillList.forEach(txt => {
      ctx.font = "900 18px 'Noto Sans TC', sans-serif";
      const tw2 = Math.min(220, ctx.measureText(txt).width + 28);
      if (px + tw2 > W - 70) return;
      _drawRoundedRect(ctx, px, py, tw2, 40, 8);
      ctx.fillStyle = isDark ? "rgba(250,204,21,0.16)" : "#FEF3C7";
      ctx.fill();
      ctx.strokeStyle = isDark ? "#FACC15" : "#B45309";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = isDark ? "#FEF08A" : "#78350F";
      ctx.fillText(txt, px + 14, py + 26);
      px += tw2 + 12;
    });

    const arc = Array.isArray(season.archive) ? season.archive : [];
    const latestArc = arc.length ? arc[0] : null;
    const quoteTxt = latestArc
      ? `代表賽季：第 ${latestArc.year} 季 ${latestArc.teamName}（${latestArc.wl || ""}）· 場均 ${latestArc.ppg}分 ${latestArc.rpg}板 ${latestArc.apg}助`
      : "「從 15 歲高校大賽起步，每一球都寫進屬於你的籃球時光。」";
    ctx.fillStyle = isDark ? "#A8A29E" : "#57534E";
    ctx.font = "700 17px 'Noto Sans TC', sans-serif";
    ctx.fillText(quoteTxt.slice(0, 48), 76, by2 + 122);

    // 9. Collector Footer Stamp
    ctx.fillStyle = isDark ? "#FACC15" : "#151311";
    ctx.font = "900 20px 'Noto Sans TC', sans-serif";
    ctx.fillText("籃球時光  ·  V2.5 名人堂典藏分享海報", 56, H - 56);
    ctx.textAlign = "right";
    ctx.fillStyle = isDark ? "#A8A29E" : "#57534E";
    ctx.font = "800 17px 'Noto Sans TC', sans-serif";
    ctx.fillText(new Date().toISOString().slice(0, 10), W - 56, H - 56);
    ctx.textAlign = "left";
    return true;
  }

  function renderCareerRetroTimeline() {
    const season = getSeason();
    const pane = document.getElementById("careerRetroTimelinePane");
    if (!pane || !season || !season.player) return;
    const arc = Array.isArray(season.archive) ? season.archive : [];
    const nat = Array.isArray(season.nationalTeamHistory) ? season.nationalTeamHistory : [];
    const items = [];
    arc.forEach(a => {
      const badges = [];
      if (a.ring || (a.honor && a.honor.includes("總冠軍"))) badges.push('<span class="tag gold">💍 總冠軍</span>');
      if (a.fmvp) badges.push('<span class="tag gold">🔥 FMVP</span>');
      if (a.seasonMvp) badges.push('<span class="tag gold">👑 例行賽 MVP</span>');
      items.push(`
        <div class="retro-item">
          <div class="retro-year">第 ${a.year} 季</div>
          <div class="retro-body">
            <div style="font-weight:900; font-size:13.5px;">${a.teamName} <span style="font-weight:700; color:var(--ink-soft);">(${a.leagueName})</span></div>
            <div style="font-size:12px; margin-top:3px;">戰績 <strong>${a.wl || "--"}</strong> ｜ 場均 <strong>${a.ppg}</strong> 分 / <strong>${a.rpg}</strong> 板 / <strong>${a.apg}</strong> 助</div>
            ${badges.length ? `<div style="margin-top:5px; display:flex; gap:5px; flex-wrap:wrap;">${badges.join("")}</div>` : ""}
          </div>
        </div>
      `);
    });
    if (!season.retired) {
      const st = season.seasonTotals || { gp: 0, pts: 0, reb: 0, ast: 0 };
      const uTeam = (season.standings || []).find(t => t.isUserTeam);
      const gp = Math.max(1, st.gp || 0);
      items.push(`
        <div class="retro-item current">
          <div class="retro-year">第 ${season.careerYear} 季</div>
          <div class="retro-body">
            <div style="font-weight:900; font-size:13.5px;">${uTeam ? uTeam.name : "本隊"} <span class="tag gold">進行中</span></div>
            <div style="font-size:12px; margin-top:3px;">出賽 ${st.gp || 0} 場 ｜ 場均 <strong>${(st.pts / gp).toFixed(1)}</strong> 分 / <strong>${(st.reb / gp).toFixed(1)}</strong> 板 / <strong>${(st.ast / gp).toFixed(1)}</strong> 助</div>
          </div>
        </div>
      `);
    }
    const natHtml = nat.length
      ? `<div style="margin-top:10px; border:2px solid var(--ink); background:#FEFCE8; padding:8px 10px;">
          <div style="font-weight:900; font-size:12.5px; margin-bottom:4px;">🏅 國家隊國際賽徵召紀錄（共 ${nat.length} 次）</div>
          ${nat.map(n => `<div style="font-size:11.5px; margin-top:2px;">• ${typeof n === "string" ? n : (n.summary || `第 ${n.year} 年 ${n.medal || "代表國家隊出征"}`)}</div>`).join("")}
        </div>`
      : "";
    pane.innerHTML = `<div class="retro-timeline">${items.join("")}</div>${natHtml}`;
  }

  function openCareerRetroModal(tab = "poster") {
    const modal = document.getElementById("careerRetroModal");
    if (!modal) return;
    const posterPane = document.getElementById("careerRetroPosterPane");
    const tlPane = document.getElementById("careerRetroTimelinePane");
    const tabs = document.getElementById("careerRetroTabs");
    if (tabs) tabs.querySelectorAll("[data-crtab]").forEach(b => b.classList.toggle("active", b.dataset.crtab === tab));
    if (posterPane) posterPane.style.display = tab === "poster" ? "block" : "none";
    if (tlPane) tlPane.style.display = tab === "timeline" ? "block" : "none";
    renderCareerPosterCanvas();
    renderCareerRetroTimeline();
    modal.classList.remove("hidden");
  }

  function downloadCareerPosterPng() {
    const canvas = document.getElementById("careerPosterCanvas");
    const season = getSeason();
    if (!canvas || typeof canvas.toDataURL !== "function") return false;
    renderCareerPosterCanvas(canvas);
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    const pname = (season && season.player && season.player.name) ? season.player.name : "BasketballTime";
    a.href = dataUrl;
    a.download = `BasketballTime_${pname}_CareerPoster.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof showToast === "function") showToast("📥 已匯出 PNG 傳奇生涯海報！");
    return true;
  }

  function bindRefactorEvents() {
    const bigCta = document.getElementById("btnTopBigCta");
    if (bigCta) {
      bigCta.addEventListener("click", () => {
        const mode = bigCta.dataset.ctaMode;
        if (mode === "NEW_CAREER") openCareerCreation();
        else if (mode === "NEXT_SEASON") openSeasonAwardsCeremony(() => openSeasonEndCrossroads());
        else requestStartMatchOrSim("PLAY");
      });
    }

    const utilToggle = document.getElementById("btnToggleUtilDrawer");
    if (utilToggle) utilToggle.addEventListener("click", () => {
      if (typeof SoundFX !== "undefined") SoundFX.tap();
      openSettingsModal();
    });

    const benchBtn = document.getElementById("btnToggleBenchRoster");
    if (benchBtn) {
      benchBtn.addEventListener("click", () => {
        rosterExpanded = !rosterExpanded;
        renderRosterCards(computeLeagueBenchmarks());
      });
    }

    // One-Page Hub Drill-Down Modal Launchers
    const drawerBindings = [
      ["btnOpenTrainModal", "🏋️ 本週培育特訓", "每輪 2 點行動力", "drawerSecTrain"],
      ["btnOpenStatsModal", "📊 12 項能力與技能徽章", "附聯盟對比", "drawerSecStats"],
      ["btnOpenRivalModal", "🔥 宿敵檔案與勁敵名單", "現役王牌對決", "drawerSecRival"],
      ["btnOpenLifeLogModal", "📅 人生經歷時間軸", "自動事件紀錄", "drawerSecLifeLog"],
      ["btnOpenCareerModal", "🏛️ 生涯履歷與名人堂", "獎盃、海報與履歷", "drawerSecCareer"],
      ["btnOpenFullSched", "📅 本季完整賽程表", "本季逐場戰果", "drawerSecSched"],
      ["btnOpenStandings", "🏆 本聯賽積分榜", "即時排名", "drawerSecStandings"],
      ["btnOpenLeaders", "📊 賽季各項數據榜", "五大數據領跑", "drawerSecLeaders"],
      ["btnOpenWorldLod", "🌏 海外聯賽動態", "", "drawerSecWorld"],
      ["btnOpenTeamOps", "🧠 教練戰術與陣容異動／補強", "化學反應與輪換", "drawerSecTeamOps"]
    ];
    for (const [btnId, title, badge, secId] of drawerBindings) {
      const el = document.getElementById(btnId);
      if (el) el.addEventListener("click", () => {
        if (secId === "drawerSecLeaders") renderLeagueLeadersTab();
        openSectionModal(title, badge, secId);
      });
    }
    const lTabRow = document.getElementById("leadersTabRow");
    if (lTabRow) {
      lTabRow.addEventListener("click", (e) => {
        const b = e.target.closest("[data-lcat]");
        if (b) renderLeagueLeadersTab(b.dataset.lcat);
      });
    }
    const awardsNextBtn = document.getElementById("btnAwardsContinue");
    if (awardsNextBtn) {
      awardsNextBtn.addEventListener("click", () => {
        document.getElementById("seasonAwardsModal").classList.add("hidden");
        const cb = awardsProceedCb;
        awardsProceedCb = null;
        if (typeof cb === "function") cb();
      });
    }

    const hdClose = document.getElementById("btnCloseHubDetailModal");
    const hdModal = document.getElementById("hubDetailModal");
    if (hdClose && hdModal) {
      hdClose.addEventListener("click", closeSectionModal);
      hdModal.addEventListener("click", (e) => { if (e.target.id === "hubDetailModal") closeSectionModal(); });
    }

    // Live Match Detailed Stats trigger
    const ldsBtn = document.getElementById("btnLiveDetailStats");
    const ldsClose = document.getElementById("btnCloseLiveDetailStats");
    const ldsBoxBtn = document.getElementById("btnLiveOpenFullBox");
    const ldsModal = document.getElementById("liveDetailStatsModal");
    if (ldsBtn) ldsBtn.addEventListener("click", openLiveDetailStats);
    if (ldsClose) ldsClose.addEventListener("click", closeLiveDetailStats);
    if (ldsModal) ldsModal.addEventListener("click", (e) => { if (e.target.id === "liveDetailStatsModal") closeLiveDetailStats(); });
    if (ldsBoxBtn) {
      ldsBoxBtn.addEventListener("click", () => {
        if (ldsModal) ldsModal.classList.add("hidden");
        const match = getMatch();
        if (match && phaseBeforeLiveDetail && match.phase === "PAUSED_MENU") {
          match.phase = sanitizeResumePhase(phaseBeforeLiveDetail);
        }
        phaseBeforeLiveDetail = null;
        openPauseCenter(false);
      });
    }

    // Box Score Full 16-col toggle
    const bsToggleBtn = document.getElementById("btnBsToggleFull");
    if (bsToggleBtn) bsToggleBtn.addEventListener("click", () => toggleBoxScoreFullMode());

    // Tap any stat row in Box Score (outside name link) -> pop out single-player detailed match stats!
    const bsBody = document.getElementById("bsRosterBody");
    if (bsBody) {
      bsBody.addEventListener("click", (e) => {
        if (e.target.closest("[data-player-name]")) return;
        const tr = e.target.closest("tr[data-bs-row-idx]");
        if (!tr) return;
        const match = getMatch();
        const src = (match && match._historyView) ? match._historyView : match;
        if (!src) return;
        const tab = (typeof activePauseTab !== "undefined") ? activePauseTab : "HOME";
        const list = tab === "HOME" ? (src.homeTeam || []) : (src.awayTeam || []);
        const pl = list[Number(tr.dataset.bsRowIdx)];
        if (!pl) return;
        const tName = tab === "HOME" ? src.homeName : src.awayName;
        openPlayerMatchStatsPopup(pl, tName, `${src.homeName} ${src.homeScore} - ${src.awayScore} ${src.awayName}`);
      });
    }

    // Global delegated click for Player Name Link, Roster Card, or Played Schedule Item
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-skill-id]")) return;
      const nameLink = e.target.closest("[data-player-name]");
      if (nameLink) {
        e.stopPropagation();
        openPlayerCardByName(nameLink.dataset.playerName, nameLink.dataset.playerTeam || "");
        return;
      }
      const pastRow = e.target.closest("[data-past-match-idx]");
      if (pastRow) {
        openPastMatchBoxScore(Number(pastRow.dataset.pastMatchIdx));
        return;
      }
      const card = e.target.closest("[data-player-card-name]");
      if (card) openPlayerCardByName(card.dataset.playerCardName, card.dataset.playerCardTeam || "");
    });

    const pdClose = document.getElementById("btnClosePlayerDetail");
    const pdModal = document.getElementById("playerDetailModal");
    if (pdClose && pdModal) {
      pdClose.addEventListener("click", () => pdModal.classList.add("hidden"));
      pdModal.addEventListener("click", (e) => { if (e.target.id === "playerDetailModal") pdModal.classList.add("hidden"); });
    }

    const pmGrid = document.getElementById("pmFocusGrid");
    if (pmGrid) {
      pmGrid.addEventListener("click", (e) => {
        const card = e.target.closest("[data-focus-id]");
        if (!card) return;
        SoundFX.tap();
        selectCoachFocusAndStart(card.dataset.focusId);
      });
    }
    const pmCancel = document.getElementById("btnPmFocusCancel");
    if (pmCancel) pmCancel.addEventListener("click", () => { pendingFocusAction = null; document.getElementById("preMatchFocusModal").classList.add("hidden"); });

    const contBtn = document.getElementById("btnSettleContinue");
    if (contBtn) {
      contBtn.addEventListener("click", () => {
        if (contBtn.disabled) return;
        document.getElementById("unifiedSettlementModal").classList.add("hidden");
        const cb = settlementOnContinue;
        settlementOnContinue = null;
        if (typeof cb === "function") cb();
      });
    }

    const slotWrap = document.getElementById("titleSaveSlots");
    if (slotWrap) {
      slotWrap.addEventListener("click", async (e) => {
        const loadBtn = e.target.closest("[data-slot-load]");
        if (loadBtn) {
          const slotNum = Number(loadBtn.dataset.slotLoad);
          if (typeof window.loadCareerFromSlot === "function") {
            const ok = await window.loadCareerFromSlot(slotNum);
            if (ok) {
              document.getElementById("viewTitle").classList.remove("active");
              document.getElementById("viewHub").classList.add("active");
              switchHubTab("htab-match");
              renderHub();
              const cp = getValidMatchCheckpoint();
              if (cp) restoreMatchFromCheckpoint(cp);
            }
          }
          return;
        }
        const newBtn = e.target.closest("[data-slot-new]");
        if (newBtn) {
          const slotNum = Number(newBtn.dataset.slotNew);
          SaveManager.setActiveSlot(slotNum);
          document.getElementById("viewTitle").classList.remove("active");
          openCareerCreation();
          return;
        }
        const expBtn = e.target.closest("[data-slot-export]");
        if (expBtn) {
          const slotNum = Number(expBtn.dataset.slotExport);
          const jsonStr = await SaveManager.exportSlotJson(slotNum);
          if (!jsonStr) { showToast("此槽位無可匯出的存檔"); return; }
          const blob = new Blob([jsonStr], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = `basketball-time-slot${slotNum}.json`;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast(`📤 已匯出存檔槽 ${slotNum} 備份檔案！`);
          return;
        }
        const delBtn = e.target.closest("[data-slot-delete]");
        if (delBtn) {
          const slotNum = Number(delBtn.dataset.slotDelete);
          if (window.confirm(`確定要清空【存檔槽 ${slotNum}】嗎？此操作無法復原（建議先點擊備份）。`)) {
            await SaveManager.clear(slotNum);
            await renderTitleSaveSlots();
            showToast(`🗑️ 已清空存檔槽 ${slotNum}`);
          }
        }
      });
    }

    const impBtn = document.getElementById("btnTitleImportSave");
    const impInput = document.getElementById("saveImportFileInput");
    if (impBtn && impInput) {
      impBtn.addEventListener("click", () => impInput.click());
      impInput.addEventListener("change", (e) => {
        const f = e.target.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = async () => {
          try {
            const slots = await SaveManager.listSlots();
            const emptySlot = slots.find(s => s.empty);
            const targetSlot = emptySlot ? emptySlot.slot : SaveManager.getActiveSlot();
            if (!emptySlot && !window.confirm(`三個存檔槽皆已使用，將覆寫【存檔槽 ${targetSlot}】，是否繼續？`)) return;
            await SaveManager.importSlotJson(targetSlot, rd.result);
            SaveManager.setActiveSlot(targetSlot);
            await renderTitleSaveSlots();
            showToast(`📥 已成功還原存檔至【存檔槽 ${targetSlot}】！`);
          } catch (err) {
            showToast(`存檔匯入失敗：${err.message}`);
          }
        };
        rd.readAsText(f); e.target.value = "";
      });
    }

    const switchSlotBtn = document.getElementById("btnSwitchSaveSlot");
    if (switchSlotBtn) {
      switchSlotBtn.addEventListener("click", async () => {
        const season = getSeason();
        if (season && season.player) await SaveManager.save(season);
        await showTitleScreen(true);
      });
    }

    const codexOpenBtn = document.getElementById("btnOpenSkillCodex");
    if (codexOpenBtn) codexOpenBtn.addEventListener("click", () => openSkillCodex("unlocks"));
    const codexCloseBtn = document.getElementById("btnCloseSkillCodex");
    if (codexCloseBtn) codexCloseBtn.addEventListener("click", () => { const m = document.getElementById("skillCodexModal"); if (m) m.classList.add("hidden"); });
    const codexTabBar = document.getElementById("codexTabBar");
    if (codexTabBar) {
      codexTabBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-codex-tab]");
        if (b) renderSkillCodexTab(b.dataset.codexTab);
      });
    }
    const pdTabBar = document.getElementById("pdTabBar");
    if (pdTabBar) {
      pdTabBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-pd-tab]");
        if (!b) return;
        switchPlayerDetailTab(b.dataset.pdTab);
        if (typeof SoundFX !== "undefined" && SoundFX.tap) SoundFX.tap();
      });
    }
    const meStatsTabBar = document.getElementById("meStatsTabBar");
    if (meStatsTabBar) {
      meStatsTabBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-mestats-tab]");
        if (!b) return;
        switchMeStatsTab(b.dataset.mestatsTab);
        if (typeof SoundFX !== "undefined" && SoundFX.tap) SoundFX.tap();
      });
    }

    const osrOpenBtn = document.getElementById("btnOpenOffseasonReport");
    if (osrOpenBtn) osrOpenBtn.addEventListener("click", () => openOffseasonReport("myteam"));
    const osrCloseBtn = document.getElementById("btnCloseOffseasonReport");
    const osrConfBtn = document.getElementById("btnConfirmOffseasonReport");
    const closeOsr = () => { const m = document.getElementById("offseasonReportModal"); if (m) m.classList.add("hidden"); };
    if (osrCloseBtn) osrCloseBtn.addEventListener("click", closeOsr);
    if (osrConfBtn) osrConfBtn.addEventListener("click", closeOsr);
    const osrTabBar = document.getElementById("osrTabBar");
    if (osrTabBar) {
      osrTabBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-osr-tab]");
        if (b) renderOffseasonReportTab(b.dataset.osrTab);
      });
    }

    const posGrid = document.getElementById("posPickGrid");
    if (posGrid) {
      posGrid.addEventListener("click", (e) => {
        const card = e.target.closest("[data-pick-pos]");
        if (!card) return;
        selectCreatePos(card.dataset.pickPos, true);
        SoundFX.tap();
      });
    }
    const randNameBtn = document.getElementById("btnRandomPlayerName");
    if (randNameBtn) {
      randNameBtn.addEventListener("click", () => {
        const inp = document.getElementById("inpPlayerName");
        if (!inp) return;
        const pool = ROOKIE_RANDOM_NAMES.filter(n => n !== inp.value.trim());
        inp.value = pool[Math.floor(Math.random() * pool.length)] || ROOKIE_RANDOM_NAMES[0];
        SoundFX.tap();
      });
    }
    const toStep2 = document.getElementById("btnStep1Next");
    if (toStep2) toStep2.addEventListener("click", () => { SoundFX.tap(); setCreateStep(2); });
    const backStep1 = document.getElementById("btnStep2Back");
    if (backStep1) backStep1.addEventListener("click", () => { SoundFX.tap(); setCreateStep(1); });
    const startTutBtn = document.getElementById("btnStartTutorialMatch");
    if (startTutBtn) startTutBtn.addEventListener("click", () => { SoundFX.tap(); launchTutorialMatch(); });
    const skipTutBtn = document.getElementById("btnSkipTutorialMatch");
    if (skipTutBtn) {
      skipTutBtn.addEventListener("click", () => {
        const season = getSeason();
        if (season && season.player) { season.player.tutorialDone = true; SaveManager.save(season); }
        document.getElementById("viewCreate").classList.remove("active");
        document.getElementById("viewHub").classList.add("active");
        switchHubTab("htab-match");
        renderHub();
      });
    }

    // Phase 5: Settings Center, League Records Wall & Career Poster bindings
    const btnOpenSettings = document.getElementById("btnOpenSettings");
    if (btnOpenSettings) btnOpenSettings.addEventListener("click", () => { SoundFX.tap(); openSettingsModal(); });
    const btnCloseSettings = document.getElementById("btnCloseSettings");
    const settingsModal = document.getElementById("settingsModal");
    if (btnCloseSettings) btnCloseSettings.addEventListener("click", closeSettingsModal);
    if (settingsModal) settingsModal.addEventListener("click", (e) => { if (e.target.id === "settingsModal") closeSettingsModal(); });

    const btnSettingSfx = document.getElementById("btnSettingSfx");
    if (btnSettingSfx) btnSettingSfx.addEventListener("click", () => {
      if (!window.GameSettings) return;
      const next = !window.GameSettings.get().sfx;
      window.GameSettings.set({ sfx: next });
      syncSettingsUi();
      if (next) SoundFX.tap();
    });
    const btnSettingBgm = document.getElementById("btnSettingBgm");
    if (btnSettingBgm) btnSettingBgm.addEventListener("click", () => {
      if (!window.GameSettings) return;
      const next = !(window.GameSettings.get().bgm !== false);
      window.GameSettings.set({ bgm: next });
      syncSettingsUi();
      if (typeof SoundFX !== "undefined") SoundFX.tap();
    });
    const btnSettingVib = document.getElementById("btnSettingVib");
    if (btnSettingVib) btnSettingVib.addEventListener("click", () => {
      if (!window.GameSettings) return;
      const next = !window.GameSettings.get().vibration;
      window.GameSettings.set({ vibration: next });
      syncSettingsUi();
      SoundFX.tap();
      if (next && window.Haptics) {
        const ok = window.Haptics.test();
        if (!window.Haptics.isSupported() && typeof showToast === "function") {
          showToast("📳 此瀏覽器不支援硬體震動，比賽仍保留畫面震動特效");
        } else if (ok && typeof showToast === "function") {
          showToast("📳 已開啟震動回饋（若手機無感請確認系統「觸控震動」未關閉）");
        }
      }
    });
    const paceGroup = document.getElementById("settingPaceGroup");
    if (paceGroup) paceGroup.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pace]");
      if (!b || !window.GameSettings) return;
      window.GameSettings.set({ pace: Number(b.dataset.pace) });
      syncSettingsUi();
      SoundFX.tap();
    });
    const btnSettingOpenSaves = document.getElementById("btnSettingOpenSaves");
    if (btnSettingOpenSaves) btnSettingOpenSaves.addEventListener("click", () => {
      closeSettingsModal();
      showTitleScreen(true);
    });
    const btnSettingOpenRetro = document.getElementById("btnSettingOpenRetro");
    if (btnSettingOpenRetro) btnSettingOpenRetro.addEventListener("click", () => {
      closeSettingsModal();
      openCareerRetroModal("poster");
    });

    const openLr = () => { SoundFX.tap(); openLeagueRecordsModal("champions"); };
    const btnLr1 = document.getElementById("btnOpenLeagueRecords");
    const btnLr2 = document.getElementById("btnOpenLeagueRecords2");
    if (btnLr1) btnLr1.addEventListener("click", openLr);
    if (btnLr2) btnLr2.addEventListener("click", () => { closeSectionModal(); openLr(); });
    const btnCloseLr = document.getElementById("btnCloseLeagueRecords");
    const lrModal = document.getElementById("leagueRecordsModal");
    if (btnCloseLr && lrModal) btnCloseLr.addEventListener("click", () => lrModal.classList.add("hidden"));
    if (lrModal) lrModal.addEventListener("click", (e) => { if (e.target.id === "leagueRecordsModal") lrModal.classList.add("hidden"); });
    const lrTabs = document.getElementById("leagueRecordsTabs");
    if (lrTabs) lrTabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lrtab]");
      if (b) { SoundFX.tap(); renderLeagueRecordsModal(b.dataset.lrtab); }
    });

    const btnRetro = document.getElementById("btnOpenCareerRetro");
    if (btnRetro) btnRetro.addEventListener("click", () => { SoundFX.tap(); closeSectionModal(); openCareerRetroModal("poster"); });
    const btnCloseRetro = document.getElementById("btnCloseCareerRetro");
    const retroModal = document.getElementById("careerRetroModal");
    if (btnCloseRetro && retroModal) btnCloseRetro.addEventListener("click", () => retroModal.classList.add("hidden"));
    if (retroModal) retroModal.addEventListener("click", (e) => { if (e.target.id === "careerRetroModal") retroModal.classList.add("hidden"); });
    const posterThemeBar = document.getElementById("posterThemeBar");
    if (posterThemeBar) {
      posterThemeBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-poster-theme]");
        if (!b) return;
        posterThemeBar.querySelectorAll("[data-poster-theme]").forEach(x => x.classList.toggle("active", x === b));
        renderCareerPosterCanvas(document.getElementById("careerPosterCanvas"), b.dataset.posterTheme);
        if (typeof SoundFX !== "undefined" && SoundFX.tap) SoundFX.tap();
      });
    }
    const retroTabs = document.getElementById("careerRetroTabs");
    if (retroTabs) retroTabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-crtab]");
      if (b) { SoundFX.tap(); openCareerRetroModal(b.dataset.crtab); }
    });
    const btnDlPoster = document.getElementById("btnDownloadPosterPng");
    if (btnDlPoster) btnDlPoster.addEventListener("click", () => { SoundFX.tap(); downloadCareerPosterPng(); });
    const btnRefPoster = document.getElementById("btnRefreshPoster");
    if (btnRefPoster) btnRefPoster.addEventListener("click", () => { SoundFX.tap(); renderCareerPosterCanvas(); });
  }


  /* -------------------- v19.10: TRAINING FLOAT FX & MODAL FOCUS LOCK -------------------- */
  function spawnTrainFloatFX(pills) {
    if (!Array.isArray(pills) || !pills.length || !document.body) return;
    let host = document.getElementById("btTrainFloatHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "btTrainFloatHost";
      host.className = "bt-train-float-host";
      document.body.appendChild(host);
    }
    pills.forEach((p, idx) => {
      const el = document.createElement("div");
      el.className = `bt-train-float-pill kind-${p.kind || "up"}`;
      el.textContent = p.text;
      el.style.animationDelay = `${idx * 90}ms`;
      host.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1650 + idx * 90);
    });
  }

  function syncModalBodyLock() {
    const anyOpen = Array.from(document.querySelectorAll(".modal-backdrop, #teamScoutModal")).some(m => {
      if (!m || m.classList.contains("hidden")) return false;
      const cs = typeof getComputedStyle === "function" ? getComputedStyle(m) : null;
      return !cs || (cs.display !== "none" && cs.visibility !== "hidden");
    });
    document.body.classList.toggle("bt-modal-open", anyOpen);
    if (anyOpen) {
      const ae = document.activeElement;
      if (ae && typeof ae.blur === "function" && !ae.closest(".modal-backdrop:not(.hidden), #teamScoutModal:not(.hidden)")) {
        ae.blur();
      }
      const tb = document.getElementById("toastBox");
      if (tb) tb.classList.remove("show");
    }
  }

  if (typeof MutationObserver !== "undefined" && document.body) {
    let _lockRaf = 0;
    const _schedLock = () => {
      if (_lockRaf) return;
      _lockRaf = requestAnimationFrame(() => { _lockRaf = 0; syncModalBodyLock(); });
    };
    const _mObs = new MutationObserver(_schedLock);
    _mObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
    document.addEventListener("click", () => setTimeout(syncModalBodyLock, 40), true);
  }


  return {
    computeLeagueBenchmarks,
    playerNameLinkHtml,
    openPlayerCard,
    spawnTrainFloatFX,
    syncModalBodyLock,
    openPlayerCardByName,
    openSectionModal,
    renderGroupedSkillsHtml,
    playerNameLinkHtml,
    switchPlayerDetailTab,
    switchMeStatsTab,
    closeSectionModal,
    openLiveDetailStats,
    closeLiveDetailStats,
    toggleBoxScoreFullMode,
    openPlayerMatchStatsPopup,
    openPastMatchBoxScore,
    sanitizeResumePhase,
    recordMatchToLeagueTotals,
    recordSimulatedTeamGame,
    renderLeagueLeadersTab,
    openSeasonAwardsCeremony,
    switchHubTab,
    updateTopStickyCTA,
    enhanceHubDisplays,
    render12StatGridWithCompare,
    openPreMatchFocus,
    getActiveCoachFocus,
    evaluateCoachFocusPostMatch,
    capturePreMatchSnapshot,
    takePlayerSnapshot,
    showPostMatchSettlement,
    showTrainingSettlement,
    showEventSettlement,
    showTitleScreen,
    openOffseasonReport,
    openSkillCodex,
    setCreateStep,
    launchTutorialMatch,
    handleTutorialMatchEnd,
    isTutorialActive: () => isTutorialMatch,
    resetTutorialFlag: () => { isTutorialMatch = false; },
    openSettingsModal,
    closeSettingsModal,
    syncSettingsUi,
    openLeagueRecordsModal,
    renderLeagueRecordsModal,
    openCareerRetroModal,
    renderCareerPosterCanvas,
    downloadCareerPosterPng,
    bindRefactorEvents
  };
})();

/* === Stage A.2: Opponent Team Scouting Modal + Player Card Link + Mobile Background Scroll Lock === */
(function () {
  function syncBodyScrollLock() {
    const overlays = document.querySelectorAll(
      ".modal-backdrop, .modal-overlay, .bt-drawer, #teamScoutModal, #playerDetailModal, #playerProfileModal, #boxScoreModal, #eventModal, #settingsModal, #seasonEndModal, #offseasonReportModal, #teamOpsModal, #leagueModModal"
    );
    let anyOpen = false;
    overlays.forEach((el) => {
      if (!el || el.classList.contains("hidden")) return;
      const st = el.style ? el.style.display : "";
      if (st === "none") return;
      if (typeof window.getComputedStyle === "function") {
        const cs = window.getComputedStyle(el);
        if (cs && (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0")) return;
      }
      anyOpen = true;
    });
    document.documentElement.classList.toggle("bt-scroll-locked", anyOpen);
    document.body.classList.toggle("bt-scroll-locked", anyOpen);
  }

  function ensureTeamScoutModal() {
    let modal = document.getElementById("teamScoutModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "teamScoutModal";
    modal.className = "modal-backdrop hidden";
    modal.style.cssText = "position:fixed;inset:0;z-index:103;background:rgba(17,17,17,0.72);align-items:center;justify-content:center;padding:12px;display:none;";
    modal.innerHTML = `
      <div class="modal-card" style="width:100%;max-width:440px;max-height:86vh;display:flex;flex-direction:column;background:var(--paper-card,#FAF7F0);border:3px solid var(--ink,#111);box-shadow:5px 5px 0 var(--ink,#111);overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:var(--ink,#111);color:#FAF7F0;">
          <div id="tsmTitle" style="font-size:15px;font-weight:900;">🏀 球隊球探報告</div>
          <button type="button" id="btnCloseTeamScout" style="background:#C81E1E;color:#FFF;border:2px solid #FFF;padding:4px 12px;font-weight:900;font-size:14px;cursor:pointer;min-width:36px;min-height:32px;">✕</button>
        </div>
        <div id="tsmHeaderKpi" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px 12px;background:var(--paper-dark,#E6DECC);border-bottom:2px solid var(--ink,#111);"></div>
        <div style="padding:6px 12px 2px;font-size:11.5px;font-weight:800;color:#4B5563;">👆 點擊任意球員即可開啟完整個人能力卡</div>
        <div id="tsmRosterList" class="bt-modal-scroll" style="padding:8px 12px 14px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;flex:1;display:flex;flex-direction:column;gap:7px;"></div>
      </div>`;
    document.body.appendChild(modal);
    const close = (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      modal.classList.add("hidden");
      modal.style.display = "none";
      syncBodyScrollLock();
    };
    const closeBtn = modal.querySelector("#btnCloseTeamScout");
    if (closeBtn) closeBtn.addEventListener("click", close);
    modal.addEventListener("click", (ev) => { if (ev.target === modal) close(ev); });
    return modal;
  }

  function closeTeamScoutingModal() {
    const modal = document.getElementById("teamScoutModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.style.display = "none";
    syncBodyScrollLock();
  }

  function openTeamScoutingModal(teamId, teamName) {
    const season = typeof window.Season !== "undefined" ? window.Season : (typeof Season !== "undefined" ? Season : null);
    const db = typeof window.DB !== "undefined" ? window.DB : (typeof DB !== "undefined" ? DB : null);
    if (!season || !db || !db.leagues) return false;
    const lg = db.leagues.leagues.find(l => l.id === season.leagueId) || db.leagues.leagues[0];
    const st = (season.standings || []).find(t => (teamId && t.id === teamId) || (teamName && t.name === teamName));
    if (!st) return false;
    const rawRoster = st.isUserTeam
      ? (season.userRoster || [])
      : (typeof window.getLiveTeamRoster === "function"
          ? window.getLiveTeamRoster(st.id, season.leagueId)
          : ((lg.teams.find(t => t.id === st.id) || {}).roster || []));
    const roster = (typeof window.ensureRosterProfiles === "function") ? window.ensureRosterProfiles(rawRoster) : rawRoster;
    const teamOvr = typeof window.calcTeamStrength === "function" ? window.calcTeamStrength(roster, Boolean(st.isUserTeam)) : (st.ovr || 75);
    const starters = roster.filter(p => p.role === "STARTER");
    const bench = roster.filter(p => p.role !== "STARTER").sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
    const ordered = [...starters, ...bench];
    const avgAll = ordered.length ? Math.round(ordered.reduce((s, p) => s + (p.ovr || 70), 0) / ordered.length) : 70;
    const gp = (st.w || 0) + (st.l || 0);
    const avgPf = gp ? (st.pf / gp).toFixed(1) : "—";
    const avgPa = gp ? (st.pa / gp).toFixed(1) : "—";

    const modal = ensureTeamScoutModal();
    modal.querySelector("#tsmTitle").textContent = `🏀 ${st.name}${st.isUserTeam ? "（我隊）" : ""} · 球探名單`;
    modal.querySelector("#tsmHeaderKpi").innerHTML = `
      <div style="background:#FAF7F0;border:2px solid #111;padding:6px 4px;text-align:center;">
        <div style="font-size:11px;font-weight:800;color:#4B5563;">球隊戰力 OVR</div>
        <div style="font-size:20px;font-weight:900;color:#C81E1E;">${teamOvr}</div>
        <div style="font-size:10.5px;color:#374151;">先發均 ${starters.length ? (starters.reduce((s,p)=>s+(p.ovr||70),0)/starters.length).toFixed(1) : teamOvr}</div>
      </div>
      <div style="background:#FAF7F0;border:2px solid #111;padding:6px 4px;text-align:center;">
        <div style="font-size:11px;font-weight:800;color:#4B5563;">本季戰績</div>
        <div style="font-size:18px;font-weight:900;color:#111;">${st.w || 0}勝 ${st.l || 0}負</div>
        <div style="font-size:10.5px;color:#374151;">得 ${avgPf} / 失 ${avgPa}</div>
      </div>
      <div style="background:#FAF7F0;border:2px solid #111;padding:6px 4px;text-align:center;">
        <div style="font-size:11px;font-weight:800;color:#4B5563;">主帥 / 王牌</div>
        <div style="font-size:12px;font-weight:900;color:#111;margin-top:2px;">${_esc(st.coach || "總教練")}</div>
        <div style="font-size:11px;font-weight:800;color:#92400E;">★ ${_esc(st.ace || "—")}</div>
      </div>`;

    modal.querySelector("#tsmRosterList").innerHTML = ordered.map(pl => {
      const isSt = pl.role === "STARTER";
      const diff = (pl.ovr || 70) - avgAll;
      const diffTxt = diff >= 0 ? `均+${diff}` : `均${diff}`;
      const roleTag = isSt
        ? `<span style="background:#FACC15;border:1.5px solid #111;padding:1px 5px;font-size:11px;font-weight:900;">先發</span>`
        : `<span style="background:#E6DECC;border:1.5px solid #111;padding:1px 5px;font-size:11px;font-weight:800;">替補</span>`;
      return `
        <div class="tsm-player-row" role="button" tabindex="0"
             data-player-name="${_esc(pl.name)}" data-player-team="${_esc(st.name)}"
             data-player-card-name="${_esc(pl.name)}" data-player-card-team="${_esc(st.name)}"
             style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#FFF;border:2px solid ${pl.isUser ? "#C81E1E" : "#111"};cursor:pointer;">
          <div>
            <div style="font-size:14px;font-weight:900;color:#111;">#${pl.num ?? "--"} ${_esc(pl.name)}${pl.isUser ? " ★" : ""} <span style="font-size:11px;color:#C81E1E;">›</span></div>
            <div style="font-size:12px;color:#374151;margin-top:2px;display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              <span style="background:#F3F4F6;border:1px solid #111;padding:0 4px;font-weight:800;">${_esc(pl.pos || "SG")}</span>
              ${roleTag}
              <span>${pl.heightCm || 185}cm · ${pl.age || 17}歲</span>
            </div>
          </div>
          <div style="background:#111;color:#FACC15;padding:4px 9px;text-align:center;min-width:52px;">
            <div style="font-size:16px;font-weight:900;line-height:1.1;">${pl.ovr || 70}</div>
            <div style="font-size:10.5px;color:#E5E7EB;">${diffTxt}</div>
          </div>
        </div>`;
    }).join("");

    // Ensure player profile modal always renders above teamScoutModal
    const ppModal = document.getElementById("playerDetailModal");
    if (ppModal) ppModal.style.setProperty("z-index", "9900", "important");

    modal.classList.remove("hidden");
    modal.style.display = "flex";
    syncBodyScrollLock();
    return true;
  }

  if (typeof window !== "undefined") {
    window.openTeamScoutingModal = openTeamScoutingModal;
    window.closeTeamScoutingModal = closeTeamScoutingModal;
    window.syncBodyScrollLock = syncBodyScrollLock;

    document.addEventListener("click", (ev) => {
      const link = ev.target && typeof ev.target.closest === "function" ? ev.target.closest(".team-scout-link") : null;
      if (!link) return;
      ev.preventDefault();
      ev.stopPropagation();
      openTeamScoutingModal(link.dataset.teamId || "", link.dataset.teamName || "");
    }, true);

    // Stage B.1: True computed overflow-y ancestor detection — allows smooth scrolling inside #playerDetailModal (.modal-sheet) and all modal sheets while blocking background scroll-through!
    document.addEventListener("touchmove", (ev) => {
      if (!document.body.classList.contains("bt-scroll-locked")) return;
      let node = ev.target;
      let canScrollInside = false;
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.nodeType === 1) {
          const isModalBackdrop = node.classList && (node.classList.contains("modal-backdrop") || node.classList.contains("modal-overlay"));
          if (isModalBackdrop) break;
          const cs = typeof window.getComputedStyle === "function" ? window.getComputedStyle(node) : null;
          const oy = cs ? cs.overflowY : "";
          const ox = cs ? cs.overflowX : "";
          const isScrollableY = (oy === "auto" || oy === "scroll" || oy === "overlay");
          const isScrollableX = (ox === "auto" || ox === "scroll" || ox === "overlay");
          if ((isScrollableY && node.scrollHeight > node.clientHeight + 1) || (isScrollableX && node.scrollWidth > node.clientWidth + 1)) {
            canScrollInside = true;
            break;
          }
        }
        node = node.parentElement;
      }
      if (!canScrollInside) {
        ev.preventDefault();
      }
    }, { passive: false });

    // Observe DOM class/style changes on body descendants to keep scroll lock automatically synced for ALL modals/drawers
    if (typeof MutationObserver === "function" && document.body) {
      let lockRaf = null;
      const mo = new MutationObserver(() => {
        if (lockRaf) return;
        lockRaf = requestAnimationFrame(() => {
          lockRaf = null;
          syncBodyScrollLock();
        });
      });
      mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class", "style"] });
    }
  }
})();


/* === Stage C: 0.55s Anti-Misclick Lock on Post-Match Settlement Modal === */
(function () {
  if (typeof window === "undefined" || typeof MutationObserver !== "function") return;
  const settleModal = document.getElementById("unifiedSettlementModal");
  if (!settleModal) return;
  let wasHidden = settleModal.classList.contains("hidden");
  const lockButtons = () => {
    const btns = settleModal.querySelectorAll("button.manga-btn, #btnUnifiedSettleConfirm, #btnCloseUnifiedSettlement");
    btns.forEach((b) => {
      b.classList.add("bt-antimisclick-locked");
      b.disabled = true;
    });
    setTimeout(() => {
      btns.forEach((b) => {
        b.classList.remove("bt-antimisclick-locked");
        b.disabled = false;
      });
    }, 560);
  };
  const mo = new MutationObserver(() => {
    const nowHidden = settleModal.classList.contains("hidden");
    if (wasHidden && !nowHidden) lockButtons();
    wasHidden = nowHidden;
  });
  mo.observe(settleModal, { attributes: true, attributeFilter: ["class"] });
})();

/* ============================================================================
   PHASE 1 (v19.1): Authentic Manga Zero-Scroll 5-Tab Hub, Complete Transition
   Routing (switchHubTab / apReminderModal / openSectionModal), FTUE & GA4
   ============================================================================ */
(function initBasketballTimePhase1() {
  const FTUE_KEY = "bt_v19_p1_ftue_done";
  let currentP1Tab = "home";
  let currentRankSub = "standings";
  let schedPage = -1;
  let rosterSubTab = "starters";
  let ftueStep = 0;
  let initialized = false;

  const track = (ev, params) => {
    if (typeof window.btTrack === "function") window.btTrack(ev, params);
  };

  function gradeOf(v) {
    if (v >= 90) return { g: "S", cls: "tier-s", bar: "elite" };
    if (v >= 80) return { g: "A", cls: "tier-a", bar: "high" };
    if (v >= 70) return { g: "B", cls: "tier-b", bar: "good" };
    if (v >= 60) return { g: "C", cls: "tier-c", bar: "" };
    if (v >= 50) return { g: "D", cls: "tier-d", bar: "" };
    return { g: "E", cls: "tier-e", bar: "" };
  }

  function returnDockedToShelf(secId) {
    const shelf = document.getElementById("hubDrawerShelf");
    const el = document.getElementById(secId);
    if (shelf && el && el.parentElement !== shelf) {
      shelf.appendChild(el);
    }
  }

  function dockSection(secId, hostId) {
    const host = document.getElementById(hostId);
    const el = document.getElementById(secId);
    if (!host || !el) return;
    if (el.parentElement !== host) {
      host.appendChild(el);
    }
  }

  function ensurePhase1Shell() {
    if (initialized) return true;
    const viewHub = document.getElementById("viewHub");
    const hubWrap = viewHub ? viewHub.querySelector(".hub-wrap") : null;
    if (!viewHub || !hubWrap) return false;

    document.body.classList.add("bt-v19-p1");

    // 1. Compact Manga Ink Top Bar
    const topBar = document.createElement("header");
    topBar.id = "btP1TopBar";
    topBar.className = "bt-p1-topbar";
    topBar.innerHTML = `
      <div class="bt-p1-topbar-inner">
        <div class="bt-p1-identity">
          <div class="bt-p1-player-line">
            <span class="bt-p1-num" id="btP1Num">#7</span>
            <span class="bt-p1-name" id="btP1Name">載入中</span>
          </div>
          <div class="bt-p1-sub" id="btP1Sub">賽季載入中</div>
        </div>
        <div class="bt-p1-top-right">
          <button type="button" class="bt-p1-ovr-shield" id="btP1OvrBtn" title="查看完整球探卡">
            <span class="ovr-lbl">OVR</span>
            <span class="ovr-val" id="btP1OvrVal">--</span>
          </button>
          <button type="button" class="bt-p1-icon-btn" id="btP1SaveBtn" aria-label="存檔" title="存檔">💾</button>
          <button type="button" class="bt-p1-icon-btn" id="btP1GearBtn" aria-label="設定與 Mod" title="設定與社群 Mod">⚙️</button>
        </div>
      </div>`;
    viewHub.insertBefore(topBar, viewHub.firstChild);

    // 2. Five In-Page Views inside .hub-wrap
    const viewsHtml = `
      <section id="btP1ViewHome" class="bt-p1-view active" aria-label="主頁">
        <button type="button" id="btP1InjAlertBanner" class="bt-p1-inj-banner" style="display:none;"></button>
        <div class="bt-p1-manga-panel" id="btP1ScoutingPanel">
          <div class="bt-p1-panel-head">
            <span class="bt-p1-panel-title">🔥 能力總覽</span>
            <span class="bt-p1-panel-tag" id="btP1PanelTag">先發主力</span>
          </div>
          <div class="bt-p1-pillar3" id="btP1Pillar3"></div>
          <div class="bt-p1-pillar-hint" id="btP1PillarHint">※ 總評 OVR 含位置權重與技能加成 · 點擊看 12 項球探卡 ›</div>
        </div>
        <div class="bt-p1-next-strip" id="btP1NextStrip"></div>
        <button type="button" class="bt-p1-primary-cta" id="btP1BigCta">🏀 開始下一場比賽</button>
        <div class="bt-p1-home-links-5">
          <button type="button" class="bt-p1-soft-btn" id="btP1QuickStats">📊 能力</button>
          <button type="button" class="bt-p1-soft-btn" id="btP1QuickCodex">📖 技能</button>
          <button type="button" class="bt-p1-soft-btn" id="btP1TrainRival">🔥 宿敵</button>
          <button type="button" class="bt-p1-soft-btn" id="btP1OpenLifeLog">📅 經歷</button>
          <button type="button" class="bt-p1-soft-btn" id="btP1TrainCareer">🏛️ 生涯</button>
        </div>
      </section>

      <section id="btP1ViewTrain" class="bt-p1-view" aria-label="培育">
        <div class="bt-p1-train-status" id="btP1TrainStatus"></div>
        <div id="btP1TrainHost"></div>
      </section>

      <section id="btP1ViewSchedule" class="bt-p1-view" aria-label="賽程">
        <div id="btP1PlayoffHost"></div>
        <div class="bt-p1-manga-panel" id="btP1SchedPanel">
          <div class="bt-p1-panel-head">
            <span class="bt-p1-panel-title" id="btP1SchedTitle">📅 本季賽程</span>
            <div class="bt-p1-pager">
              <button type="button" class="bt-p1-pg-btn" id="btP1SchedPrev">◀</button>
              <span class="bt-p1-pg-lbl" id="btP1SchedPageLbl">1/1</span>
              <button type="button" class="bt-p1-pg-btn" id="btP1SchedNext">▶</button>
            </div>
          </div>
          <div class="bt-p1-sched-list" id="btP1SchedPagedList"></div>
        </div>
      </section>

      <section id="btP1ViewTeams" class="bt-p1-view" aria-label="球隊">
        <div class="bt-p1-home-links">
          <button type="button" class="bt-p1-soft-btn" id="btP1OpenWorld">🌏 海外聯賽</button>
          <button type="button" class="bt-p1-soft-btn" id="btP1OpenOps">🧠 戰術補強</button>
        </div>
        <div id="btP1RoleTrustCard" style="padding:8px 10px; border:2.5px solid #111111; background:#FFFDF7; box-shadow:3px 3px 0 #111111; border-radius:3px; font-size:12px;"></div>
        <div class="bt-p1-manga-panel" id="btP1RosterPanel">
          <div class="bt-p1-panel-head">
            <span class="bt-p1-panel-title" id="btP1TeamHeader">👥 本隊陣容</span>
            <div class="bt-p1-roster-tabs" id="btP1RosterTabs">
              <button type="button" class="bt-p1-rtab active" data-rtab="starters">先發 5 人</button>
              <button type="button" class="bt-p1-rtab" data-rtab="bench">替補</button>
            </div>
          </div>
          <div class="bt-p1-roster-grid2" id="btP1RosterGrid2"></div>
        </div>
      </section>

      <section id="btP1ViewRankings" class="bt-p1-view" aria-label="排行">
        <div class="bt-p1-subtabs" id="btP1RankSubtabs">
          <button type="button" class="bt-p1-subtab active" data-rsub="standings">🏆 積分榜</button>
          <button type="button" class="bt-p1-subtab" data-rsub="leaders">📊 數據榜</button>
          <button type="button" class="bt-p1-subtab" data-rsub="records">🏛️ 紀錄牆</button>
        </div>
        <div id="btP1RankHost"></div>
      </section>`;
    const holder = document.createElement("div");
    holder.id = "btP1ViewsRoot";
    holder.innerHTML = viewsHtml;
    hubWrap.insertBefore(holder, hubWrap.firstChild);

    // 3. Fixed 5-Tab Ink Bottom Navigation Bar
    const nav = document.createElement("nav");
    nav.id = "btBottomNav";
    nav.className = "bt-bottom-nav";
    nav.setAttribute("aria-label", "主要導覽列");
    nav.innerHTML = `
      <div class="bt-bottom-nav-inner">
        <button type="button" class="bt-bnav-btn active" data-p1tab="home"><span class="bnav-ico">🏠</span><span class="bnav-lbl">主頁</span></button>
        <button type="button" class="bt-bnav-btn" data-p1tab="train"><span class="bnav-ico">🏋️</span><span class="bnav-lbl">培育</span><span class="bt-bnav-badge" id="btP1ApDot"></span></button>
        <button type="button" class="bt-bnav-btn" data-p1tab="schedule"><span class="bnav-ico">📅</span><span class="bnav-lbl">賽程</span></button>
        <button type="button" class="bt-bnav-btn" data-p1tab="teams"><span class="bnav-ico">👥</span><span class="bnav-lbl">球隊</span></button>
        <button type="button" class="bt-bnav-btn" data-p1tab="rankings"><span class="bnav-ico">🏆</span><span class="bnav-lbl">排行</span></button>
      </div>`;
    viewHub.appendChild(nav);

    // 4. 3-Step FTUE Coach Banner
    const ftue = document.createElement("div");
    ftue.id = "btFtueBanner";
    ftue.className = "bt-ftue-banner";
    ftue.innerHTML = `
      <div class="bt-ftue-step-tag" id="btFtueStepTag">新手快速引導 · 1 / 3</div>
      <div class="bt-ftue-text" id="btFtueText"></div>
      <div class="bt-ftue-actions">
        <button type="button" class="bt-ftue-skip" id="btFtueSkip">跳過引導</button>
        <button type="button" class="bt-ftue-next" id="btFtueNext">下一步</button>
      </div>`;
    viewHub.appendChild(ftue);

    // Event bindings
    nav.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-p1tab]");
      if (!btn) return;
      if (typeof SoundFX !== "undefined" && SoundFX.tap) SoundFX.tap();
      switchP1Tab(btn.dataset.p1tab);
    });

    document.getElementById("btP1BigCta").addEventListener("click", () => {
      track("bt_match_start", { source: "p1_primary_cta" });
      const orig = document.getElementById("btnTopBigCta");
      if (orig) orig.click();
    });

    document.getElementById("btP1SaveBtn").addEventListener("click", () => {
      const orig = document.getElementById("btnSaveDB");
      if (orig) orig.click();
    });

    document.getElementById("btP1GearBtn").addEventListener("click", () => {
      const orig = document.getElementById("btnToggleUtilDrawer");
      if (orig) orig.click();
    });

    function getCanonicalUserPlayer() {
      if (typeof Season === "undefined" || !Season || !Season.player) return null;
      const p = Season.player;
      const uSlot = Array.isArray(Season.userRoster) ? Season.userRoster.find(x => x && x.isUser) : null;
      const traits = Array.isArray(Season.equippedTraits) ? Season.equippedTraits : [];
      const realOvr = (typeof calcOVR === "function" && p.stats)
        ? calcOVR(p.stats, p.pos || "SG", traits)
        : ((uSlot && typeof uSlot.ovr === "number") ? uSlot.ovr : (typeof p.initialOvr === "number" ? p.initialOvr : 74));
      const realNum = (typeof p.jerseyNum === "number")
        ? p.jerseyNum
        : ((uSlot && typeof uSlot.num === "number") ? uSlot.num : (typeof p.num === "number" ? p.num : "--"));
      const realRole = (uSlot && uSlot.role) ? uSlot.role : (p.role || "STARTER");
      return Object.assign({}, uSlot || {}, p, {
        isUser: true,
        num: realNum,
        ovr: realOvr,
        role: realRole,
        stats: p.stats || {},
        skills: traits,
        heightCm: p.heightCm || (uSlot ? uSlot.heightCm : 185),
        age: p.age || 15
      });
    }

    const openMyScoutCard = () => {
      const realPl = getCanonicalUserPlayer();
      if (realPl && window.BTUI && window.BTUI.openPlayerCard) {
        const userTeam = (Season.standings || []).find(t => t.isUserTeam);
        track("bt_player_card_open", { ovr: realPl.ovr, pos: realPl.pos || "SG" });
        window.BTUI.openPlayerCard(realPl, userTeam ? userTeam.name : "我方球隊");
      }
    };
    document.getElementById("btP1OvrBtn").addEventListener("click", openMyScoutCard);
    const scoutPanel = document.getElementById("btP1ScoutingPanel");
    if (scoutPanel) scoutPanel.addEventListener("click", openMyScoutCard);

    // PHASE 2 (v19.2): Live Match Tactical Card Deck Anti-Misclick Guard + Concise Banner + GA4 Tracking
    const bulletGrid = document.getElementById("bulletCardGrid");
    if (bulletGrid && !bulletGrid.__p2Bound) {
      bulletGrid.addEventListener("click", (e) => {
        const cardBtn = e.target.closest(".action-card");
        if (!cardBtn) return;
        const idx = Number(cardBtn.dataset.cardIdx);
        const card = bulletGrid._cards && bulletGrid._cards[idx];
        track("bt_tactical_card_pick", {
          card_id: card ? card.id : "unknown",
          risk: card ? card.riskLevel : "MID",
          is_zone: Boolean(card && card.isZoneCard)
        });
      }, true);
      if (typeof MutationObserver !== "undefined") {
        const mo = new MutationObserver(() => {
          if (bulletGrid.children.length > 0) {
            // Brief 0.35s anti-misclick guard when new tactical cards appear
            bulletGrid.classList.add("bt-p2-guard");
            setTimeout(() => bulletGrid.classList.remove("bt-p2-guard"), 350);
            // Condense verbose #bulletSub to crisp high-signal matchup status
            const sub = document.getElementById("bulletSub");
            if (sub && sub.textContent && sub.textContent.includes("｜")) {
              const parts = sub.textContent.split("｜").map(s => s.trim());
              sub.textContent = parts.slice(0, 2).join(" · ");
            }
          }
        });
        mo.observe(bulletGrid, { childList: true });
      }
      bulletGrid.__p2Bound = true;
    }

    const clickProxy = (id, targetId) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => {
        const t = document.getElementById(targetId);
        if (t) t.click();
      });
    };
    clickProxy("btP1QuickStats", "btnOpenStatsModal");
    clickProxy("btP1QuickCodex", "btnOpenSkillCodex");
    clickProxy("btP1TrainRival", "btnOpenRivalModal");
    clickProxy("btP1OpenLifeLog", "btnOpenLifeLogModal");
    clickProxy("btP1TrainCareer", "btnOpenCareerModal");
    clickProxy("btP1OpenWorld", "btnOpenWorldLod");
    clickProxy("btP1OpenOps", "btnOpenTeamOps");
    const injBannerBtn = document.getElementById("btP1InjAlertBanner");
    if (injBannerBtn) {
      injBannerBtn.addEventListener("click", () => {
        switchP1Tab("train");
        if (typeof SoundFX !== "undefined" && SoundFX.tap) SoundFX.tap();
      });
    }

    document.getElementById("btP1RankSubtabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-rsub]");
      if (!b) return;
      currentRankSub = b.dataset.rsub;
      document.querySelectorAll("#btP1RankSubtabs .bt-p1-subtab").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.rsub === currentRankSub);
      });
      syncRankingsMount();
    });

    document.getElementById("btP1SchedPrev").addEventListener("click", () => {
      if (schedPage > 0) { schedPage -= 1; renderZeroScrollSchedule(); }
    });
    document.getElementById("btP1SchedNext").addEventListener("click", () => {
      const total = (typeof Season !== "undefined" && Array.isArray(Season.schedule)) ? Season.schedule.length : 0;
      const maxPg = Math.max(0, Math.ceil(total / 6) - 1);
      if (schedPage < maxPg) { schedPage += 1; renderZeroScrollSchedule(); }
    });
    document.getElementById("btP1RosterTabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-rtab]");
      if (!b) return;
      rosterSubTab = b.dataset.rtab;
      document.querySelectorAll("#btP1RosterTabs .bt-p1-rtab").forEach(x => x.classList.toggle("active", x.dataset.rtab === rosterSubTab));
      renderZeroScrollRoster();
    });

    document.getElementById("btFtueSkip").addEventListener("click", () => finishFtue(true));
    document.getElementById("btFtueNext").addEventListener("click", () => {
      if (ftueStep < 2) {
        ftueStep += 1;
        renderFtueStep();
      } else {
        finishFtue(false);
      }
    });

    // CRITICAL FIX: Direct listener on AP Reminder "先去育成" button
    const apGoTrain = document.getElementById("btnApRemGoTrain");
    if (apGoTrain && !apGoTrain.__p1Bound) {
      apGoTrain.addEventListener("click", () => {
        switchP1Tab("train");
      });
      apGoTrain.__p1Bound = true;
    }

    // Track training clicks inside docked training host
    document.getElementById("btP1TrainHost").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn) track("bt_training_click", { label: (btn.textContent || "").trim().slice(0, 24) });
    });

    initCreateRollFloatingModal();
    initialized = true;
    return true;
  }

  function initCreateRollFloatingModal() {
    // v20.13: Scouting Report is rendered directly inline on Step 2 (mobile & desktop)
    // with gacha reveal animation, eliminating the redundant popup modal and stale HTML copy.
    window.BTCreateModal = { open: () => {}, close: () => {} };
  }


  let currentRecSub = "champions";
  function renderInlineRecordsWall() {
    const host = document.getElementById("btP1RankHost");
    if (!host) return;
    let box = document.getElementById("btP1InlineRecords");
    if (!box) {
      box = document.createElement("div");
      box.id = "btP1InlineRecords";
      box.className = "bt-p1-inline-records";
      box.innerHTML = `
        <div class="bt-p1-inline-rec-tabs" id="btP1RecSubTabs">
          <button type="button" class="bt-p1-inline-rec-btn active" data-recsub="champions">🏆 歷屆冠軍與 FMVP</button>
          <button type="button" class="bt-p1-inline-rec-btn" data-recsub="single">🔥 單場最高紀錄</button>
        </div>
        <div id="btP1InlineRecBody"></div>`;
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-recsub]");
        if (!b) return;
        currentRecSub = b.dataset.recsub;
        renderInlineRecordsWall();
      });
    }
    if (box.parentElement !== host) host.appendChild(box);
    box.style.display = "block";
    box.querySelectorAll("[data-recsub]").forEach(b => b.classList.toggle("active", b.dataset.recsub === currentRecSub));
    if (window.BTUI && typeof window.BTUI.renderLeagueRecordsModal === "function") {
      window.BTUI.renderLeagueRecordsModal(currentRecSub);
    }
    const srcBody = document.getElementById("leagueRecordsBody");
    const dstBody = document.getElementById("btP1InlineRecBody");
    if (srcBody && dstBody) dstBody.innerHTML = srcBody.innerHTML;
  }

  function syncRankingsMount() {
    returnDockedToShelf("drawerSecStandings");
    returnDockedToShelf("drawerSecLeaders");
    const inlineRec = document.getElementById("btP1InlineRecords");
    if (inlineRec) inlineRec.style.display = "none";
    if (currentRankSub === "leaders") {
      if (window.BTUI && typeof window.BTUI.renderLeagueLeadersTab === "function") {
        window.BTUI.renderLeagueLeadersTab();
      }
      dockSection("drawerSecLeaders", "btP1RankHost");
    } else if (currentRankSub === "records") {
      renderInlineRecordsWall();
    } else {
      dockSection("drawerSecStandings", "btP1RankHost");
    }
  }

  function renderZeroScrollSchedule() {
    const listEl = document.getElementById("btP1SchedPagedList");
    const lblEl = document.getElementById("btP1SchedPageLbl");
    const titleEl = document.getElementById("btP1SchedTitle");
    if (!listEl || typeof Season === "undefined" || !Array.isArray(Season.schedule)) return;
    const sched = Season.schedule;
    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(sched.length / perPage));
    if (schedPage < 0 || schedPage >= totalPages) {
      schedPage = Math.min(totalPages - 1, Math.floor((Season.currentRoundIdx || 0) / perPage));
    }
    if (lblEl) lblEl.textContent = `${schedPage + 1} / ${totalPages}`;
    if (titleEl) titleEl.textContent = `📅 本季賽程 (${Math.min(Season.currentRoundIdx || 0, sched.length)}/${sched.length})`;
    const prevBtn = document.getElementById("btP1SchedPrev");
    const nextBtn = document.getElementById("btP1SchedNext");
    if (prevBtn) prevBtn.disabled = schedPage <= 0;
    if (nextBtn) nextBtn.disabled = schedPage >= totalPages - 1;

    const start = schedPage * perPage;
    const slice = sched.slice(start, start + perPage);
    listEl.innerHTML = slice.map((g, offset) => {
      const i = start + offset;
      const isCur = !g.played && i === Season.currentRoundIdx;
      const rdTag = g.stage === "PLAYOFF_FINALS" ? "總決賽" : (g.stage === "PLAYOFF_SF" ? "準決賽" : `R${g.round}`);
      const badge = g.played
        ? `<span class="bt-sched-tag ${g.userScore > g.oppScore ? "win" : "loss"}">${g.userScore > g.oppScore ? "勝" : "負"} ${g.userScore}:${g.oppScore}</span>`
        : (isCur ? `<span class="bt-sched-tag cur">下一場</span>` : `<span class="bt-sched-tag">未賽</span>`);
      return `
        <div class="bt-sched-row ${g.played ? "done clickable-match" : (isCur ? "current" : "")}" ${g.played ? `data-past-match-idx="${i}"` : ""}>
          <div class="bt-sched-left">
            <span class="bt-sched-rd">${rdTag}</span>
            <span class="bt-sched-opp">${g.isHome ? "主" : "客"} vs <a href="javascript:void(0)" class="team-scout-link" data-team-id="${_esc(g.oppId || "")}" data-team-name="${_esc(g.oppName)}">${_esc(g.oppName)}</a></span>
          </div>
          ${badge}
        </div>`;
    }).join("");
  }

  function renderZeroScrollRoster() {
    const gridEl = document.getElementById("btP1RosterGrid2");
    const headEl = document.getElementById("btP1TeamHeader");
    if (!gridEl || typeof Season === "undefined" || !Array.isArray(Season.userRoster)) return;
    const userTeam = (Season.standings || []).find(t => t.isUserTeam) || { name: "本隊", ovr: 78 };
    const roster = Season.userRoster;
    const starters = roster.filter(p => p && p.role === "STARTER").slice(0, 5);
    const bench = roster.filter(p => p && p.role !== "STARTER").slice(0, 8);
    const list = rosterSubTab === "bench" ? bench : (starters.length ? starters : roster.slice(0, 5));
    const benchTabBtn = document.querySelector('#btP1RosterTabs [data-rtab="bench"]');
    if (benchTabBtn) benchTabBtn.textContent = `替補 ${bench.length} 人`;
    if (headEl) headEl.textContent = `👥 ${userTeam.name} · OVR ${userTeam.ovr || 78}`;

    gridEl.innerHTML = list.map(pl => {
      const isU = Boolean(pl.isUser);
      const ovr = isU && typeof calcOVR === "function" && Season.player
        ? calcOVR(Season.player.stats, Season.player.pos, Season.equippedTraits || [])
        : (pl.ovr || 72);
      const num = isU && Season.player && typeof Season.player.jerseyNum === "number" ? Season.player.jerseyNum : (pl.num ?? "--");
      const gr = gradeOf(ovr);
      return `
        <button type="button" class="bt-roster-mini-card ${isU ? "is-user" : ""}" data-player-name="${_esc(pl.name)}" data-player-team="${_esc(userTeam.name)}">
          <div class="bt-rmc-top">
            <span class="bt-rmc-pos">${_esc(pl.pos || "SG")}</span>
            <span class="bt-rmc-ovr"><span class="bt-p1-grade ${gr.cls}">${gr.g}</span> ${ovr}</span>
          </div>
          <div class="bt-rmc-name">#${num} ${_esc(pl.name)}${isU ? " ★" : ""}</div>
        </button>`;
    }).join("");
  }

  function switchP1Tab(tab) {
    ensurePhase1Shell();
    const valid = ["home", "train", "schedule", "teams", "rankings"];
    currentP1Tab = valid.includes(tab) ? tab : "home";
    track("bt_hub_tab_view", { tab: currentP1Tab });

    // Close hubDetailModal cleanly if open so docked sections don't collide
    const hdModal = document.getElementById("hubDetailModal");
    if (hdModal && !hdModal.classList.contains("hidden") && window.BTUI && typeof window.BTUI.closeSectionModal === "function") {
      window.BTUI.closeSectionModal();
    }

    document.querySelectorAll("#btBottomNav .bt-bnav-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.p1tab === currentP1Tab);
    });
    const map = {
      home: "btP1ViewHome",
      train: "btP1ViewTrain",
      schedule: "btP1ViewSchedule",
      teams: "btP1ViewTeams",
      rankings: "btP1ViewRankings"
    };
    Object.entries(map).forEach(([k, id]) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", k === currentP1Tab);
    });

    if (currentP1Tab !== "train") returnDockedToShelf("drawerSecTrain");
    if (currentP1Tab !== "schedule") returnDockedToShelf("drawerSecSched");
    if (currentP1Tab !== "rankings") {
      returnDockedToShelf("drawerSecStandings");
      returnDockedToShelf("drawerSecLeaders");
    }

    if (currentP1Tab === "train") {
      dockSection("drawerSecTrain", "btP1TrainHost");
    } else if (currentP1Tab === "schedule") {
      const pb = document.getElementById("playoffBracketBox");
      const pbHost = document.getElementById("btP1PlayoffHost");
      if (pb && pbHost && pb.parentElement !== pbHost) pbHost.appendChild(pb);
      renderZeroScrollSchedule();
    } else if (currentP1Tab === "teams") {
      renderZeroScrollRoster();
    } else if (currentP1Tab === "rankings") {
      syncRankingsMount();
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderPhase1Data() {
    if (!ensurePhase1Shell()) return;
    if (typeof Season === "undefined" || !Season || !Season.player || typeof DB === "undefined" || !DB) return;

    const p = Season.player;
    const stats = p.stats || {};
    const league = (DB.leagues && DB.leagues.leagues || []).find(l => l.id === Season.leagueId) || { name: "聯賽" };
    const userTeam = (Season.standings || []).find(t => t.isUserTeam) || { name: "我方球隊", w: 0, l: 0 };
    const apLeft = typeof p.ap === "number" ? p.ap : 0;
    const stamina = typeof p.condition === "number" ? Math.round(p.condition) : (typeof p.stamina === "number" ? Math.round(p.stamina) : (typeof p.energy === "number" ? Math.round(p.energy) : 100));

    // Top bar identity (strictly using canonical real OVR, jerseyNum & role)
    const uSlot = Array.isArray(Season.userRoster) ? Season.userRoster.find(x => x && x.isUser) : null;
    const traits = Array.isArray(Season.equippedTraits) ? Season.equippedTraits : [];
    const realOvr = (typeof calcOVR === "function" && p.stats)
      ? calcOVR(p.stats, p.pos || "SG", traits)
      : ((uSlot && typeof uSlot.ovr === "number") ? uSlot.ovr : (typeof p.initialOvr === "number" ? p.initialOvr : 74));
    const realJersey = (typeof p.jerseyNum === "number")
      ? p.jerseyNum
      : ((uSlot && typeof uSlot.num === "number") ? uSlot.num : (typeof p.num === "number" ? p.num : "--"));
    const realRole = (uSlot && uSlot.role) ? uSlot.role : (p.role || "STARTER");

    const numEl = document.getElementById("btP1Num");
    const nameEl = document.getElementById("btP1Name");
    const subEl = document.getElementById("btP1Sub");
    const ovrEl = document.getElementById("btP1OvrVal");
    const tagEl = document.getElementById("btP1PanelTag");
    if (numEl) numEl.textContent = `#${realJersey}`;
    if (nameEl) nameEl.textContent = p.name || "主角球員";
    if (subEl) subEl.textContent = `${userTeam.name} · ${p.pos || "SG"} · ${userTeam.w}勝${userTeam.l}負`;
    if (ovrEl) ovrEl.textContent = realOvr;
    const _injLvNow = (typeof window.getInjuryLevel === "function") ? window.getInjuryLevel(p) : (p.injured ? 1 : 0);
    const _condProfNow = (typeof window.getConditionProfile === "function")
      ? window.getConditionProfile(stamina, _injLvNow)
      : { label: _injLvNow > 0 ? "傷勢中" : "狀態良好" };
    if (tagEl) {
      if (_injLvNow >= 3) {
        tagEl.textContent = "🏥 強制休戰";
        tagEl.classList.add("is-injured");
      } else if (_injLvNow > 0) {
        tagEl.textContent = `🩹 ${_condProfNow.label}`;
        tagEl.classList.add("is-injured");
      } else {
        tagEl.textContent = realRole === "STARTER" ? "先發主力" : (realRole === "ACE" ? "球隊王牌" : "替補輪換");
        tagEl.classList.remove("is-injured");
      }
    }
    const injBanner = document.getElementById("btP1InjAlertBanner");
    if (injBanner) {
      if (_injLvNow >= 3) {
        injBanner.style.display = "flex";
        injBanner.className = "bt-p1-inj-banner lvl-3";
        injBanner.innerHTML = `<span>🏥 <strong>嚴重拉傷・強制休戰</strong>（體能 ${stamina}% · 無法上場）</span><span class="inj-go">去理療 ›</span>`;
      } else if (_injLvNow === 2) {
        injBanner.style.display = "flex";
        injBanner.className = "bt-p1-inj-banner lvl-2";
        injBanner.innerHTML = `<span>🚑 <strong>中度扭傷</strong>（命中 -22% · 體能 ${stamina}%）</span><span class="inj-go">去理療 ›</span>`;
      } else if (_injLvNow === 1) {
        injBanner.style.display = "flex";
        injBanner.className = "bt-p1-inj-banner lvl-1";
        injBanner.innerHTML = `<span>🩹 <strong>輕微拉傷</strong>（命中 -13% · 體能 ${stamina}%）</span><span class="inj-go">去理療 ›</span>`;
      } else if (stamina < 35) {
        injBanner.style.display = "flex";
        injBanner.className = "bt-p1-inj-banner lvl-tired";
        injBanner.innerHTML = `<span>🥵 <strong>體能透支警戒</strong>（剩 ${stamina}% · 易拉傷）</span><span class="inj-go">去恢復 ›</span>`;
      } else {
        injBanner.style.display = "none";
      }
    }

    // AP badge on bottom nav
    const apDot = document.getElementById("btP1ApDot");
    if (apDot) {
      apDot.textContent = apLeft;
      apDot.style.display = apLeft > 0 ? "inline-flex" : "none";
    }

    // Clean 3-Pillar Manga Totals (進攻 / 防守 / 體能心智) -> Click opens full 12-stat Player Card
    const pillar3 = document.getElementById("btP1Pillar3");
    if (pillar3) {
      const pillars = [
        { name: "進攻", keys: ["threePt", "midRange", "inside", "playmaking"] },
        { name: "防守", keys: ["perimDef", "intDef", "rebound"] },
        { name: "體能心智", keys: ["speed", "vertical", "strength", "iq", "grit"] }
      ];
      pillar3.innerHTML = pillars.map(pil => {
        const avg = Math.round(pil.keys.reduce((s, k) => s + (stats[k] || 70), 0) / pil.keys.length);
        const gr = gradeOf(avg);
        const pct = Math.max(10, Math.min(100, avg));
        return `
          <div class="bt-p1-pillar-box">
            <span class="bt-p1-pillar-name">${pil.name}</span>
            <div class="bt-p1-pillar-score-row">
              <span class="bt-p1-grade ${gr.cls}">${gr.g}</span>
              <span class="bt-p1-pillar-num">${avg}</span>
            </div>
            <div class="bt-p1-pillar-bar"><div class="bt-p1-bar-fill ${gr.bar}" style="width:${pct}%"></div></div>
          </div>`;
      }).join("");
    }

    // Home Next Match Strip + Primary CTA
    const nextStrip = document.getElementById("btP1NextStrip");
    const bigCta = document.getElementById("btP1BigCta");
    const seasonDone = Season.currentRoundIdx >= (Season.schedule || []).length;
    if (bigCta) {
      bigCta.classList.toggle("gold-mode", Boolean(Season.retired || seasonDone));
      if (Season.retired) bigCta.textContent = "✨ 開啟全新球員生涯";
      else if (seasonDone) bigCta.textContent = "🏆 進入休賽季抉擇";
      else if (_injLvNow >= 3) bigCta.textContent = "🏥 嚴重拉傷休戰中（先理療或快轉代打）";
      else if (_injLvNow > 0) bigCta.textContent = "🩹 負傷出賽抉擇（點擊決定）";
      else bigCta.textContent = "🏀 開始下一場比賽";
    }
    if (nextStrip) {
      if (Season.retired) {
        nextStrip.innerHTML = `<div class="bt-p1-next-stage">名人堂傳奇已謝幕</div><div class="bt-p1-next-vs">生涯共征戰 ${Season.careerYear || 1} 季</div>`;
      } else if (seasonDone) {
        nextStrip.innerHTML = `<div class="bt-p1-next-stage">本季賽事已完結</div><div class="bt-p1-next-vs">${_esc(userTeam.name)} 戰績 ${userTeam.w} 勝 ${userTeam.l} 負</div>`;
      } else {
        const nextG = Season.schedule[Season.currentRoundIdx];
        const oppSt = (Season.standings || []).find(t => t.id === nextG.oppId);
        const oppOvr = oppSt ? (oppSt.ovr || 76) : 76;
        nextStrip.innerHTML = `
          <div class="bt-p1-next-top">
            <span class="bt-p1-next-stage">${_esc(nextG.stageLabel || `例行賽 第 ${nextG.round} 輪`)}</span>
            <button type="button" class="bt-p1-mini-sim" id="btP1SimRoundBtn">⏩ 快轉本輪</button>
          </div>
          <div class="bt-p1-next-vs">${_esc(userTeam.name)} VS ${_esc(nextG.oppName)}</div>
          <div class="bt-p1-next-meta">
            <span>對手 OVR ${oppOvr} · 王牌 ${_esc(nextG.oppAce || "--")}</span>
            <span>${apLeft > 0 ? `可培育 ${apLeft} 次` : "已備戰完畢"}</span>
          </div>`;
        const simBtn = document.getElementById("btP1SimRoundBtn");
        if (simBtn) simBtn.addEventListener("click", () => {
          track("bt_match_start", { source: "p1_sim_round", mode: "SIM" });
          const orig = document.getElementById("btnSimRound");
          if (orig) orig.click();
        });
      }
    }

    // Training Status Header
    const tStatus = document.getElementById("btP1TrainStatus");
    if (tStatus) {
      const pct = Math.max(0, Math.min(100, stamina));
      tStatus.innerHTML = `
        <div class="bt-p1-stamina-wrap">
          <div class="bt-p1-stamina-lbl"><span>目前體力</span><span>${pct} / 100</span></div>
          <div class="bt-p1-stamina-bar"><div class="bt-p1-stamina-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="bt-p1-ap-pill">剩餘 ${apLeft} 行動力</div>`;
    }

    // Keep current tab's docked section mounted cleanly
    if (currentP1Tab === "train") dockSection("drawerSecTrain", "btP1TrainHost");
    else if (currentP1Tab === "schedule") renderZeroScrollSchedule();
    else if (currentP1Tab === "teams") renderZeroScrollRoster();
    else if (currentP1Tab === "rankings") syncRankingsMount();

    maybeStartFtue();
  }

  const FTUE_STEPS = [
    {
      tag: "教練引導 · 1 / 3",
      text: "按這顆紅色主按鈕就能開打！每球命中、籃板與抄截都由你的球員數值即時演算。",
      targetSelector: "#btP1BigCta"
    },
    {
      tag: "教練引導 · 2 / 3",
      text: "賽前可按底部「培育」消耗行動力特訓拉高屬性，數值越強場上勝率越高！",
      targetSelector: '#btBottomNav [data-p1tab="train"]'
    },
    {
      tag: "教練引導 · 3 / 3",
      text: "底部可一鍵切換「賽程、球隊、排行」，右上角齒輪收納設定與社群 Mod。",
      targetSelector: "#btBottomNav"
    }
  ];

  function clearFtueHighlight() {
    document.querySelectorAll(".bt-ftue-highlight").forEach(el => el.classList.remove("bt-ftue-highlight"));
  }

  function renderFtueStep() {
    clearFtueHighlight();
    const banner = document.getElementById("btFtueBanner");
    if (!banner) return;
    const cfg = FTUE_STEPS[ftueStep];
    if (!cfg) return;
    document.getElementById("btFtueStepTag").textContent = cfg.tag;
    document.getElementById("btFtueText").textContent = cfg.text;
    document.getElementById("btFtueNext").textContent = ftueStep === FTUE_STEPS.length - 1 ? "開始體驗" : "下一步";
    /* v19.10: disabled overlapping FTUE banner */
    const target = document.querySelector(cfg.targetSelector);
    if (target) target.classList.add("bt-ftue-highlight");
    track("bt_ftue_step", { step: ftueStep + 1 });
  }

  function finishFtue(skipped) {
    clearFtueHighlight();
    const banner = document.getElementById("btFtueBanner");
    if (banner) banner.classList.remove("show");
    try { localStorage.setItem(FTUE_KEY, "1"); } catch (e) {}
    track(skipped ? "bt_ftue_skip" : "bt_ftue_complete", { step: ftueStep + 1 });
  }

  function maybeStartFtue() {
    const viewHub = document.getElementById("viewHub");
    if (!viewHub || !viewHub.classList.contains("active")) return;
    let done = false;
    try { done = localStorage.getItem(FTUE_KEY) === "1"; } catch (e) {}
    if (done) return;
    const banner = document.getElementById("btFtueBanner");
    if (banner && !banner.classList.contains("show")) {
      ftueStep = 0;
      renderFtueStep();
    }
  }

  // Hook into BTUI.enhanceHubDisplays, BTUI.switchHubTab, and BTUI.closeSectionModal
  function hookHubRefresh() {
    if (window.BTUI && !window.BTUI.__p1Hooked) {
      if (typeof window.BTUI.enhanceHubDisplays === "function") {
        const origEnhance = window.BTUI.enhanceHubDisplays;
        window.BTUI.enhanceHubDisplays = function() {
          const r = origEnhance.apply(this, arguments);
          try { renderPhase1Data(); } catch (e) { console.error("[Phase1]", e); }
          return r;
        };
      }
      // CRITICAL: Route legacy switchHubTab calls (e.g. AP reminder "先去育成" -> htab-me) to Phase 1 tabs!
      if (typeof window.BTUI.switchHubTab === "function") {
        const origSwitch = window.BTUI.switchHubTab;
        window.BTUI.switchHubTab = function(tabId) {
          const r = origSwitch.apply(this, arguments);
          try {
            if (tabId === "htab-me") {
              const retired = (typeof Season !== "undefined" && Season && Season.retired);
              switchP1Tab(retired ? "home" : "train");
            } else if (tabId === "htab-team") {
              switchP1Tab("teams");
            } else if (tabId === "htab-match") {
              switchP1Tab("home");
            }
          } catch (e) { console.error("[Phase1 switchHubTab]", e); }
          return r;
        };
      }
      // Re-dock active tab section whenever a modal closes
      if (typeof window.BTUI.closeSectionModal === "function") {
        const origClose = window.BTUI.closeSectionModal;
        window.BTUI.closeSectionModal = function() {
          const r = origClose.apply(this, arguments);
          try {
            if (currentP1Tab === "train") dockSection("drawerSecTrain", "btP1TrainHost");
            else if (currentP1Tab === "schedule") renderZeroScrollSchedule();
    else if (currentP1Tab === "teams") renderZeroScrollRoster();
            else if (currentP1Tab === "rankings") syncRankingsMount();
          } catch (e) {}
          return r;
        };
      }
      window.BTUI.__p1Hooked = true;
    }
    window.BTPhase1 = { switchTab: switchP1Tab, refresh: renderPhase1Data, finishFtue };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      ensurePhase1Shell();
      hookHubRefresh();
      setTimeout(hookHubRefresh, 200);
    });
  } else {
    ensurePhase1Shell();
    hookHubRefresh();
    setTimeout(hookHubRefresh, 200);
  }
})();


/* ============================================================================
   PHASE 4 (v19.4): Full-Screen Hot-Blooded Manga Cut-In Controller + 3-Mode
   Settings Toggle (完整 / 僅關鍵球 / 關閉) + Mod Portrait Support
   ============================================================================ */
(function initBasketballTimePhase4() {
  const MODE_KEY = "bt_v19_cutin_mode"; // "ALL" | "CLUTCH" | "OFF"
  let cutInTimer = null;

  function getCutInMode() {
    try { return localStorage.getItem(MODE_KEY) || "ALL"; } catch (_) { return "ALL"; }
  }
  function setCutInMode(m) {
    try { localStorage.setItem(MODE_KEY, m); } catch (_) {}
    document.querySelectorAll("#btP4CutInModeGroup [data-cmode]").forEach(b => {
      b.classList.toggle("active", b.dataset.cmode === m);
    });
  }

  function ensureCutInOverlay() {
    let el = document.getElementById("btP4CutInOverlay");
    if (el) return el;
    el = document.createElement("div");
    el.id = "btP4CutInOverlay";
    el.className = "bt-p4-cutin-overlay";
    el.innerHTML = `
      <div class="bt-p4-cutin-stage">
        <img id="btP4CutInImg" class="bt-p4-cutin-art" alt="必殺漫畫特寫" />
        <div id="btP4Kanji" class="bt-p4-kanji">斷!!</div>
        <div class="bt-p4-stat-badge">
          <div id="btP4StatTag" class="bt-p4-stat-tag">冷靜球商</div>
          <div id="btP4StatCheck" class="bt-p4-stat-check">判定 85 vs 74 · 成功！</div>
        </div>
      </div>
      <div class="bt-p4-ticker">
        <div class="bt-p4-ticker-top">
          <span class="bt-p4-pill">🎙️ 實況旁述</span>
          <span class="bt-p4-skip-hint">點擊畫面略過</span>
        </div>
        <div id="btP4CommText" class="bt-p4-comm-text"></div>
      </div>`;
    el.addEventListener("click", hideMangaCutIn);
    document.body.appendChild(el);
    return el;
  }

  function hideMangaCutIn() {
    if (cutInTimer) { clearTimeout(cutInTimer); cutInTimer = null; }
    const el = document.getElementById("btP4CutInOverlay");
    if (el) el.classList.remove("show");
  }

  function triggerMangaCutIn(cfg) {
    const mode = getCutInMode();
    if (mode === "OFF") return;
    if (mode === "CLUTCH" && (!cfg || !cfg.isClutch)) return;
    const el = ensureCutInOverlay();
    const img = document.getElementById("btP4CutInImg");
    const kanji = document.getElementById("btP4Kanji");
    const tag = document.getElementById("btP4StatTag");
    const check = document.getElementById("btP4StatCheck");
    const comm = document.getElementById("btP4CommText");

    if (img && cfg.artUrl) img.src = cfg.artUrl;
    if (kanji) kanji.textContent = cfg.kanji || "燃!!";
    if (tag) tag.textContent = cfg.tag || "關鍵時刻";
    if (check) check.textContent = cfg.statCheck || "數值判定成功！";
    if (comm) comm.textContent = cfg.commentary || "";

    el.classList.add("show");
    if (typeof window.btTrack === "function") {
      window.btTrack("bt_manga_cutin_show", { kanji: cfg.kanji || "", tag: cfg.tag || "" });
    }
    if (cutInTimer) clearTimeout(cutInTimer);
    cutInTimer = setTimeout(hideMangaCutIn, 1280);
  }

  function injectCutInSettingRow() {
    const list = document.querySelector("#settingsModal .settings-list");
    if (!list || document.getElementById("btP4CutInModeGroup")) return;
    const row = document.createElement("div");
    row.className = "setting-row";
    row.style.cssText = "flex-direction:column; align-items:stretch; gap:8px;";
    row.innerHTML = `
      <div>
        <div class="setting-title">💥 熱血漫畫 Cut-In 特寫演出</div>
        <div class="setting-sub">高光抄截、封阻與關鍵球觸發全螢幕漫畫特寫（快轉自動略過）</div>
      </div>
      <div class="pace-seg-group" id="btP4CutInModeGroup">
        <button type="button" class="pace-seg-btn" data-cmode="ALL">完整演出</button>
        <button type="button" class="pace-seg-btn" data-cmode="CLUTCH">僅關鍵球</button>
        <button type="button" class="pace-seg-btn" data-cmode="OFF">關閉</button>
      </div>`;
    list.insertBefore(row, list.firstChild);
    row.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cmode]");
      if (b) setCutInMode(b.dataset.cmode);
    });
    setCutInMode(getCutInMode());
  }

  window.BTPhase4 = { triggerMangaCutIn, hideMangaCutIn, getCutInMode, setCutInMode };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectCutInSettingRow);
  } else {
    injectCutInSettingRow();
  }
})();
