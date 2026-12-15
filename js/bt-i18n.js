/**
 * 籃球時光 (Basketball Time) — Bilingual i18n Engine (zh-Hant / en)
 * Version: v3.3.1
 * Features:
 *  - Instant live toggle (zh-Hant <-> en) with zero page reload & zero save corruption
 *  - WeakMap original-text preservation for 100% lossless restoration to zh-Hant
 *  - MutationObserver + Canvas fillText/strokeText hook for full UI/Match/QTE/Poster coverage
 *  - Auto-detects browser language on first visit (zh* -> zh-Hant, others -> en)
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "bt_lang_v1";

  function safeGet(k) {
    try { return global.localStorage ? global.localStorage.getItem(k) : null; } catch (_) { return null; }
  }
  function safeSet(k, v) {
    try { if (global.localStorage) global.localStorage.setItem(k, v); } catch (_) {}
  }

  function detectInitialLocale() {
    const saved = safeGet(STORAGE_KEY);
    if (saved === "en" || saved === "zh-Hant") return saved;
    try {
      const nav = (navigator.language || navigator.userLanguage || "zh-Hant").toLowerCase();
      return nav.startsWith("zh") ? "zh-Hant" : "en";
    } catch (_) {
      return "zh-Hant";
    }
  }

  let currentLocale = detectInitialLocale();
  const EXACT = {
  "籃球時光": "BASKETBALL TIME",
  "籃球時光 封面": "Basketball Time Cover",
  "從 15 歲高校大賽起步 · 衝擊 6 大聯賽與職業名人堂": "Age 15 High School to Pro Hall of Fame",
  "⚡ 子彈時間": "⚡ Bullet Time",
  "關鍵三選一": "3-Card Clutch",
  "🌍 活體聯賽": "🌍 Living Leagues",
  "跨季換血演進": "Live Seasons",
  "🏛️ 6 大聯賽": "🏛️ 6 Leagues",
  "衝擊名人堂": "Hall of Fame",
  "📥 匯入存檔備份 (.json)": "📥 Import Save (.json)",
  "🏆 經典傳奇盃（8強歷史超巨淘汰賽・全服排行）": "🏆 Classic Legends Cup · Global Rank",
  "🧩 社群聯賽 Mod": "🧩 Community League Mod",
  "原創熱血聯賽（預設）": "Original League Roster (Default)",
  "⬆ 匯入聯賽 Mod (.json)": "⬆ Import Mod (.json)",
  "↺ 還原初始名單": "↺ Default Roster",
  "🏀 繼續生涯": "🏀 Continue Career",
  "🏀 開始遊戲": "🏀 New Career",
  "新手引導": "ROOKIE SETUP",
  "命運重骰：3 / 3": "Fate Rerolls: 3 / 3",
  "① 選位置": "① Position",
  "② 看天賦": "② Talent",
  "③ 打教學賽": "③ Tryout",
  "① 建立 15 歲高一新秀 · 選擇場上位置": "① Create Rookie · Pick Position",
  "步驟 1 / 3": "Step 1 / 3",
  "步驟 2 / 3": "Step 2 / 3",
  "步驟 3 / 3": "Step 3 / 3",
  "球員姓名": "Player Name",
  "新秀主角": "Rookie Star",
  "輸入你的球員名字": "Enter your player name",
  "隨機產生熱血球員姓名": "Generate random player name",
  "🎲 隨機": "🎲 Random",
  "點選你的主打位置（決定初始能力分佈與場上定位）": "Pick your position (sets starting stats & role)",
  "控球後衛 (PG)": "Point Guard (PG)",
  "得分後衛 (SG)": "Shooting Guard (SG)",
  "小前鋒 (SF)": "Small Forward (SF)",
  "大前鋒 (PF)": "Power Forward (PF)",
  "中鋒 (C)": "Center (C)",
  "控球後衛": "Point Guard",
  "得分後衛": "Shooting Guard",
  "小前鋒": "Small Forward",
  "大前鋒": "Power Forward",
  "中鋒": "Center",
  "下一步：看天賦鑑定書 →": "Next: Scout Report →",
  "② 球探天賦鑑定": "② Scout Talent Appraisal",
  "第 3 抽保底 3★+": "3★+ Guaranteed on 3rd Roll",
  "開局模式": "Draft Mode",
  "命運抽卡（70/22/6.5/1.5% · 3次重骰保底3★）": "Fate Roll (3★+ Pity on 3rd)",
  "自訂天賦稀有度": "Custom Talent Tier",
  "自訂出身背景": "Custom Origin",
  "自訂身高天賦": "Custom Height Trait",
  "🎲 重骰命運天賦（剩 3 次）": "🎲 Reroll Talent (3 Left)",
  "← 換位置": "← Change Pos",
  "🏀 確認開局：打教學賽 →": "🏀 Start Tryout →",
  "📋 球探天賦鑑定書": "📋 Scout Talent Report",
  "上限 --": "POT --",
  "③ 新秀入隊教學賽（2 分鐘實戰試訓）": "③ Rookie Tryout Scrimmage (2-Min Demo)",
  "比賽自動推進": "Live 5v5 Simulation",
  "：雙隊 5v5 實時攻防，當張力條儲滿會進入「⚡ 子彈時間」。": ": Teams battle live 5v5; when tension fills, enter \"⚡ Bullet Time\".",
  "子彈時間決策": "Bullet-Time Decision",
  "：在 3 張動作卡中選出最佳出手／傳球／防守策略，高風險高回報。": ": Pick the best play from 3 action cards — high risk, high reward.",
  "時機精準鎖定": "Precision QTE Lock",
  "：在黃金區間點擊螢幕或空白鍵鎖定，連續完美即可覺醒【🔥 ZONE 領域】！": ": Tap screen or press SPACE in the gold zone. Chain Perfects to awaken [🔥 IN THE ZONE]!",
  "🔥 開始 2 分鐘教學賽": "🔥 Play 2-Min Tryout",
  "略過教學賽，直接進入球季大廳": "Skip to Season Hub",
  "💾 存檔": "💾 Save",
  "🏀 開始下一場比賽": "🏀 Next Game",
  "⚙️ 遊戲設定": "⚙️ Game Settings",
  "🧩 社群 Mod 匯入": "🧩 Import Mod",
  "🏀 比賽": "🏀 Game",
  "👤 我": "👤 Me",
  "👥 球隊": "👥 Team",
  "🏀 親自出戰本場": "🏀 Play Game",
  "⏩ 快速模擬本輪": "⏩ Sim Round",
  "🏆 結束本季・邁入新球季": "🏆 Next Season",
  "📅 近期賽程": "📅 Upcoming Schedule",
  "日本全國高校大賽": "National High School Cup",
  "🏆 經典傳奇盃・8 強歷史超巨淘汰賽": "🏆 Classic Legends Cup",
  "帶存檔加入歷史強隊奪冠・全服聯網排行榜": "Join a historic team · Global Rank",
  "📅 查看完整本季賽程表": "📅 Full Schedule",
  "各場比分與單場 MVP": "Scores & Game MVPs",
  "🏆 積分榜": "🏆 Standings",
  "即時排名": "Live Rankings",
  "📊 數據榜": "📊 League Leaders",
  "得分/板/助王": "PTS / REB / AST",
  "🌏 海外聯賽": "🌏 World Leagues",
  "五大戰況": "Global Updates",
  "🏛️ 聯賽歷史紀錄牆": "🏛️ Record Wall",
  "歷屆總冠軍、FMVP 與單場最高紀錄": "Past Champions, FMVPs & Single-Game Records",
  "點擊展開特訓、冰浴恢復與極限特訓判定": "Expand workouts, ice bath recovery & limit-break drills",
  "📊 12 項能力與技能徽章": "📊 Ratings & Badges",
  "12 項能力對比與徽章說明": "Attribute breakdown & badge effects",
  "📖 技能圖鑑・解鎖進度與組合聯動": "📖 Skill Codex & Combos",
  "查看實戰解鎖條件、漫畫故事與 A＋B 隱藏聯動": "Unlock milestones, lore & A+B hidden combos",
  "🔥 宿敵檔案與勁敵名單": "🔥 Rivals & League Aces",
  "本季頭號宿敵、火藥味與各隊現役王牌": "Top rival, heat meter & league aces",
  "📅 人生經歷時間軸": "📅 Career Timeline",
  "場外事件紀錄與成長軌跡": "Off-court events & career milestones",
  "🏛️ 生涯履歷與名人堂殿堂": "🏛️ Career & Hall of Fame",
  "獎盃櫃、成長曲線與存檔": "Trophies, growth curve & saves",
  "📰 休賽季聯盟異動快報": "📰 Offseason Moves",
  "查看全聯賽離隊、焦點新人與新季王牌榜": "Departures, top rookies & new stars",
  "🧠 教練戰術、陣容異動與補強": "🧠 Tactics & Roster",
  "目前戰術：團隊傳導": "Current Scheme: Team Motion",
  "👥 先發 5 人（點卡看能力）": "👥 Starting 5",
  "每打完 1 輪比賽補滿 2 AP": "Refills 2 AP after every game",
  "剩餘行動力：": "AP Left: ",
  "狀態極佳 (100%)": "Peak Condition (100%)",
  "投射特訓": "Shooting Lab",
  "🎯 三分與中投精準度": "🎯 3PT & Mid-Range Accuracy",
  "主升：三分 / 中投 ｜ 消耗狀態": "Focus: 3PT / MID | Uses Energy",
  "終結爆發": "Finishing & Explosiveness",
  "💥 內線終結、彈跳與速度": "💥 Paint Finishing, Vertical & Speed",
  "主升：內線 / 彈跳 / 速度": "Focus: PAINT / VERT / SPD",
  "防守肉搏": "Defense & Strength",
  "🛡️ 外防、護框、籃板與力量": "🛡️ Perim Def, Rim, Reb & Strength",
  "主升：外防 / 護框 / 籃板 / 力量": "Focus: PERIM / RIM / REB / STR",
  "戰術組織": "Playmaking & Film Study",
  "🧠 控球組織與球商覆盤": "🧠 Passing, Handles & Basketball IQ",
  "主升：組織 / 球商 / 意志（低疲勞）": "Focus: PASS / IQ / WILL (Low Fatigue)",
  "醫療恢復": "Medical Recovery",
  "🧊 冰浴理療與傷病康復": "🧊 Ice Bath & Injury Rehab",
  "狀態回復 +28%（傷癒康復 +18% 並解除拉傷）": "Energy +28% (Rehab +18% & clears strain)",
  "商業社交": "Media & Scouting",
  "🤝 球探交流與媒體曝光": "🤝 Scout Meetings & Media Buzz",
  "提升名氣、球探星級與轉會熱度": "Boosts Fame, Scout Rating & Transfer Interest",
  "🔥 極限特訓挑戰": "🔥 Limit-Break Challenge",
  "⚡ 魔鬼特訓：高難縮圈・極低機率覺醒": "⚡ Hell Drill: Tight QTE · Rare Awakening",
  "高速縮環挑戰：成功加屬性（12% 洗紅特／4% 覺醒新技）；失敗意志 +1、狀態 -16": "High-speed ring QTE: Win boosts stats (12% clear flaw / 4% unlock skill); Fail: Will +1, Energy -16",
  "點擊分頁切換能力／技能": "Switch tabs for Attributes / Skills",
  "📊 12 項能力": "📊 12 Attributes",
  "🏅 技能與特質": "🏅 Skills & Traits",
  "📅 場外事件會隨每週訓練完結與比賽推進自動觸發，並完整記錄於此。": "📅 Off-court events trigger automatically each week and are logged here.",
  "🏷️ 主角個人生涯稱號": "🏷️ Career Titles & Nicknames",
  "點擊稱號查看來歷與效果": "Tap a title to view origin & effect",
  "本地存檔已就緒": "Local Save Ready",
  "🎬 生涯回顧與海報": "🎬 Career Recap & Poster",
  "🏛️ 歷史紀錄牆": "🏛️ Record Wall",
  "🗑 重置存檔": "🗑 Reset Save",
  "球季": "Season",
  "聯賽": "League",
  "球隊": "Team",
  "戰績": "Record",
  "出賽": "GP",
  "單場MVP": "Game MVP",
  "榮譽": "Honors",
  "🏆 本聯賽積分榜": "🏆 League Standings",
  "排名": "Rank",
  "勝": "W",
  "負": "L",
  "勝率": "WIN%",
  "勝差": "GB",
  "得/失": "PPG/OPPG",
  "王牌": "Star",
  "得分": "PTS",
  "籃板": "REB",
  "助攻": "AST",
  "抄截": "STL",
  "封阻": "BLK",
  "火鍋": "BLK",
  "失誤": "TOV",
  "犯規": "PF",
  "抄/鍋": "STL+BLK",
  "完美QTE": "Perf QTE",
  "戰術：團隊傳導": "Scheme: Team Motion",
  "⚠️ 【培育】提醒": "⚠️ Training Reminder",
  "本週尚未完成場外訓練！": "You still have unused Training AP!",
  "開賽後本週剩餘的場外行動力將會重置。建議先訓練提升能力或進行冰浴恢復狀態再出賽！": "Unused AP resets after tip-off. Consider training or taking an ice bath first!",
  "取消": "Cancel",
  "🏋️ 先去【培育】": "🏋️ Train First",
  "🏀 照常直接出賽": "🏀 Play Now",
  "⏸ 暫停／數據": "⏸ Pause",
  "⏩ 快速模擬完場": "⏩ Sim End",
  "📊 詳細": "📊 Stats",
  "🎙️ 實況旁述": "🎙️ Live Play-by-Play",
  "雙方先發五虎步入球場，大戰一觸即發！": "Both starting fives take the floor — tip-off is moments away!",
  "⚡ 進攻・持球單打": "⚡ Offense · Isolation",
  "🏀 你持球": "🏀 Ball in Your Hands",
  "🎯 動作判定": "🎯 Action QTE",
  "按 [SPACE] 或點擊鎖定": "Press [SPACE] or Tap to Lock",
  "🔥 鎖定 (SPACE)": "🔥 LOCK (SPACE)",
  "◀ 左路 (A / ←)": "◀ LEFT (A)",
  "▲ 中路 (W / ↑)": "▲ MID (W)",
  "▶ 右路 (D / →)": "▶ RIGHT (D)",
  "⏸ 比賽暫停中": "⏸ Game Paused",
  "我方 (12人)": "Our Team (12)",
  "對手 (12人)": "Opponent (12)",
  "🎙️ 賽事旁述記錄": "🎙️ Play-by-Play Log",
  "📊 展開詳盡 16 欄": "📊 Full 16-Col",
  "💡 點名字看能力 · 點數字看單場詳情": "💡 Tap name for ratings · Tap stats for details",
  "球員": "Player",
  "角色": "Role",
  "ZONE 領域能量": "ZONE Gauge",
  "點擊球場或下方按鈕開始 ▶": "Tap Court or Button to Start ▶",
  "① 起跳": "① JUMP",
  "② 快按收板!": "② TAP TO GRAB!",
  "預備鎖定": "GET READY",
  "🎯 弧線出手": "🎯 Shot Arc",
  "橘球滑到金色最高點": "Wait for ball to hit gold apex",
  "立刻點擊出手！": "Tap to release!",
  "💥 縮圈鎖定": "💥 Ring Lock",
  "白圈縮到與金環重疊": "Align white ring with gold ring",
  "立刻點擊鎖定！": "Tap to lock in!",
  "⚡ 二段縮圈": "⚡ Double Ring",
  "連續抓準金環 2 次": "Hit the gold ring twice in a row",
  "① 起跳 → ② 終結！": "① Lift Off → ② Finish!",
  "💪 雙擊搶板": "💪 Double-Tap Board",
  "對準金環快速連點 2 下": "Double-tap fast on the gold ring",
  "① 起跳 → ② 收板！": "① Jump → ② Secure Board!",
  "🧭 方向判斷": "🧭 Direction Snap",
  "看準金色亮起的方向": "Spot the glowing gold direction",
  "立刻點對應方向鍵！": "Tap the matching lane fast!",
  "💪 極限連打": "💪 Mash Clash",
  "快速狂點螢幕或按鈕": "Tap screen or button rapidly",
  "將能量條推過金線！": "Push the meter past the gold line!",
  "⚡ 雙點鎖定": "⚡ Dual Snap",
  "依序快速點擊 ① → ②": "Tap targets ① → ② in order",
  "重疊金環瞬間鎖定，洗走紅特或解鎖徽章！": "Lock on the gold ring overlap to clear a flaw or unlock a badge!",
  "💥 突破極限！(SPACE)": "💥 BREAK LIMIT! (SPACE)",
  "生涯隨機事件": "Career Event",
  "事件標題": "Event Title",
  "繼續賽季": "Continue Season",
  "🎓 18 歲畢業選秀大會": "🎓 Age 18 Graduation Draft",
  "選擇你的下一個舞台": "Choose Your Next Stage",
  "詳細資訊": "Details",
  "詳細": "Details",
  "關閉": "OFF",
  "更多工具": "More Tools",
  "📊 本場即時詳細數據": "📊 Live Box Score",
  "📋 查看雙方 12 人完整 Box Score": "📋 Full 12-Man Box Score",
  "📖 球員技能圖鑑殿堂": "📖 Player Skill Codex",
  "實戰領悟・技能故事・A＋B 隱藏聯動": "Unlocks · Lore · A+B Hidden Synergies",
  "達成賽場傳奇條件解鎖稀有技能，同時裝備指定組合觸發隱藏加成！": "Hit career milestones to unlock rare skills and equip combos for hidden bonuses!",
  "🔓 實戰解鎖": "🔓 Unlocks",
  "✨ 組合聯動": "✨ Combos",
  "📚 全圖鑑": "📚 All Skills",
  "🩹 賽前傷病臨場抉擇": "🩹 Pre-Game Injury Decision",
  "帶傷硬撐，還是乖乖休養？": "Play through pain or rest up?",
  "隊醫警告你的傷勢尚未痊癒，但全場觀眾與隊友都在等你踏上球場……": "Team doctors advise rest, but the crowd and your teammates are counting on you...",
  "🔥 熱血抉擇・燃燒意志": "🔥 Gut It Out · Pure Willpower",
  "綁上繃帶・硬撐上場！": "Tape It Up & Play!",
  "高風險": "High Risk",
  "啟動": "Activates ",
  "腎上腺素爆發": "Adrenaline Surge",
  "暫時壓下痛楚，關鍵回合觸發": " to mask the pain; clutch moments trigger ",
  "「🩹 帶傷死戰」專屬漫畫特寫與意志判定": "\"🩹 Playing Hurt\" special Cut-In & Willpower check",
  "（成功命中 +18%、名氣與信任大漲）；但賽後額外疲勞 -10%，且有高機率惡化為嚴重拉傷並留下舊患！": " (+18% make rate, huge Fame & Trust boost); but -10% extra energy post-game and high risk of worsening injury!",
  "🧊 理智復健・蓄力長遠": "🧊 Smart Rehab · Long-Term Health",
  "聽從隊醫・乖乖輪休復健": "Listen to Doctors & Rest",
  "保護生涯": "Protect Career",
  "本場由隊友代打模擬，你的": "Teammates sim this game while your ",
  "傷勢降級且狀態大幅回復 +24%": "injury improves & Energy recovers +24%",
  "；場邊觀看錄影帶覆盤穩定提升": "; film study boosts ",
  "球商／意志": "IQ / Willpower",
  "，並有機會（每季至多 1 次）在沉澱中領悟全新技能！": ", with a chance (1x/season) to unlock a new skill!",
  "⬅️ 先返回主畫面安排理療": "⬅️ Back to Hub for Rehab",
  "新球季快報": "New Season Report",
  "休賽季聯盟異動總結": "Offseason League Summary",
  "本隊異動": "Team Moves",
  "各隊補強": "League Signings",
  "焦點新人": "Top Rookies",
  "新季王牌榜": "Top Stars",
  "🏀 進入新球季備戰": "🏀 Enter New Season",
  "📋 賽前更衣室戰術板": "📋 Locker Room Game Plan",
  "親自落場作戰": "Take the Court",
  "教練指令及本場專注（三選一）": "Coach Directive & Game Focus (Pick 1 of 3)",
  "返回主頁": "Back to Hub",
  "年度頒獎典禮": "Annual Awards Ceremony",
  "📊 本季五大數據王": "📊 Season Stat Leaders",
  "🏅 年度最佳一陣 (All-League 1st Team)": "🏅 All-League 1st Team",
  "領取榮譽，進入休賽季抉擇 ▶": "Claim & Enter Offseason ▶",
  "🏆 賽後結算": "🏆 Post-Game Summary",
  "🏆 MVP 時刻": "🏆 MVP Moment",
  "📈 本次 3 項核心變化與進步": "📈 Top 3 Growth Highlights",
  "🎯 下一場目標": "🎯 Next Game Goal",
  "📊 比賽數據": "📊 Game Stats",
  "繼續 ▶": "Continue ▶",
  "🔊 音效": "🔊 SFX",
  "🎵 BGM": "🎵 BGM",
  "📳 震動": "📳 Haptics",
  "開啟": "ON",
  "⚡ 比賽節奏速度": "⚡ Game Pace",
  "標準 1.0x": "Normal 1.0x",
  "明快 1.3x": "Brisk 1.3x",
  "疾走 1.6x": "Turbo 1.6x",
  "💾 存檔與生涯工具": "💾 Save & Career Tools",
  "💾 切換存檔槽": "💾 Switch Slot",
  "✨ 新建生涯": "✨ New Career",
  "🖼️ 傳奇海報": "🖼️ Legend Poster",
  "🎞️ 重播片頭": "🎞️ Replay Intro",
  "🧩 聯賽名單 Mod": "🧩 Roster Mod",
  "⬆ 匯入 Mod": "⬆ Import Mod",
  "↺ 還原名單": "↺ Reset Roster",
  "⬇ 匯出名單": "⬇ Export Roster",
  "🏆 歷屆總冠軍與 FMVP": "🏆 Past Champions & FMVPs",
  "🔥 聯盟單場最高紀錄": "🔥 Single-Game League Records",
  "🎬 生涯傳奇回顧與海報": "🎬 Career Recap & Poster",
  "🖼️ 傳奇分享海報": "🖼️ Shareable Poster",
  "📖 生涯漫畫時間軸": "📖 Manga Timeline",
  "🖤 黑金典藏卡": "🖤 Black-Gold Card",
  "📰 熱血漫畫特刊": "📰 Manga Special",
  "📥 下載高畫質 PNG 傳奇海報": "📥 Download HD Poster",
  "🔄 重繪": "🔄 Redraw",
  "★  籃球時光  ·  LEGEND COLLECTOR EDITION": "★  BASKETBALL TIME  ·  LEGEND COLLECTOR EDITION",
  "週刊・籃球時光  SPECIAL ISSUE": "BASKETBALL TIME WEEKLY · SPECIAL ISSUE",
  "HALL OF FAME · 退役典藏": "HALL OF FAME · RETIRED EDITION",
  "◈ 六維戰力雷達": "◈ 6-AXIS SKILL RADAR",
  "🏅 招牌絕技與生涯印記": "🏅 SIGNATURE SKILLS & HONORS",
  "籃球時光  ·  V2.0 名人堂典藏分享海報": "BASKETBALL TIME  ·  HALL OF FAME COLLECTOR POSTER",
  "全國高校熱血大賽（冬季決戰）": "National High School Championship (Winter Cup)",
  "全美大學三月狂熱聯賽（UCAA）": "UCAA March Madness",
  "泛亞職業籃球超級聯賽（APBL）": "APBL Pan-Asia Pro League",
  "歐洲王者俱樂部聯賽（EBL）": "EBL Euro Elite League",
  "北美職業籃球巔峰聯盟（PBA）": "PBA North America Pro League",
  "世界籃球國家隊冠軍盃（WBC）": "WBC World Basketball Cup",
  "全國高校大賽": "High School Nationals",
  "全美大學聯賽": "UCAA College League",
  "泛亞職業聯賽": "APBL Pro League",
  "歐洲王者聯賽": "Euro Elite League",
  "北美職業巔峰聯盟": "PBA Pro League",
  "世界籃球冠軍盃": "World Basketball Cup",
  "團隊傳導體系": "Team Motion Offense",
  "跑轟三分空間": "Pace & Space 3PT",
  "鐵血防守陣地戰": "Grit & Grind Defense",
  "巨星單打關鍵球": "Iso Star Crunch",
  "團隊傳導": "Team Motion",
  "🏆 經典傳奇盃": "🏆 Classic Legends Cup",
  "真實 5v5 歷史超巨淘汰賽・全服聯網排行": "5v5 All-Time Bracket · Global Rank",
  "🏀 真實球星名": "🏀 Real Legends",
  "🛡️ 架空傳奇名": "🛡️ Fictional Names",
  "⚔️ 參加淘汰賽": "⚔️ Enter Bracket",
  "🌐 全服排行榜": "🌐 Global Rank",
  "1. 選擇參賽存檔角色（任何進度皆可）": "1. Select Career Save",
  "2. 選擇加入的歷史傳奇隊伍（完整 8 人實名輪換）": "2. Choose Historic Team (8-Man Roster)",
  "3. 隊內定位": "3. Team Role",
  "🔥 接管先發": "🔥 Starting Lineup",
  "全額出場時間": "Full Starter Minutes",
  "⚡ 超級第六人": "⚡ Super Sixth Man",
  "積分倍率 +0.05x": "Score Multiplier +0.05x",
  "🏀 8 人全實名輪換＋真實 12 項屬性與專屬招牌技能，直連主遊戲 5v5 引擎": "🏀 Full 8-man authentic rosters with 12-stat profiles & signature skills on the real 5v5 engine",
  "🔥 開打 8 強單敗淘汰賽（3 勝奪冠）": "🔥 Start 8-Team Bracket (3W Title)",
  "待定": "TBD",
  "ROUND 1｜8 強單敗淘汰": "ROUND 1 | Quarterfinals",
  "ROUND 2｜4 強準決賽": "ROUND 2 | Semifinals",
  "FINAL｜經典傳奇總決賽": "FINAL | Legends Championship",
  "8 強淘汰賽": "Quarterfinals",
  "4 強準決賽": "Semifinals",
  "經典總決賽": "Legends Final",
  "總決賽": "Finals",
  "↺ 重新選擇角色與隊伍": "↺ Change Setup",
  "🎉 晉級下一輪！": "🎉 Advanced to Next Round!",
  "💔 止步本輪，雖敗猶榮": "💔 Eliminated — Hard-Fought Run",
  "🏆 查看總決賽結算與上榜": "🏆 Final Recap & Rank",
  "➡️ 返回對陣圖準備下一戰": "➡️ Back to Bracket",
  "🏆 經典傳奇盃總冠軍！": "🏆 Classic Legends Cup Champion!",
  "輸入你的玩家暱稱（顯示於榜單）": "Enter display nickname (shown on leaderboard)",
  "🔒 試玩角色不可登錄排行（請先建生涯存檔）": "🔒 Guest Cannot Rank (Use Career Save)",
  "✅ 已提交本次戰績": "✅ Score Submitted",
  "☁️ 提交戰績上全服排行榜": "☁️ Submit to Leaderboard",
  "⏳ 上傳中...": "⏳ Submitting...",
  "📦 已暫存離線佇列": "📦 Queued Offline",
  "✅ 上榜成功！": "✅ Ranked!",
  "☁️ 重試提交戰績": "☁️ Retry Submit",
  "📋 複製戰報分享": "📋 Copy Recap",
  "🌐 查看榜單": "🌐 Leaderboard",
  "🔁 再打一屆經典傳奇盃": "🔁 Play Again",
  "🏆 全服總榜": "🏆 Global Top",
  "⚡ 下克上榜": "⚡ Giant Killers",
  "👑 各隊王座": "👑 Team Kings",
  "👑 全部 8 隊隊史第一人": "👑 #1 Legend per Team (All 8)",
  "⏳ 讀取排行榜中...": "⏳ Loading leaderboard...",
  "此分類尚無紀錄，快來搶下第一位傳奇王座！": "No entries yet — claim the #1 throne!",
  "傳奇試煉新星": "Legends Trial Prospect",
  "免存檔試玩（僅供體驗，需正式生涯存檔才可登錄全服排行）": "Guest Trial (Demo only — use a Career save to enter Global Rank)",
  "名人堂傳奇": "Hall of Fame Legend",
  "生涯進行中": "Active Career",
  "無名傳奇": "Unnamed Legend",
  "傳奇球員": "Legend Player",
  "已成功刷新全服排行榜紀錄！": "New personal best posted to Global Leaderboard!",
  "已保留你該隊更高的歷史紀錄": "Kept your higher existing record for this team.",
  "賽制版本已更新，請下載最新版參與本季排行": "Ruleset updated — please update to the latest version to rank.",
  "目前離線：已暫存本機，連網後自動同步上榜！": "Offline: saved locally and will auto-sync once online!",
  "網路連線異常：已暫存本機待上傳佇列，稍後自動補傳！": "Network error: queued locally for automatic retry!",
  "📋 已複製戰報文字，可直接貼到 Threads / Discord！": "📋 Recap copied! Ready to paste to X / Threads / Discord!",
  "96 芝加哥公牛": "'96 Chicago Bulls",
  "96 風城血紅王朝": "'96 Windy City Dynasty",
  "三角進攻・窒息外線鎖防": "Triangle Offense · Suffocating Perimeter D",
  "17 金州勇士": "'17 Golden State Warriors",
  "17 灣區海嘯天團": "'17 Bay Area Tsunami",
  "五小死亡陣容・無限三分火力": "Death Lineup · Limitless 3PT Firepower",
  "01 洛杉磯湖人": "'01 Los Angeles Lakers",
  "01 洛城紫金雙煞": "'01 LA Purple-Gold Duo",
  "內線統治・關鍵黑曼巴終結": "Paint Dominance · Clutch Mamba Closer",
  "86 波士頓塞爾提克": "'86 Boston Celtics",
  "86 翠綠三巨頭軍團": "'86 Emerald Big Three",
  "前場三巨頭・極致球商傳切": "Frontcourt Big 3 · High-IQ Ball Movement",
  "13 邁阿密熱火": "'13 Miami Heat",
  "13 烈焰海岸三巨頭": "'13 Heatwave Big Three",
  "閃電反擊・極限體能全場壓迫": "Blitzing Transition · Full-Court Pressure",
  "87 Showtime 湖人": "'87 Showtime Lakers",
  "87 華麗時刻跑轟團": "'87 Showtime Express",
  "華麗快攻・不看人妙傳海嘯": "Fast-Break Magic · No-Look Passing Storm",
  "14 聖安東尼奧馬刺": "'14 San Antonio Spurs",
  "14 銀黑交響樂團": "'14 Silver-Black Symphony",
  "極致團隊傳導・無死角外線雨": "Beautiful Game Passing · Relentless 3PT Rain",
  "04 底特律活塞": "'04 Detroit Pistons",
  "04 鋼鐵引擎五虎": "'04 Motor City Iron Five",
  "歷史級鐵血防守・平民五虎下克上": "All-Time Iron Defense · Five-Star Underdogs",
  "進攻・側翼持球單打": "OFF · Wing Isolation",
  "進攻・無球繞掩護跑位": "OFF · Off-Ball Screen",
  "進攻・快攻反擊 2打1": "OFF · 2-on-1 Fast Break",
  "進攻・遭遇雙人包夾": "OFF · Facing Double Team",
  "進攻・高位擋拆配合": "OFF · High Pick & Roll",
  "進攻・低位錯位背身": "OFF · Post-Up Mismatch",
  "進攻・底線反跑空切": "OFF · Baseline Backdoor Cut",
  "進攻・24秒讀秒拆炸彈": "OFF · Shot-Clock Buzzer",
  "進攻・轉換拖車跟進": "OFF · Transition Trailer",
  "進攻・牛角陣雙掩護": "OFF · Horns Double Screen",
  "進攻・破解全場緊逼": "OFF · Break Full-Court Press",
  "進攻・邊線發球戰術": "OFF · Sideline Out-of-Bounds",
  "防守・單防持球宿敵": "DEF · Lock Up Ball Handler",
  "防守・緊急被快攻退防": "DEF · Transition Stop",
  "防守・無球協防搶板": "DEF · Weakside Help & Glass",
  "防守・換防錯位扛大個": "DEF · Post Switch Battle",
  "防守・應對對手擋拆": "DEF · Defend Pick & Roll",
  "防守・急撲底角射手": "DEF · Corner 3 Closeout",
  "防守・封鎖邊線發球": "DEF · Deny Inbound Pass",
  "防守・關鍵一擊死守": "DEF · Final-Shot Lockdown",
  "後撤步三分": "Step-Back Three",
  "絕命後仰跳投": "Clutch Fadeaway",
  "變向晃倒強攻": "Ankle-Breaker Drive",
  "高弧度騎馬射箭拋投": "High-Arc Runner Floater",
  "假動作點飛博犯規": "Pump-Fake Draw Foul",
  "繞掩護零度角三分": "Off-Screen Corner 3",
  "反跑空切暴扣": "Backdoor Cut Slam",
  "繞樁急停接球中投": "Curl Catch-and-Shoot Mid",
  "衝搶前場板補籃": "Crash O-Board Putback",
  "接球一傳底角助攻": "Touch-Pass Corner Assist",
  "快攻戰斧隔扣": "Fast-Break Tomahawk",
  "追身急停三分": "Transition Pull-Up 3",
  "歐洲步強打造 2+1": "Euro-Step And-One",
  "快攻空接餵球助攻": "Fast-Break Alley-Oop Lob",
  "弧頂拖車接球轟三分": "Trailer Top-of-Key 3",
  "穿透包夾擊地妙傳": "Split-Trap Bounce Pass",
  "跨場長傳底角助攻": "Cross-Court Skip Pass",
  "強行撕裂夾擊上籃": "Split Double-Team Layup",
  "頂住夾擊超遠拔起三分": "Deep 3 Over Double Team",
  "極速變向破全場緊逼": "Speed-Burst Press Break",
  "擋拆口袋擊地餵球": "PnR Pocket Bounce Pass",
  "假掩護反切炸框": "Reject Screen Rim Slam",
  "牛角掩護外彈三分": "Horns Pick-and-Pop 3",
  "高吊禁區空接助攻": "High-Low Alley-Oop Lob",
  "轉身小勾手終結": "Turnaround Baby Hook",
  "背身硬鑿造 2+1": "Bully-Ball Post And-One",
  "低位吸引協防分球": "Post Double Kick-Out",
  "底線反手上籃拉桿": "Baseline Reverse Layup",
  "讀秒打板高難度拋投": "Buzzer Bank Runner",
  "最後一秒塞球籃下助攻": "Last-Second Dump-Off",
  "死亡纏繞干擾": "Lockdown On-Ball Contest",
  "正面鬼手偷球反擊": "On-Ball Rip & Run",
  "站定造進攻犯規": "Stand Firm & Draw Charge",
  "追魂釘板大帽": "Chasedown Pin Block",
  "截斷快攻傳球反擊": "Break-Pass Interception",
  "退防造帶球撞人": "Transition Charge Taken",
  "鐵血卡位制霸防守板": "Iron Box-Out D-Board",
  "協防補位排球大帽": "Help-Side Spike Block",
  "繞前斷球偷球反擊": "Front-Deny Steal & Run",
  "硬擠掩護死貼持球人": "Fight Over Screen Clamp",
  "飛身撲防封眼干擾三分": "Flying Closeout Contest 3",
  "極限起跳扇飛外線三分": "Max-Vert 3PT Swat",
  "識破假投真切斷球": "Read Pump-Fake Strip",
  "窒息緊逼逼出 5 秒違例": "Suffocating 5-Sec Violation",
  "長臂干擾拍走邊線球": "Long-Arm Inbound Deflect",
  "超遠 Logo 三分": "Deep Logo Three",
  "蛇形歐洲步上籃": "Snaking Euro-Step Layup",
  "高弧度拋投終結": "Teardrop Floater Finish",
  "夢幻腳步翻身勾手": "Dream Shake Skyhook",
  "拜佛假動作急停中投": "Hesi Pull-Up Jumper",
  "不看人空接餵餅": "No-Look Alley-Oop",
  "後撤步急停中投": "Step-Back Mid-Range",
  "點飛防守強打 2+1": "Pump-Fake And-One",
  "傳切再兜底角三分": "Relocate Corner Three",
  "擊地穿襠撕裂包夾": "Nutmeg Bounce Split",
  "拉桿反手背扣": "Acrobatic Reverse Dunk",
  "高速轉身甩開全場緊逼": "Spin-Move Press Break",
  "凌空補扣二次進攻": "Putback Tip-Slam",
  "切球精準掏掉突破球": "Clean Drive Strip",
  "繞前斷球封死低位": "Front-Post Entry Deny",
  "垂直起跳高舉雙手護框": "Vertical Wall Rim Contest",
  "死亡纏繞滑步逼迫失誤": "Mirror-Slide Forced TO",
  "弱側協防補位封蓋": "Weakside Help Block",
  "強硬卡位搶下關鍵籃板": "Swim Box-Out Clutch Reb",
  "預判傳球路線直接截斷": "Jump Passing Lane Steal",
  "高速撲防封眼干擾": "High-Speed Hand-in-Face",
  "回縮卡位搶長籃板": "Box-Out Long Rebound",
  "預判底角回傳截斷": "Anticipate Corner Kick Steal",
  "突分底角空檔": "Drive & Kick to Corner",
  "猶豫步急停中投": "Hesi Pull-Up Mid",
  "歐洲步閃躲上籃": "Euro-Step Scoop Layup",
  "蛇形繞掩護拋投": "Snake-Screen Floater",
  "夢幻腳步晃飛勾手": "Dream Shake Hook",
  "低位轉移弱側大空檔": "Post Skip to Weakside",
  "傳切反跑空切籃下": "Give-and-Go Rim Cut",
  "拖車假投真突分球": "Trailer Pump-Fake Dish",
  "發球戰術空中接力": "SLOB Alley-Oop",
  "延誤包夾快速還原": "Hedge & Recover",
  "識破高吊抄截傳球": "Read Lob Pass Steal",
  "垂直起跳高舉護框": "Verticality Rim Wall",
  "弱側協防造進攻犯規": "Weakside Help Charge",
  "碎步撲防封鎖三分視線": "Chop-Step 3PT Closeout",
  "底線夾擊逼迫五秒違例": "Baseline Trap 5-Sec Call",
  "繞前卡位切斷低位供球": "Front-Post Entry Seal",
  "干擾二次起跳護框": "Second-Jump Rim Contest",
  "全力橫移撲防封死底角出手視線，逼出高難度打鐵！": "Sprint out to smother the corner shooter's sightline and force a tough brick!",
  "干擾後迅速沉肩卡位，牢牢鎖死長籃板落點！": "Contest then box out low to lock down the long rebound!",
  "假意撲防實則封鎖回傳路線，鬼手搶斷一條龍快攻！": "Bait the closeout, jump the kickback lane, and race coast-to-coast!",
  "戰斧隔扣": "TOMAHAWK POSTER",
  "擋在籃框前的，連人帶球一起砸進去！": "Anyone in the paint is going straight into the rim with the ball!",
  "零度角三分": "CORNER SNIPER",
  "這個底角，是我練了上萬球的地方！": "Ten thousand reps in this corner — pure net!",
  "超遠死神三分": "LOGO DEADEYE",
  "過了半場，就是我的射程範圍！": "Cross half-court, and I'm already in range!",
  "絕命後仰": "PHANTOM FADEAWAY",
  "再貼緊一點，也摸不到這個出手點！": "Crowd me all you want — you can't touch this release!",
  "低位夢幻步": "DREAM SHAKE",
  "重心被我晃飛了——看這記天勾！": "Got you leaning — watch the skyhook drop!",
  "不看人妙傳": "NO-LOOK MAGIC",
  "你們都盯著我？球早就穿過去了！": "All eyes on me? The ball's already past you!",
  "追魂釘板帽": "CHASEDOWN REJECT",
  "別想輕鬆上籃——給我釘在籃板上！": "No easy layups — pinned straight to the glass!",
  "飛身撲防": "FLYING CLOSEOUT",
  "絕不給你任何一吋舒服的出手空間！": "Not a single inch of breathing room!",
  "鬼手抄截": "THE GLOVE STEAL",
  "你的運球節奏，我早就看穿了！": "I read your dribble rhythm three steps ago!",
  "霸王補扣": "PUTBACK BEAST",
  "籃板球是我的——直接空中補扣！": "My glass — slamming it straight back down!",
  "無我境界": "IN THE ZONE",
  "全場的聲音消失了……現在進入我的領域！": "The arena fades to silence... welcome to my Zone!",
  "無盡體能": "ENDLESS MOTOR",
  "主場沸騰": "HOME COURT ROAR",
  "冰血時刻": "ICE IN VEINS",
  "變向晃倒": "ANKLE BREAKER",
  "高弧拋投": "FLOATER TOUCH",
  "鐵血籃板": "IRON GLASS",
  "造犯技巧": "FOUL CRAFT",
  "戰術司令": "FLOOR GENERAL",
  "極限意志": "PURE GRIT",
  "天賦壓制": "FREAK AURA",
  "手感冰冷": "ICE COLD",
  "犯規危機": "FOUL TROUBLE",
  "體能告急": "EMPTY TANK",
  "失誤危機": "TURNOVER TILT",
  "防守失位": "BLOWN COVERAGE",
  "📏 靈巧小鋼炮": "📏 Nimble Sparkplug",
  "📏 標準黃金體型": "📏 Balanced Frame",
  "📏 長臂高個": "📏 Long-Armed Frame",
  "📏 錯位高塔": "📏 Mismatch Tower",
  "🌟 獨角獸靜態天賦": "🌟 Unicorn Measurables",
  "📏 鋼鐵長臂怪": "📏 Wingspan Freak",
  "🔵 大心臟": "🔵 Big Heart",
  "🔵 微波爐": "🔵 Microwave",
  "🔵 冷靜球商": "🔵 High BBIQ",
  "🔵 鐵肺續航": "🔵 Iron Lungs",
  "🔵 逆境領袖": "🔵 Alpha Dog",
  "🔵 關鍵盜球手": "🔵 Clutch Pickpocket",
  "🔵 快攻箭頭": "🔵 Fast-Break Arrow",
  "🔵 主場之王": "🔵 Home-Court King",
  "🔵 客場消音器": "🔵 Road Silencer",
  "🔵 首節先鋒": "🔵 Fast Starter",
  "🔵 越戰越勇": "🔵 Fourth-Quarter Closer",
  "🔵 犯規製造機": "🔵 Foul Merchant",
  "🔵 團隊黏合劑": "🔵 Glue Guy",
  "🔵 無球鬼魅": "🔵 Off-Ball Ghost",
  "🔵 壓哨殺手": "🔵 Buzzer Assassin",
  "🔵 冰血神經": "🔵 Ice in Veins",
  "🔵 協防指揮塔": "🔵 Help-Defense Anchor",
  "🔵 永動機": "🔵 Perpetual Motor",
  "🔴 神經刀": "🔴 Streaky Shooter",
  "🔴 犯規麻煩": "🔴 Foul Prone",
  "🔴 體能瓶頸": "🔴 Low Stamina",
  "🔴 單打獨鬥": "🔴 Tunnel Vision",
  "🔴 慢熱冰手": "🔴 Slow Starter",
  "🔴 關鍵手軟": "🔴 Clutch Choker",
  "🔴 防守漏勺": "🔴 Defensive Sieve",
  "🔴 玻璃體質": "🔴 Glass Body",
  "🔴 情緒上頭": "🔴 Hot Head",
  "🔴 黃油手": "🔴 Butterfingers",
  "👑 死神三分": "👑 Deadeye Three",
  "🏅 禁區支配者": "🏅 Paint Beast",
  "🏅 外線大鎖": "🏅 Perimeter Lockdown",
  "🏅 中投殺手": "🏅 Mid-Range Maestro",
  "🏅 球場指揮官": "🏅 Floor General",
  "👑 禁區禁飛區": "👑 Rim Eraser",
  "🏅 隔扣狂魔": "🏅 Posterizer",
  "🏅 籃板吸塵機": "🏅 Glass Cleaner",
  "🔥 ZONE 領域覺醒": "🔥 ZONE Awakening",
  "⚡ 極限意志 GRIT": "⚡ Limitless GRIT",
  "👑 超遠射程": "👑 Limitless Range",
  "🏅 腳踝終結者": "🏅 Ankle Breaker",
  "🏅 拋投魔術師": "🏅 Floater Wizard",
  "🏅 歐洲步刺客": "🏅 Euro-Step Assassin",
  "🏅 零度角刺客": "🏅 Corner Specialist",
  "🏅 擋拆大師": "🏅 PnR Maestro",
  "🏅 空接魔術師": "🏅 Lob City Passer",
  "👑 鬼手抄截王": "👑 The Glove",
  "👑 追魂火鍋王": "👑 Chasedown Artist",
  "🏅 造犯規專家": "🏅 Charge Card",
  "🏅 補籃狂人": "🏅 Putback Boss",
  "👑 低位夢幻步": "👑 Dream Shake",
  "🏅 急停跳投大師": "🏅 Pull-Up Maestro",
  "🏅 轉換快攻之王": "🏅 Transition Finisher",
  "🏅 節奏變速師": "🏅 Pace Changer",
  "🏅 鐵血卡位機器": "🏅 Box-Out Beast",
  "常駐身體天賦（開局隨機抽取）": "Passive Physical Trait (Rolled at Start)",
  "常駐超稀有身體天賦 (3%)": "Ultra-Rare Passive Physical Trait (3%)",
  "第 4 節最後 3 分鐘、分差 ≤ 6 分進攻回合": "Q4 Final 3:00, Margin ≤ 6 (Offense)",
  "連續進球 ≥ 2 球": "2+ Consecutive Makes",
  "體力 ≥ 20% 時常駐": "Active While Stamina ≥ 20%",
  "全場常駐": "Always Active",
  "比賽進入下半場（第 3 節起）且處於落後（1～12 分內）": "2nd Half (Q3+) While Trailing by 1–12",
  "第 4 節防守回合": "Q4 Defensive Possessions",
  "體力 ≥ 65% 時進攻回合": "Offense While Stamina ≥ 65%",
  "連續打鐵 ≥ 2 球（可透過 2 AP 極限特訓洗走）": "2+ Straight Misses (Clearable via Limit-Break)",
  "個人犯規 ≥ 3 次（可透過 2 AP 極限特訓洗走）": "3+ Personal Fouls (Clearable via Limit-Break)",
  "體力 < 35%（可透過 2 AP 極限特訓洗走）": "Stamina < 35% (Clearable via Limit-Break)",
  "全場常駐（可透過 2 AP 極限特訓洗走）": "Always Active (Clearable via Limit-Break)",
  "三分區域進攻出手": "3PT Shot Attempts",
  "禁區終結進攻": "Paint Finishing",
  "所有防守回合": "All Defensive Possessions",
  "中距離跳投與翻身後仰": "Mid-Range & Fadeaway Shots",
  "組織分球與擋拆傳導": "Playmaking & PnR Passing",
  "防守回合護框封阻": "Rim Protection & Blocks",
  "禁區突破與暴扣": "Paint Drives & Dunks",
  "卡位籃板與補籃回合": "Rebounding & Putbacks",
  "連續 2 次完美判定自動開啟": "Auto-Activates After 2 Consecutive Perfect QTEs",
  "第 4 節最後 2 分鐘且體力 < 25%": "Q4 Final 2:00 & Stamina < 25%",
  "主場作戰常駐": "Always Active at Home",
  "客場第 3 節起焦灼戰進攻回合": "Road Game Q3+ Close Offense",
  "第 1 節進攻回合": "Q1 Offensive Possessions",
  "第 4 節或加時賽": "Q4 or Overtime",
  "禁區突破與中距離單打": "Paint Drives & Mid-Range Iso",
  "三分與中距離接球出手": "Catch-and-Shoot 3PT & Mid",
  "每節最後 45 秒進攻回合": "Final 45s of Any Quarter (Offense)",
  "體力 ≥ 40% 時常駐": "Active While Stamina ≥ 40%",
  "第 1 節進攻回合（可極限特訓洗走）": "Q1 Offense (Clearable via Limit-Break)",
  "第 4 節最後 2 分鐘焦灼戰（可極限特訓洗走）": "Q4 Final 2:00 Clutch (Clearable via Limit-Break)",
  "所有防守回合（可極限特訓洗走）": "All Defense (Clearable via Limit-Break)",
  "體力 < 50% 時（可極限特訓洗走）": "Stamina < 50% (Clearable via Limit-Break)",
  "連鐵 ≥ 2 球或犯規 ≥ 3 次（可極限特訓洗走）": "2+ Misses or 3+ Fouls (Clearable via Limit-Break)",
  "組織與傳球回合（可極限特訓洗走）": "Passing Possessions (Clearable via Limit-Break)",
  "三分區域出手": "3PT Attempts",
  "中距離或禁區持球單打": "Mid-Range or Paint Iso",
  "禁區或中距離出手": "Paint or Mid-Range Shots",
  "禁區突破上籃": "Paint Drives & Layups",
  "三分線出手": "3PT Attempts",
  "組織傳導與中距離進攻": "Passing & Mid-Range Offense",
  "組織分球回合": "Passing & Assist Plays",
  "防守回合": "Defensive Possessions",
  "禁區進攻回合": "Paint Offense",
  "中距離與低位背打": "Mid-Range & Post-Up",
  "中距離或三分急停跳投": "Mid-Range or 3PT Pull-Up",
  "體力 ≥ 55% 禁區進攻": "Paint Offense (Stamina ≥ 55%)",
  "進攻回合": "Offensive Possessions",
  "防守籃板卡位": "Defensive Rebounding",
  "極低風險": "Very Low Risk",
  "低風險": "Low Risk",
  "中風險": "Medium Risk",
  "領域支配": "Zone Dominance",
  "禁區絕對統治": "Paint Dominance",
  "球隊王牌": "Franchise Star",
  "先發主力": "Starter",
  "第六人": "Sixth Man",
  "輪換替補": "Rotation",
  "板凳球員": "Bench",
  "替補": "Bench",
  "先發": "Starter",
  "完美！": "PERFECT!",
  "不錯！": "GOOD!",
  "失手！": "MISS!",
  "進球！": "BUCKET!",
  "打鐵！": "BRICK!",
  "命中！": "GOOD!",
  "防守成功！": "LOCKED UP!",
  "被得分！": "SCORED ON!",
  "繼續比賽": "Resume Game",
  "返回大廳": "Back to Hub",
  "確認": "Confirm",
  "確定": "OK",
  "⏩ 照常直接模擬": "⏩ Sim Now",
  "📋 查看雙方完整 Box Score": "📋 Full Box Score",
  "📱 切換精簡 6 欄": "📱 Compact 6-Col",
  "存檔 1 · 推薦開局": "Slot 1 · Recommended",
  "15 歲高一新秀起跑": "Start at Age 15",
  "挑選你的主打位置、鑑定天生球星天賦，踏上稱霸高校與職業聯賽的旅程！": "Pick your position, appraise your talent, and rise from high school to the pros!",
  "🏀 立即開啟生涯": "🏀 Start Career",
  "空存檔槽位": "Empty Slot",
  "＋ 新建生涯": "+ New",
  "▶ 繼續征戰": "▶ Continue",
  "備份存檔": "Backup Save",
  "刪除存檔": "Delete Save",
  "目前資料庫：原創熱血聯賽（初始名單）": "Active Roster: Original League (Default)",
  "原創熱血聯賽（初始名單）": "Original League (Default)",
  "🌟 載入試玩範本": "🌟 Load Demo Mod",
  "🌟 載入試玩範本 Mod": "🌟 Load Demo Mod",
  "試玩範本 Mod": "Demo Roster Mod",
  "社群自訂聯賽 Mod": "Community Mod",
  "經典名校＆全明星試玩範本 Mod": "Classic All-Star Demo Mod",
  "全隊大腦 · 節奏掌控、快攻突破與外線壓迫": "Floor general · Tempo control, fast breaks & perimeter D",
  "外線殺手 · 冷血三分、關鍵球與無球跑位火力": "Perimeter sniper · Cold-blooded 3s, clutch & off-ball scoring",
  "全能搖擺 · 攻防一體、最容易上手的王牌翼側": "Two-way wing · Balanced scoring & defense, beginner-friendly",
  "禁區鐵閘 · 硬漢對抗、二次進攻與協防護框": "Paint enforcer · Physicality, putbacks & help-side rim D",
  "內線支柱 · 身高壓制、制空封阻與禁區統治力": "Interior anchor · Size advantage, shot blocking & paint power",
  "全能": "All-Around",
  "切投": "Slash/Shoot",
  "攻守": "Two-Way",
  "終結": "Finishing",
  "早熟型": "Early Bloomer",
  "標準型": "Standard",
  "晚熟型": "Late Bloomer",
  "火力全開 · 進攻終結": "Green Light · Scoring Focus",
  "得分專注": "Scoring",
  "「拉開空間，這場你負責終結！」": "\"Clear out — you're our closer tonight!\"",
  "出手權重↑ · 命中 +3.5% · 張力 +15%（體力消耗 +6%）": "Usage↑ · FG +3.5% · Tension +15% (Stamina cost +6%)",
  "達標：教練信任 +4、個人名氣 +3": "Goal: Trust +4, Fame +3",
  "教練信任 +4、名氣 +3": "Trust +4, Fame +3",
  "串聯全隊 · 戰術組織": "Run the Offense · Playmaking",
  "組織專注": "Playmaking",
  "「多看空檔，用傳球撕開防線！」": "\"Find the open man and dissect their D!\"",
  "失誤率 -2.5% · 隊友命中 +3% · 助攻權重↑": "TOV -2.5% · Teammate FG +3% · Assist↑",
  "達標：教練信任 +5、球隊化學反應 +2": "Goal: Trust +5, Chemistry +2",
  "教練信任 +5、球隊化學 +2": "Trust +5, Chem +2",
  "鐵血鎖死 · 防守籃板": "Lockdown · Defense & Glass",
  "防守專注": "Defense",
  "「貼死對方王牌，拚下每個籃板！」": "\"Shut down their star and own the boards!\"",
  "對手命中 -3.5% · 抄截／封阻／籃板權重↑": "Opp FG -3.5% · STL/BLK/REB↑",
  "達標：教練信任 +4、賽後體能額外保留 +4%": "Goal: Trust +4, Post-Game Energy +4%",
  "教練信任 +4、狀態回復 +4%": "Trust +4, Energy +4%",
  "🎯 教練欽點": "🎯 Coach's Pick",
  "違背 信任-2": "Ignore: Trust -2",
  "⚠️ 違背教練指示": "⚠️ Defied Coach",
  "🎯 執行教練指令": "🎯 Coach Directive",
  "✅ 已達標！": "✅ Goal Met!",
  "目前為新人／輪換定位，教練優先考驗防守態度與團隊配合": "As a rotation player, Coach wants hustle defense and team play first.",
  "身為球隊核心主力，教練期望你主動接管比賽節奏": "As a core star, Coach expects you to dictate the game's tempo.",
  "我方戰力佔優，教練鼓勵強勢拉開比分": "We hold the edge — Coach wants us to blow this game open.",
  "快速模擬模式": "Fast Sim Mode",
  "教練引導 · 1 / 3": "Coach Tip · 1 / 3",
  "按這顆紅色主按鈕就能開打！每球命中、籃板與抄截都由你的球員數值即時演算。": "Tap the red button to tip off! Every shot, board, and steal is calculated live from your ratings.",
  "教練引導 · 2 / 3": "Coach Tip · 2 / 3",
  "賽前可按底部「培育」消耗行動力特訓拉高屬性，數值越強場上勝率越高！": "Tap 'Me' before games to spend AP on workouts and boost your attributes!",
  "教練引導 · 3 / 3": "Coach Tip · 3 / 3",
  "底部可一鍵切換「賽程、球隊、排行」，右上角齒輪收納設定與社群 Mod。": "Use the bottom tabs for Schedule, Team & Standings; tap the gear icon for Settings & Mods.",
  "⚡ 極限意志": "⚡ GRIT Mode",
  "🪑 板凳休戰": "🪑 On Bench",
  "🔥 手感火熱": "🔥 Heating Up",
  "❄️ 手感冰冷": "❄️ Ice Cold",
  "常態作戰": "Steady",
  "十拿九穩": "Lock",
  "頗有把握": "High %",
  "五五之數": "50 / 50",
  "險中求勝": "Risky",
  "極高難度": "Long Shot",
  "必殺漫畫特寫": "SIGNATURE CUT-IN",
  "燃!!": "FIRE!!",
  "數值判定成功！": "CHECK PASSED!",
  "🏆 VICTORY · 已寫入賽季戰績與 IndexedDB": "🏆 VICTORY · Saved to Season Record",
  "💀 FINAL · 已寫入賽季戰績與 IndexedDB": "💀 FINAL · Saved to Season Record",
  "我方": "Us",
  "本隊": "Team",
  "主角": "You",
  "總分": "Total",
  "🏥 嚴重拉傷・強制休戰": "🏥 Severe Strain · Out",
  "嚴重拉傷・強制休戰": "Severe Strain · Out",
  "嚴重拉傷（隊醫強制休戰）": "Severe Strain (Medically Cleared Out)",
  "隊醫禁賽 · 須理療復健": "Doctor's Orders · Rehab Needed",
  "🚑 中度扭傷": "🚑 Moderate Sprain",
  "中度扭傷": "Moderate Sprain",
  "命中-22% · 體力耗+60%": "FG -22% · Stamina Cost +60%",
  "🩹 輕微拉傷": "🩹 Minor Strain",
  "輕微拉傷": "Minor Strain",
  "命中-13% · 體力耗+38%": "FG -13% · Stamina Cost +38%",
  "狀態巔峰": "Peak Form",
  "命中+3% · 體力耗-10%": "FG +3% · Stamina Cost -10%",
  "狀態良好": "Good Shape",
  "正常發揮 · 零過勞風險": "Normal · Zero Fatigue Risk",
  "疲勞累積": "Fatigued",
  "命中-6% · 體力耗+20%": "FG -6% · Stamina Cost +20%",
  "過勞警戒": "Overworked",
  "命中-13% · 高拉傷風險": "FG -13% · High Injury Risk",
  "體能透支": "Exhausted",
  "命中-20% · 極易重傷": "FG -20% · Severe Injury Risk",
  "舊患體質": "Injury-Prone",
  "🏥 強制休戰": "🏥 Out Injured",
  "🏥 嚴重拉傷休戰中（先理療或快轉代打）": "🏥 Out Injured (Rehab or Sim)",
  "🩹 負傷出賽抉擇（點擊決定）": "🩹 Playing Hurt Decision (Tap)",
  "⚠️ 輕微拉傷中，點擊理療或特訓": "⚠️ Minor strain — tap for rehab",
  "去理療 ›": "Rehab ›",
  "去恢復 ›": "Rest ›",
  "✨ 開啟全新球員生涯": "✨ Start New Career",
  "🏆 壓縮賽季進入下一年": "🏆 Finish Season",
  "🏆 進入休賽季抉擇": "🏆 Enter Offseason",
  "名人堂傳奇已謝幕": "Hall of Fame Career Complete",
  "本季賽事已完結": "Season Complete",
  "已備戰完畢": "Ready",
  "點開選擇特訓、恢復與極限挑戰": "Tap for workouts, rehab & drills",
  "本週行動力已用完，下場賽後補滿": "No AP left — refills after next game",
  "▲ 收合替補陣容（只顯示先發 5 人）": "▲ Hide Bench (Starters Only)",
  "📊 數據": "📊 Stats",
  "📊 看數據": "📊 Box",
  "下一場": "NEXT",
  "未賽": "TBD",
  "🏆總決賽": "🏆 Finals",
  "🔥準決賽": "🔥 Semis",
  "主": "H",
  "客": "A",
  "持平": "Even",
  "尚無特殊徽章或特質，可透過【極限特訓】或實戰里程碑解鎖！": "No badges yet — unlock via Limit-Break drills or milestones!",
  "基礎均衡球風，暫無特殊徽章與特質。": "Balanced fundamentals, no special badges yet.",
  "🥇 徽章絕技": "🥇 Signature Badges",
  "點擊查看詳情": "Tap for details",
  "💠 天賦與特質": "💠 Traits & Perks",
  "⚠️ 負面紅特": "⚠️ Flaws",
  "極限特訓可洗走": "Clearable via Limit-Break",
  "★ 主角球員": "★ Your Player",
  "替補輪換": "Rotation",
  "所屬球隊": "Team",
  "查看完整球探卡": "Full Scout Card",
  "設定與 Mod": "Settings & Mod",
  "設定與社群 Mod": "Settings & Mods",
  "主要導覽列": "Main Navigation",
  "身體天賦": "Physical Trait",
  "正面藍特": "Positive Trait",
  "負面紅特": "Flaw",
  "👑 傳說徽章・固定強度": "👑 Legend Badge",
  "🏅 專屬徽章・固定強度": "🏅 Signature Badge",
  "系統狀態": "System State",
  "符合條件時自動觸發": "Auto-triggers when met",
  "於比賽中提供對應數值或動作加成。": "Grants stat or action bonuses in-game.",
  "✅ 已領悟": "✅ Unlocked",
  "🔥 已啟動聯動": "🔥 Synergy Active",
  "差 1 項即可啟動": "1 More to Activate",
  "未啟動": "Inactive",
  "本隊維持既有班底，默契持續升溫！": "Core roster intact — chemistry keeps rising!",
  "無主力離隊": "No Key Departures",
  "無新援加盟": "No New Signings",
  "🌟 天選超級新人": "🌟 Generational Rookie",
  "基礎潛力新秀": "Prospect Rookie",
  "🔥 新王牌": "🔥 New Star",
  "✨技術突破": "✨ Breakout",
  "🎓畢業離隊": "🎓 Graduated",
  "🎓畢業投身選秀": "🎓 Entered Draft",
  "🏛️光榮退役": "🏛️ Retired",
  "✈️約滿轉入自由市場": "✈️ Free Agent",
  "🌱新高一生": "🌱 Freshman",
  "🌱大一新秀": "🌱 College Rookie",
  "🌟選秀新秀": "🌟 Draft Pick",
  "🤝自由新援": "🤝 FA Signing",
  "✈️簽下": "✈️ Signed",
  "🎓 教學賽完場": "🎓 Tryout Complete",
  "🚑 賽後結算 · 傷病警示": "🚑 Post-Game · Injury Alert",
  "🏆 賽後結算 · VICTORY": "🏆 Post-Game · VICTORY",
  "🏀 賽後結算 · FINAL": "🏀 Post-Game · FINAL",
  "⚠️ 身體負荷亮紅燈": "⚠️ Heavy Fatigue Alert",
  "⭐ 新秀初登場時刻": "⭐ Rookie Debut",
  "🏆 本場 MVP 時刻": "🏆 Game MVP Moment",
  "目前總評 OVR": "Current OVR",
  "總評 OVR": "Overall OVR",
  "綜合戰力變化": "Rating Change",
  "輪換更穩固": "Role Secured",
  "球探關注度": "Scout Buzz",
  "本場個人表現": "Your Stat Line",
  "總評 OVR 對比": "OVR Matchup",
  "本週行動點": "Weekly AP",
  "已補滿 2 AP↑": "Refilled 2 AP↑",
  "可回【培育】養成": "Ready to Train",
  "剩餘行動點": "AP Remaining",
  "還可繼續安排": "More drills available",
  "可開打下場比賽": "Ready for next game",
  "✨ 特訓大成功時刻": "✨ Great Workout!",
  "✅ 訓練達標時刻": "✅ Solid Workout",
  "⚠️ 訓練波折時刻": "⚠️ Tough Session",
  "🚑 傷病警示時刻": "🚑 Injury Warning",
  "🏋️ 場外訓練結算": "🏋️ Workout Summary",
  "🏋️ 訓練時刻": "🏋️ Training Moment",
  "隊內地位指標": "Team Standing",
  "球探與媒體熱度": "Scout & Media Buzz",
  "📅 生涯事件結算": "📅 Career Event",
  "✅ 順利化解": "✅ Handled Well",
  "⚠️ 歷練考驗": "⚠️ Tough Test",
  "🌟 關鍵人生時刻": "🌟 Defining Moment",
  "⚡ 成長轉折時刻": "⚡ Turning Point",
  "🎓 教學賽完成！": "🎓 Tryout Complete!",
  "⭐ 新手引導 3/3 達成": "⭐ Setup 3/3 Complete",
  "教學賽得分": "Tryout PTS",
  "試訓手感熱身": "Warm-Up Form",
  "完美判定次數": "Perfect QTEs",
  "正式球季 AP": "Season AP",
  "已解鎖場外特訓": "Workouts Unlocked",
  "🏀 進入球季大廳 ▶": "🏀 Enter Season Hub ▶",
  "繼續備戰下一場比賽！": "Keep preparing for the next game!",
  "穩固主力地位衝擊季後賽": "Lock in your role & push for the playoffs",
  "👑 例行賽MVP": "👑 Regular Season MVP",
  "👑 例行賽 MVP": "👑 Season MVP",
  "🛡️ 最佳防守球員": "🛡️ DPOY",
  "🛡️ 最佳防守 DPOY": "🛡️ DPOY",
  "🌟 最佳新秀": "🌟 Rookie of the Year",
  "🌟 最佳新秀 ROY": "🌟 Rookie of the Year",
  "🏆 總決賽 FMVP": "🏆 Finals MVP",
  "季後賽最高榮耀": "Playoffs Top Honor",
  "🔥 聯賽得分王": "🔥 Scoring Champ",
  "🔥 得分王": "🔥 Scoring Leader",
  "🧲 籃板王": "🧲 Rebound Leader",
  "🎯 助攻王": "🎯 Assist Leader",
  "⚡ 抄截王": "⚡ Steals Leader",
  "🧱 封阻王": "🧱 Blocks Leader",
  "🏅 最佳一陣": "🏅 All-League 1st",
  "本季所有個人獎項與最佳一陣正式揭曉！": "Season awards and All-League 1st Team announced!",
  "💍 主角奪冠": "💍 Your Title",
  "💍 總冠軍": "💍 Champion",
  "聯盟紀錄": "League Record",
  "🔥 單場最高得分": "🔥 Single-Game PTS",
  "🛡️ 單場最高籃板": "🛡️ Single-Game REB",
  "🎯 單場最高助攻": "🎯 Single-Game AST",
  "⚡ 單場最高抄截": "⚡ Single-Game STL",
  "🧱 單場最高封阻": "🧱 Single-Game BLK",
  "🐐 歷史傳奇 GOAT": "🐐 All-Time GOAT",
  "🏛️ 名人堂一票入選": "🏛️ First-Ballot HOF",
  "⭐ 全明星級名將": "⭐ All-Star Icon",
  "🏀 職業主力悍將": "🏀 Pro Starter",
  "🌱 崛起新星": "🌱 Rising Star",
  "總決賽 FMVP": "Finals MVP",
  "例行賽 MVP": "Season MVP",
  "國家隊徵召": "National Team",
  "PPG 得分": "PPG",
  "RPG 籃板": "RPG",
  "APG 助攻": "APG",
  "SPG 抄截": "SPG",
  "BPG 封阻": "BPG",
  "🏀 熱血初心・蓄勢待發": "🏀 Hungry & Ready",
  "「從 15 歲高校大賽起步，每一球都寫進屬於你的籃球時光。」": "\"From age 15 high school courts — every shot writes your Basketball Time.\"",
  "代表國家隊出征": "National Team Cap",
  "📥 已匯出 PNG 傳奇生涯海報！": "📥 HD Legend Poster saved!",
  "🏋️ 本週培育特訓": "🏋️ Weekly Training",
  "每輪 2 點行動力": "2 AP per round",
  "附聯盟對比": "vs League Avg",
  "現役王牌對決": "Star Matchups",
  "自動事件紀錄": "Auto Event Log",
  "🏛️ 生涯履歷與名人堂": "🏛️ Career & HOF",
  "獎盃、海報與履歷": "Trophies & Poster",
  "📅 本季完整賽程表": "📅 Full Schedule",
  "本季逐場戰果": "Game-by-game results",
  "📊 賽季各項數據榜": "📊 League Leaders",
  "五大數據領跑": "Top 5 categories",
  "🌏 海外聯賽動態": "🌏 World Leagues",
  "🧠 教練戰術與陣容異動／補強": "🧠 Tactics & Roster",
  "化學反應與輪換": "Chemistry & Rotation",
  "自由球員": "Free Agent",
  "輪換拼圖": "Role Player",
  "即戰力": "Starter-Ready",
  "明星自由人": "Star Free Agent",
  "重視無球掩護與分享球，每戰額外提升化學反應 +2、團隊戰力 +1。": "Emphasizes off-ball screens & ball movement: +2 Chemistry & +1 Team OVR per game.",
  "拉快節奏與外線火力，得分產出 +4%，但防守失分略增。": "High tempo & 3PT volume: +4% scoring output, slightly looser defense.",
  "鐵血半場防守": "Half-Court Lockdown",
  "高強度身體對抗與護框，壓制對手得分 -4%，團隊戰力 +1.5。": "Physical half-court D & rim protection: Opponent scoring -4%, Team OVR +1.5.",
  "王牌核心單打": "Star Isolation",
  "清空一側交給當家球星解決，關鍵球持球權重 +10%（需高信任）。": "Clear out for your franchise star: +10% clutch usage (requires high Trust).",
  "身高較同位置偏矮 (-6cm)，但重心極低！速度 +4、組織 +3、外線橫移更靈敏，面對高大防守者更易切入過人。": "Shorter for your position (-6cm) with a low center of gravity! SPD +4, PASS +3, quicker blow-bys against taller defenders.",
  "符合該位置的標準身高比例 (+0cm)，攻守平衡無明顯身材短板，高中期仍有機會自然抽高。": "Ideal positional frame (+0cm). Balanced two-way build with no size weakness and natural growth potential.",
  "高出同位置一截 (+5cm)！護框 +3、籃板 +3、外防 +2，干擾投籃與搶板範圍顯著擴大。": "Tall for your position (+5cm)! RIM +3, REB +3, PERIM +2 with wider shot-contest and rebounding reach.",
  "罕見的高大身材 (+9cm)！籃板 +5、護框 +4、內線 +3（速度 -2），對位同位置球員形成強烈高度錯位優勢。": "Rare towering frame (+9cm)! REB +5, RIM +4, PAINT +3 (SPD -2). Creates massive height mismatches.",
  "百年一遇的異次元靜態天賦 (+13cm)！護框 +6、籃板 +5、彈跳 +3、三分 +2，兼具高塔高度與靈活身手。": "Once-in-a-century unicorn frame (+13cm)! RIM +6, REB +5, VERT +3, 3PT +2 — tower height with guard fluidity.",
  "關鍵時刻越打越冷靜！命中率 +12%、完美判定區擴大 25%，臨場判讀更精準。": "Ice-cold in crunch time! FG +12%, Perfect QTE zone +25%, sharper reads.",
  "一進球就極速升溫！連續命中後出手命中率 +8%、高光張力累積速度提升 28%。": "Heats up fast! After consecutive makes: FG +8%, Tension gain +28%.",
  "閱讀比賽能力出眾！大幅降低選項成功率的誤判幅度，防守預判評分 +4。": "Elite court vision! Sharply reduces scouting read error, defensive anticipation +4.",
  "驚人的心肺耐力！實戰每回合體力消耗減少 22%，第四節依然保持充沛體能。": "Unreal conditioning! -22% stamina drain per possession; stay fresh in Q4.",
  "絕境扛隊前進！下半場焦灼戰命中率 +7%、張力累積 +20%。": "Carries the team in adversity! 2nd-half comeback FG +7%, Tension gain +20%.",
  "末節專盯傳球路線！第 4 節防守判定成功率 +12%、完美判定區 +18%。": "Hawks passing lanes late! Q4 defense +12%, Perfect QTE zone +18%.",
  "體力充沛時轉換進攻銳不可當！命中率 +6%、張力累積速度 +15%。": "Unstoppable in transition when fresh! FG +6%, Tension gain +15%.",
  "手感極易起伏！連失兩球後信心受挫，命中率 -10%、完美判定區縮小 18%。": "Streaky confidence! After 2 straight misses: FG -10%, Perfect QTE zone -18%.",
  "防守動作毛躁易吃哨！背負 3 次以上犯規時防守綁手綁腳，防守評分 -12。": "Reaches too much! With 3+ fouls, defense becomes hesitant (Def rating -12).",
  "體力見底時雙腿發沉！體力低於 35% 時命中率 -8%、體力消耗加快 15%。": "Heavy legs when tired! Below 35% stamina: FG -8%, stamina drain +15%.",
  "進攻過於沉迷個人單打而忽略隊友，臨場局勢判讀誤差顯著增加。": "Over-commits to iso ball, significantly increasing tactical read errors.",
  "頂級外線神射手！三分出手命中率 +11%、解鎖專屬【底角冷箭】招牌特寫大招。": "Elite 3PT marksman! 3PT +11% and unlocks the [Corner Sniper] signature Cut-In.",
  "內線強攻無解！禁區終結命中率 +10%、解鎖專屬【戰斧隔扣】招牌特寫大招。": "Unstoppable paint force! Paint finish +10% and unlocks [Tomahawk Poster] Cut-In.",
  "窒息式貼防！防守判定 +10%、大幅提高外線抄截率，並解鎖【外線封阻】與【追魂釘板】防守特寫。": "Suffocating perimeter D! Defense +10%, higher steal rate, unlocks defensive Cut-Ins.",
  "古典中投大師！中距離出手命中率 +12%、完美判定區 +18%，解鎖【幻影後仰】特寫。": "Mid-range assassin! Mid FG +12%, Perfect QTE +18%, unlocks [Phantom Fadeaway] Cut-In.",
  "大師級視野！傳球組織成功率 +12%，並提升臨場判斷精度與隊友接球終結效率。": "Maestro court vision! Passing +12%, sharper reads & boosted teammate finishes.",
  "籃底絕對威懾！防守判定 +12%、封阻成功率大幅提高，解鎖【追魂釘板】特寫。": "No-fly zone at the rim! Defense +12%, elite block rate, unlocks [Chasedown Reject] Cut-In.",
  "無視防守強行起飛！禁區終結 +9%、完美出手命中率提升，解鎖【戰斧隔扣】特寫。": "Rises over defenders! Paint finish +9%, boosted Perfect rate, unlocks [Tomahawk Poster].",
  "精準預判落點！防守卡位與前場籃板判定 +9%，團隊進攻籃板搶奪率提升。": "Nose for the ball! Rebounding & box-out +9%, higher offensive glass rate.",
  "進入無我境界！全領域命中率 +15%、解鎖第 4 張隱藏金卡【ZONE 無我三分】，持續 3 回合。": "Enter the Zone! All FG +15% & unlocks hidden 4th gold card [ZONE Three] for 3 possessions.",
  "黑白漫畫意志模式啟動！靠雙腿最後一口氣頂住疲勞，張力累積 +30%、完美判定區維持穩定。": "Pure willpower mode! Defies fatigue late: Tension +30% & stable Perfect QTE zone.",
  "身高略高 (+3cm) 但臂展驚人！抄截與干擾範圍極廣，外防 +4、護框 +4、籃板 +2。": "Slightly taller (+3cm) with freak wingspan! PERIM +4, RIM +4, REB +2.",
  "主場球迷吶喊令你腎上腺素飆升！出手命中率 +5%、高光張力累積 +15%。": "Feeds off the home crowd! FG +5%, Tension gain +15%.",
  "最喜歡在客場噓聲中進球令全場鴉雀無聲！下半場命中率 +6%、完美區 +12%。": "Loves silencing road crowds! 2nd-half FG +6%, Perfect QTE +12%.",
  "開賽即刻進入狀態！第 1 節出手命中率 +10%、張力累積 +25%，幫球隊搶佔先機。": "Hot out of the gate! Q1 FG +10%, Tension gain +25%.",
  "打到最後一節才是真正重頭戲！末節攻防判定雙雙 +6%，體力消耗減緩 12%。": "Built for the 4th quarter! Q4/OT Offense & Defense +6%, stamina drain -12%.",
  "極擅長利用假動作博取身體接觸！終結判定 +7%、臨場判讀更精準。": "Master of drawing contact! Finishing +7% and sharper reads.",
  "無私走位與補防令全隊更流暢！防守評分 +5、傳球組織判定 +5%。": "Unselfish glue player! Defense +5, Passing +5%.",
  "繞掩護走位如鬼魅般難以捉摸！外線接球投射 +7%、完美區 +12%。": "Slips off screens effortlessly! Catch-and-shoot +7%, Perfect QTE +12%.",
  "倒數計時器是你的節拍器！每節讀秒階段命中率 +14%、完美判定區 +22%。": "Lives for the buzzer! Final 45s of any quarter: FG +14%, Perfect QTE +22%.",
  "完全不受氣氛或連鐵影響心態！大幅提升選項判斷準確度與出手判定穩定度。": "Unshakable poise! Immune to cold-streak tilt with steadier reads & releases.",
  "提早一步看穿對手傳球與切入路線！防守判定 +7%、判讀誤差縮窄。": "Reads drives and passes a step early! Defense +7%, tighter read accuracy.",
  "全場不知疲倦來回衝刺！體力消耗減少 16%、高光張力累積 +12%。": "Nonstop hustle! Stamina drain -16%, Tension gain +12%.",
  "開局手緊難以入戲！第 1 節出手命中率 -8%，需熱身後才會恢復正常。": "Takes time to warm up! Q1 FG -8% before settling in.",
  "讀秒時刻壓力過大導致手腕僵硬！關鍵時刻命中率 -10%、完美區縮小 16%。": "Tightens up under late pressure! Clutch FG -10%, Perfect QTE -16%.",
  "橫移注意力不集中，容易被對手一步過掉！防守判定 -8%。": "Slow lateral focus — gets blown by easily. Defense -8%.",
  "耐操度偏低，下半場體能下滑更快！體力消耗增加 20%。": "Low durability — fades faster in the 2nd half (+20% stamina drain).",
  "逆境易怒導致盲目強投，臨場判讀大幅失準且命中率 -6%。": "Forces bad shots when frustrated: read error spikes, FG -6%.",
  "受壓迫時護球不穩！傳球組織判定 -9%、完美判定區縮小 12%。": "Shaky handle under pressure! Passing -9%, Perfect QTE -12%.",
  "剛過半場就入射程！三分命中率 +12%、張力累積 +18%，解鎖【底角冷箭】特寫。": "In range from the logo! 3PT +12%, Tension +18%, unlocks [Corner Sniper].",
  "急停變向晃倒對手！單打命中率 +9%、完美判定區擴大 18%。": "Drops defenders with lethal crossovers! Iso FG +9%, Perfect QTE +18%.",
  "高弧度拋投越過長人指尖！近框與中距離命中率 +9%。": "Soft high-arc floaters over shot blockers! Paint & Mid FG +9%.",
  "大幅度蛇形步法避開護框中鋒！禁區命中率 +10%、張力 +15%。": "Crafty Euro-steps around rim protectors! Paint FG +10%, Tension +15%.",
  "底角埋伏手起刀落！三分命中率 +9%、解鎖【底角冷箭】特寫。": "Automatic from the corners! 3PT +9%, unlocks [Corner Sniper].",
  "精準閱讀擋拆防線！組織與中投命中率 +8%、大幅提升臨場判讀精度。": "Dissects pick-and-roll coverage! Passing & Mid +8%, sharper reads.",
  "精準拋出空中接力妙傳！傳球組織判定 +11%、張力累積 +22%。": "Pinpoint alley-oop lobs! Passing +11%, Tension +22%.",
  "電光火石掏球截斷！防守判定 +11%、完美判定區擴大 18%。": "Lightning-quick strips! Defense +11%, Perfect QTE +18%.",
  "快攻回防從天而降釘板封阻！防守判定 +11%，解鎖【追魂釘板】特寫。": "Recovers in transition to pin layups! Defense +11%, unlocks [Chasedown Reject].",
  "提早預判突破路線提前站穩製造進攻犯規！防守判定 +7%、判讀誤差縮窄。": "Beats drivers to the spot to draw charges! Defense +7%, tighter reads.",
  "衝搶進攻籃板直接補扣得分！禁區終結 +9%、解鎖【戰斧隔扣】特寫。": "Crashes the glass for thunderous putbacks! Paint +9%, unlocks [Tomahawk Poster].",
  "連環假動作點飛防守者！中投與背打命中率 +11%，解鎖【幻影後仰】特寫。": "Bamboozles defenders in the post! Mid & Post +11%, unlocks [Phantom Fadeaway].",
  "高速運球中瞬間急停拔起！中遠投命中率 +8%、完美出手額外加成 +5%。": "Stops on a dime for pull-up jumpers! Mid/3PT +8%, Perfect bonus +5%.",
  "快攻推進無人能擋！禁區終結 +10%、解鎖【戰斧隔扣】特寫。": "Unstoppable in the open floor! Paint +10%, unlocks [Tomahawk Poster].",
  "忽快忽慢玩弄防守重心！進攻命中率 +6%、完美判定區擴大 14%。": "Keeps defenders off-balance with pace shifts! Offense +6%, Perfect QTE +14%.",
  "下盤穩如泰山鎖死籃下！防守判定 +8%、體力消耗減少 8%。": "Immovable base in the paint! Defense +8%, stamina drain -8%."
};

  // Regex patterns for dynamic interpolated UI & gameplay strings
  const PATTERNS = [
    [/存檔\s*(\d+)\s*·\s*推薦開局/g, "Slot $1 · Recommended"],
    [/存檔\s*(\d+)/g, "Slot $1"],
    [/🔥\s*ZONE\s*覺醒\((\d+)\)/g, "🔥 ZONE ($1)"],
    [/(\d+)勝(\d+)負/g, "$1W-$2L"],
    [/(\d+)勝(\d+)敗/g, "$1W-$2L"],
    [/·\s*(\d+)技/g, "· $1 Skills"],
    [/教練信任\s*([+-]\d+)/g, "Trust $1"],
    [/名氣\s*([+-]\d+)/g, "Fame $1"],
    [/球隊化學(?:反應)?\s*([+-]\d+)/g, "Chem $1"],
    [/狀態回復\s*([+-]\d+%?)/g, "Energy $1"],
    [/命中\s*([+-][0-9.]+%)/g, "FG $1"],
    [/張力\s*([+-]\d+%)/g, "Tension $1"],
    [/體力消耗\s*([+-]\d+%)/g, "Stamina $1"],
    [/高校/g, " High"],
    [/大學/g, " Univ."],
    [/俱樂部/g, " Club"],
    // Quarters & Clock
    [/第\s*(\d+)\s*節/g, "Q$1"],
    [/延長賽\s*(\d*)/g, (_, n) => n ? `OT${n}` : "OT"],
    [/加時賽\s*(\d*)/g, (_, n) => n ? `OT${n}` : "OT"],
    [/剩餘\s*(\d+:\d+)/g, "$1 Left"],
    // Seasons / Rounds / Age / Rerolls / AP
    [/例行賽\s*第\s*(\d+)\s*輪\s*·\s*準備開賽/g, "Regular Season · Rd $1 · Ready"],
    [/例行賽\s*第\s*(\d+)\s*輪/g, "Regular Season · Rd $1"],
    [/季後賽\s*第\s*(\d+)\s*輪/g, "Playoffs · Rd $1"],
    [/第\s*(\d+)\s*季\s*·\s*全國中學大賽/g, "Season $1 · High School Nationals"],
    [/第\s*(\d+)\s*季\s*紀念版/g, "Season $1 Collector Edition"],
    [/V2\.0\s*·\s*第\s*(\d+)\s*季紀念版/g, "V2.0 · Season $1 Edition"],
    [/第\s*(\d+)\s*季/g, "Season $1"],
    [/第\s*(\d+)\s*年/g, "Year $1"],
    [/球齡[：:]\s*第\s*(\d+)\s*年/g, "Year $1"],
    [/球齡\s*(\d+)\s*年/g, "Yr $1"],
    [/(\d+)\s*歲/g, "Age $1"],
    [/命運重骰[：:]\s*(\d+)\s*\/\s*(\d+)/g, "Fate Rerolls: $1 / $2"],
    [/🎲\s*重骰命運天賦（剩\s*(\d+)\s*次）/g, "🎲 Reroll Fate Talent ($1 Left)"],
    [/🏋️\s*【培育】（剩餘\s*(\d+)\s*行動力）/g, "🏋️ Training ($1 AP Left)"],
    [/尚餘\s*(\d+)\s*AP/g, "$1 AP Left"],
    [/(\d+)\s*行動/g, "$1 AP"],
    [/👥\s*展開替補陣容（\+(\d+)\s*人）▼/g, "👥 Show Bench (+$1) ▼"],
    [/👥\s*收合替補陣容（\+(\d+)\s*人）▲/g, "👥 Hide Bench (+$1) ▲"],
    [/戰力\s*OVR\s*(\d+)/g, "Team OVR $1"],
    [/上限\s*(\d+)/g, "POT $1"],
    [/名人堂指數\s*(\d+)%/g, "HOF Index $1%"],
    [/共出賽\s*(\d+)\s*場/g, "$1 GP"],
    [/單場\s*MVP\s*(\d+)\s*次/g, "$1 Game MVPs"],
    [/📊\s*生涯場均數據/g, "📊 CAREER AVERAGES"],
    // Legends Cup dynamic strings
    [/槽位\s*(\d+)｜/g, "Slot $1 | "],
    [/·\s*技能\s*(\d+)/g, "· $1 Skills"],
    [/·\s*🏛️\s*已退役/g, "· 🏛️ Retired"],
    [/戰力\s*(\d+)/g, "PWR $1"],
    [/隊伍倍率\s*([0-9.]+x)/g, "Team Mult $1"],
    [/出戰組合[：:]/g, "Entry: "],
    [/加盟/g, "joins"],
    [/預估傳奇積分倍率[：:]/g, "Est. Score Multiplier: "],
    [/（⚡\s*符合下克上專屬榜資格！）/g, " (⚡ Giant Killer Eligible!)"],
    [/⚔️\s*進入真實\s*5v5\s*賽場・(.+)/g, "⚔️ Enter Live 5v5 Match · $1"],
    [/・終場戰報/g, " · Final Box"],
    [/🏆\s*本場\s*MVP[：:]【([^】]+)】/g, "🏆 Game MVP: [$1] "],
    [/⚔️\s*止步\s*(8 強|4 強|總決賽亞軍)/g, (_, r) => "⚔️ Finished: " + (r === "8 強" ? "Quarterfinals" : r === "4 強" ? "Semifinals" : "Runner-Up")],
    [/([0-9,]+)\s*分$/g, "$1 PTS"],
    [/晉級\s*(\d+)\s*＋\s*效率\s*(\d+)\s*＋\s*淨勝\s*(\d+)\s*＋\s*QTE\s*(\d+)/g, "Wins $1 + Eff $2 + Diff $3 + QTE $4"],
    [/場均\s*([0-9.]+)\s*分\s*\/\s*([0-9.]+)\s*板\s*\/\s*([0-9.]+)\s*助｜完美\s*QTE\s*(\d+)\s*次/g, "Avg $1 PTS / $2 REB / $3 AST | $4 Perfect QTEs"],
    [/上傳成績至全服排行榜\s*(🟢\s*已連線|🧪\s*本地示範模式)/g, (_, s) => "Submit to Global Leaderboard " + (s.includes("已連線") ? "🟢 Online" : "🧪 Local Demo")],
    [/場均\s*([0-9.]+\/[0-9.]+\/[0-9.]+)\s*·\s*完美QTE\s*(\d+)/g, "Avg $1 · $2 Perf QTE"],
    [/(\d+)\s*勝\s*(\d+)\s*敗/g, "$1W-$2L"],
    [/(\d+)\s*勝/g, "$1W"],
    [/有\s*(\d+)\s*筆離線戰績等待同步中，連網後將自動補傳。/g, "$1 offline run(s) queued — will auto-sync when online."],
    [/已自動同步\s*(\d+)\s*筆離線經典傳奇盃戰績至全服排行榜！/g, "Auto-synced $1 offline Legends Cup score(s) to Global Leaderboard!"],
    [/無法連線至排行榜（(.+)）/g, "Unable to reach leaderboard ($1)"],
    [/提交失敗[：:]/g, "Submit failed: "],
    // Generic stat/attribute/UI tokens
    [/定位[：:]/g, "Role: "],
    [/目前戰術[：:]/g, "Scheme: "],
    [/均(\d+)\s*\(([+-]\d+)\)/g, "Avg $1 ($2)"],
    [/#(\d+)\s*球員/g, "#$1 Player"],
    [/快取\s*(bt-cache-[0-9a-zA-Z.-]+)/g, "Cache $1"],
  ];

  // Fallback sub-term replacements for mixed dynamic sentences (only applied if CJK still remains)
  const SUB_TERMS = [
    ["全國高校熱血大賽（冬季決戰）", "National High School Cup"],
    ["全美大學三月狂熱聯賽（UCAA）", "UCAA March Madness"],
    ["泛亞職業籃球超級聯賽（APBL）", "APBL Pan-Asia Pro"],
    ["歐洲王者俱樂部聯賽（EBL）", "EBL Euro Elite"],
    ["北美職業籃球巔峰聯盟（PBA）", "PBA North America Pro"],
    ["世界籃球國家隊冠軍盃（WBC）", "WBC World Cup"],
    ["96 芝加哥公牛", "'96 Chicago Bulls"],
    ["17 金州勇士", "'17 Golden State Warriors"],
    ["01 洛杉磯湖人", "'01 Los Angeles Lakers"],
    ["86 波士頓塞爾提克", "'86 Boston Celtics"],
    ["13 邁阿密熱火", "'13 Miami Heat"],
    ["87 Showtime 湖人", "'87 Showtime Lakers"],
    ["14 聖安東尼奧馬刺", "'14 San Antonio Spurs"],
    ["04 底特律活塞", "'04 Detroit Pistons"],
    ["96 風城血紅王朝", "'96 Windy City Dynasty"],
    ["17 灣區海嘯天團", "'17 Bay Area Tsunami"],
    ["01 洛城紫金雙煞", "'01 LA Purple-Gold Duo"],
    ["86 翠綠三巨頭軍團", "'86 Emerald Big Three"],
    ["13 烈焰海岸三巨頭", "'13 Heatwave Big Three"],
    ["87 華麗時刻跑轟團", "'87 Showtime Express"],
    ["14 銀黑交響樂團", "'14 Silver-Black Symphony"],
    ["04 鋼鐵引擎五虎", "'04 Motor City Iron Five"],
    ["8 強淘汰賽", "Quarterfinals"],
    ["4 強準決賽", "Semifinals"],
    ["經典總決賽", "Legends Final"],
    ["團隊傳導體系", "Team Motion"],
    ["跑轟三分空間", "Pace & Space"],
    ["鐵血防守陣地戰", "Grit & Grind"],
    ["巨星單打關鍵球", "Iso Star"],
    ["球隊王牌", "Franchise Star"],
    ["先發主力", "Starter"],
    ["超級第六人", "Super Sixth Man"],
    ["第六人", "Sixth Man"],
    ["輪換替補", "Rotation"],
    ["板凳球員", "Bench"],
    ["進攻籃板", "OREB"],
    ["防守籃板", "DREB"],
    ["三分球", "3PT"],
    ["中距離", "MID"],
    ["命中率", "FG%"],
    ["罰球", "FT"],
    ["三分", "3PT"],
    ["中投", "MID"],
    ["內線", "PAINT"],
    ["外防", "PERIM"],
    ["護框", "RIM"],
    ["籃板", "REB"],
    ["組織", "PASS"],
    ["速度", "SPD"],
    ["彈跳", "VERT"],
    ["力量", "STR"],
    ["球商", "IQ"],
    ["意志", "WILL"],
    ["體力", "STM"],
    ["狀態", "ENG"],
    ["得分", "PTS"],
    ["助攻", "AST"],
    ["抄截", "STL"],
    ["封阻", "BLK"],
    ["火鍋", "BLK"],
    ["失誤", "TOV"],
    ["犯規", "PF"],
    ["暫停", "Timeout"],
    ["進攻", "OFF"],
    ["防守", "DEF"],
    ["主場", "Home"],
    ["客場", "Away"],
    ["校隊", "Varsity"],
    ["籃球聯賽", "Basketball League"],
    ["季後賽", "Playoffs"],
    ["例行賽", "Reg. Season"],
    ["總冠軍", "Champion"],
    ["冠軍", "Champ"],
    ["亞軍", "Runner-Up"],
    ["高一", "Freshman"],
    ["高二", "Sophomore"],
    ["高三", "Senior"],
    ["新秀", "Rookie"],
    ["名人堂", "Hall of Fame"],
    ["已退役", "Retired"],
    ["開啟", "ON"],
    ["關閉", "OFF"],
    ["籃球時光", "Basketball Time"],
  ];

  const CJK_RE = /[\u4e00-\u9fff]/;
  const cache = new Map();
  const origNodeText = new WeakMap();
  const origAttrMap = new WeakMap();
  const TRACKED_ATTRS = ["placeholder", "title", "aria-label"];

  function translateText(raw) {
    if (currentLocale !== "en") return raw;
    if (typeof raw !== "string" || !raw || !CJK_RE.test(raw)) return raw;
    const cached = cache.get(raw);
    if (cached !== undefined) return cached;

    const lead = (raw.match(/^\s*/) || [""])[0];
    const trail = (raw.match(/\s*$/) || [""])[0];
    const trimmed = raw.trim();

    let out = EXACT[trimmed];
    if (out === undefined) {
      out = trimmed;
      for (let i = 0; i < PATTERNS.length; i++) {
        const [re, rep] = PATTERNS[i];
        out = out.replace(re, rep);
      }
      if (EXACT[out] !== undefined) {
        out = EXACT[out];
      } else if (CJK_RE.test(out)) {
        for (let i = 0; i < SUB_TERMS.length; i++) {
          const [zh, en] = SUB_TERMS[i];
          if (out.indexOf(zh) !== -1) {
            out = out.split(zh).join(en);
          }
        }
      }
    }

    const finalStr = lead + out + trail;
    if (cache.size > 4000) cache.clear();
    cache.set(raw, finalStr);
    return finalStr;
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "CODE" || tag === "PRE") return true;
    if (el.hasAttribute && el.hasAttribute("data-no-i18n")) return true;
    return false;
  }

  let isApplying = false;

  function processTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentNode;
    if (!parent || shouldSkipElement(parent)) return;
    const cur = node.nodeValue || "";

    if (currentLocale === "en") {
      if (CJK_RE.test(cur)) {
        origNodeText.set(node, cur);
        const tr = translateText(cur);
        if (tr !== cur) node.nodeValue = tr;
      }
    } else {
      const orig = origNodeText.get(node);
      if (orig !== undefined && cur !== orig) {
        node.nodeValue = orig;
      }
    }
  }

  function processElementAttrs(el) {
    if (!el || el.nodeType !== 1 || shouldSkipElement(el)) return;
    let map = origAttrMap.get(el);
    for (let i = 0; i < TRACKED_ATTRS.length; i++) {
      const attr = TRACKED_ATTRS[i];
      if (!el.hasAttribute(attr)) continue;
      const val = el.getAttribute(attr) || "";
      if (currentLocale === "en") {
        if (CJK_RE.test(val)) {
          if (!map) { map = {}; origAttrMap.set(el, map); }
          map[attr] = val;
          const tr = translateText(val);
          if (tr !== val) el.setAttribute(attr, tr);
        }
      } else if (map && map[attr] !== undefined && val !== map[attr]) {
        el.setAttribute(attr, map[attr]);
      }
    }
  }

  function applyToTree(root) {
    if (!root) return;
    isApplying = true;
    try {
      if (root.nodeType === 3) {
        processTextNode(root);
        return;
      }
      if (root.nodeType === 1) {
        if (shouldSkipElement(root)) return;
        processElementAttrs(root);
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeType === 3) {
          processTextNode(n);
        } else if (n.nodeType === 1) {
          processElementAttrs(n);
        }
      }
    } finally {
      isApplying = false;
    }
  }

  function syncToggleButtons() {
    const isEn = currentLocale === "en";
    document.documentElement.lang = isEn ? "en" : "zh-Hant";
    if (document.body) {
      document.body.classList.toggle("lang-en", isEn);
    }
    document.querySelectorAll(".bt-lang-toggle").forEach((btn) => {
      btn.textContent = isEn ? "🌐 繁中" : "🌐 EN";
      btn.setAttribute("aria-label", isEn ? "Switch to Traditional Chinese" : "Switch to English");
    });
    const btnZh = document.getElementById("btnSettingLangZh");
    const btnEn = document.getElementById("btnSettingLangEn");
    if (btnZh) btnZh.classList.toggle("active", !isEn);
    if (btnEn) btnEn.classList.toggle("active", isEn);
  }

  function injectLangStyles() {
    if (document.getElementById("btI18nStyles")) return;
    const st = document.createElement("style");
    st.id = "btI18nStyles";
    st.textContent = `
      .bt-lang-toggle {
        cursor: pointer;
        border: 2px solid #0F172A;
        background: #FDE047;
        color: #0F172A;
        font-weight: 900;
        font-size: 11px;
        padding: 3px 9px;
        border-radius: 999px;
        box-shadow: 2px 2px 0 #0F172A;
        transition: transform 0.1s ease;
        white-space: nowrap;
      }
      .bt-lang-toggle:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 #0F172A; }
      body.lang-en .title-feat-pill {
        font-size: 10.5px; line-height: 1.2; padding: 6px 4px;
        word-break: break-word; overflow-wrap: anywhere;
      }
      body.lang-en .nav-tab {
        font-size: 11.5px; letter-spacing: 0; padding-left: 6px; padding-right: 6px;
        white-space: nowrap;
      }
      body.lang-en .tab-badge { font-size: 9.5px; padding: 1px 5px; }
      body.lang-en .step-pill {
        font-size: 10.5px; padding: 5px 5px; line-height: 1.15;
        white-space: normal; text-align: center;
      }
      body.lang-en .manga-btn,
      body.lang-en .lc-cta,
      body.lang-en .pace-seg-btn {
        letter-spacing: 0;
        white-space: normal;
        line-height: 1.2;
        word-break: break-word;
        overflow-wrap: break-word;
      }
      body.lang-en .bt-slot-cta { font-size: 12px; padding: 7px 10px; white-space: nowrap; }
      body.lang-en .bt-slot-info,
      body.lang-en .bt-slot-title,
      body.lang-en .card-title { min-width: 0; overflow-wrap: break-word; }
      body.lang-en .tag,
      body.lang-en .stamp,
      body.lang-en .save-slot-badge,
      body.lang-en .s-badge {
        font-size: 10px; line-height: 1.2; white-space: normal; max-width: 100%;
      }
      body.lang-en .lc-nav-btn { font-size: 11.5px; padding: 8px 6px; white-space: normal; line-height: 1.15; }
      body.lang-en .lc-lb-tab { font-size: 11px; padding: 7px 4px; white-space: normal; line-height: 1.15; }
      body.lang-en .lc-title { font-size: 16px; }
      body.lang-en .lc-sub { font-size: 10.5px; line-height: 1.25; }
      body.lang-en .card-head { gap: 6px; flex-wrap: wrap; }
      body.lang-en .set-tog-lbl { font-size: 11px; }
      body.lang-en .toggle-pill { font-size: 11px; padding: 4px 10px; }
    `;
    document.head.appendChild(st);
  }

  // Patch CanvasRenderingContext2D fillText / strokeText so Canvas QTE & Poster also translate
  function patchCanvasText() {
    if (!global.CanvasRenderingContext2D || global.CanvasRenderingContext2D.prototype._btI18nPatched) return;
    const proto = global.CanvasRenderingContext2D.prototype;
    const origFill = proto.fillText;
    const origStroke = proto.strokeText;
    proto.fillText = function (text, x, y, maxWidth) {
      const t = (currentLocale === "en" && typeof text === "string") ? translateText(text) : text;
      return maxWidth !== undefined ? origFill.call(this, t, x, y, maxWidth) : origFill.call(this, t, x, y);
    };
    proto.strokeText = function (text, x, y, maxWidth) {
      const t = (currentLocale === "en" && typeof text === "string") ? translateText(text) : text;
      return maxWidth !== undefined ? origStroke.call(this, t, x, y, maxWidth) : origStroke.call(this, t, x, y);
    };
    proto._btI18nPatched = true;
  }

  // Batched MutationObserver for dynamic UI updates
  let pendingRoots = new Set();
  let rafScheduled = false;

  function flushMutations() {
    rafScheduled = false;
    if (currentLocale !== "en") {
      pendingRoots.clear();
      return;
    }
    const list = Array.from(pendingRoots);
    pendingRoots.clear();
    for (let i = 0; i < list.length; i++) {
      if (list[i] && (list[i].isConnected || list[i] === document.body)) {
        applyToTree(list[i]);
      }
    }
  }

  function startObserver() {
    if (!global.MutationObserver || !document.body) return;
    const obs = new MutationObserver((mutations) => {
      if (isApplying || currentLocale !== "en") return;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === "characterData" && m.target) {
          pendingRoots.add(m.target);
        } else if (m.type === "childList" && m.addedNodes) {
          for (let j = 0; j < m.addedNodes.length; j++) {
            pendingRoots.add(m.addedNodes[j]);
          }
        }
      }
      if (pendingRoots.size > 0 && !rafScheduled) {
        rafScheduled = true;
        (global.requestAnimationFrame || setTimeout)(flushMutations, 16);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function setLocale(loc) {
    const next = (loc === "en") ? "en" : "zh-Hant";
    currentLocale = next;
    safeSet(STORAGE_KEY, next);
    syncToggleButtons();
    if (document.body) applyToTree(document.body);
    try {
      global.dispatchEvent(new CustomEvent("bt:langchange", { detail: { locale: next } }));
    } catch (_) {}
    return next;
  }

  function bindControls() {
    document.addEventListener("click", (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest(".bt-lang-toggle")) {
        e.preventDefault();
        setLocale(currentLocale === "en" ? "zh-Hant" : "en");
      } else if (t.closest("#btnSettingLangZh")) {
        e.preventDefault();
        setLocale("zh-Hant");
      } else if (t.closest("#btnSettingLangEn")) {
        e.preventDefault();
        setLocale("en");
      }
    });
  }

  // Public API (compatible with existing window.BTI18n)
  const prevI18n = global.BTI18n || {};
  global.BTI18n = {
    SUPPORTED: ["zh-Hant", "en"],
    getLocale() { return currentLocale; },
    isEn() { return currentLocale === "en"; },
    setLocale,
    toggleLocale() { return setLocale(currentLocale === "en" ? "zh-Hant" : "en"); },
    translateText,
    apply(root) { applyToTree(root || document.body); },
    async load(loc) {
      if (loc === "en" || loc === "zh-Hant") setLocale(loc);
      return prevI18n.load ? prevI18n.load(currentLocale) : {};
    },
    t(key, fallback) {
      const base = prevI18n.t ? prevI18n.t(key, fallback) : (fallback || key);
      return currentLocale === "en" ? translateText(base) : base;
    }
  };

  function boot() {
    injectLangStyles();
    patchCanvasText();
    bindControls();
    syncToggleButtons();
    if (currentLocale === "en" && document.body) {
      applyToTree(document.body);
    }
    startObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})(window);
