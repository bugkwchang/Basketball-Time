/* Basketball Time — 3D Papercraft Cinema Opening (Stage 14 / v5 Precision) */
(function () {
  "use strict";

  const STYLE_ID = "bt-papercraft-intro-style";
  const OVERLAY_ID = "btPapercraftIntroOverlay";

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${OVERLAY_ID} {
        position: fixed; inset: 0; z-index: 9990;
        background: #14100D;
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        opacity: 1; transition: opacity 0.45s ease;
        font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif;
      }
      #${OVERLAY_ID}.fade-out { opacity: 0; pointer-events: none; }
      .bt-intro-stage {
        position: relative; width: 100%; height: 100%;
        background: #231D19; overflow: hidden;
      }
      .bt-intro-gl-host { position: absolute; inset: 0; }
      .bt-intro-gl-host canvas { width: 100% !important; height: 100% !important; display: block; }
      .bt-intro-fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 8; }
      .bt-intro-dof-top {
        position: absolute; left: 0; right: 0; top: 0; height: 13%;
        pointer-events: none; z-index: 7; transition: opacity 0.25s;
        backdrop-filter: blur(2.2px); -webkit-backdrop-filter: blur(2.2px);
        mask-image: linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 100%);
        -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 100%);
      }
      .bt-intro-dof-bot {
        position: absolute; left: 0; right: 0; bottom: 0; height: 14%;
        pointer-events: none; z-index: 7; transition: opacity 0.25s;
        backdrop-filter: blur(3.0px); -webkit-backdrop-filter: blur(3.0px);
        mask-image: linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.22) 55%, rgba(0,0,0,0) 100%);
        -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.22) 55%, rgba(0,0,0,0) 100%);
      }
      .bt-intro-cine-top, .bt-intro-cine-bot {
        position: absolute; left: 0; right: 0; height: 0%;
        background: #0D0B0A; pointer-events: none; z-index: 9;
        transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bt-intro-cine-top { top: 0; }
      .bt-intro-cine-bot { bottom: 0; }
      .bt-intro-stage.cinema-bars .bt-intro-cine-top,
      .bt-intro-stage.cinema-bars .bt-intro-cine-bot { height: 8.5%; }
      .bt-intro-flash {
        position: absolute; inset: 0; pointer-events: none; z-index: 10;
        background: radial-gradient(circle at 50% 45%, rgba(255,253,245,0.08) 0%, rgba(255,253,245,0.65) 100%);
        opacity: 0;
      }
      .bt-intro-title-wrap {
        position: absolute; inset: 0; pointer-events: none; z-index: 14;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 22px; padding: 16px;
        opacity: 0; transform: translateY(-22px) scale(1.12);
        transition: opacity 0.38s ease, transform 0.45s cubic-bezier(0.18, 1.32, 0.32, 1);
      }
      .bt-intro-title-wrap.show {
        opacity: 1; transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      .bt-intro-title-plaque {
        background: #F4EDE0; color: #1C1613;
        border: 3.5px solid #1C1613; border-left: 14px solid #B02A24;
        border-radius: 4px 8px 8px 4px;
        padding: 14px 32px;
        box-shadow: 0 18px 40px rgba(10, 6, 4, 0.62), 5px 5px 0 #C8B9A3;
        text-align: center;
      }
      .bt-intro-title-main {
        font-size: clamp(26px, 6.2vw, 48px);
        font-weight: 900; letter-spacing: 2.4px; line-height: 1.05;
        color: #1C1613;
      }
      @keyframes btIntroPulse {
        0%, 100% { transform: translateY(0) scale(1); box-shadow: 0 10px 26px rgba(176, 42, 36, 0.48), 3px 3px 0 #1C1613; }
        50% { transform: translateY(-2px) scale(1.04); box-shadow: 0 14px 34px rgba(235, 195, 76, 0.52), 3px 3px 0 #1C1613; }
      }
      .bt-intro-enter-btn {
        appearance: none; cursor: pointer;
        background: #B02A24; color: #FAF6EE;
        border: 2.5px solid #FAF6EE;
        border-radius: 999px;
        padding: 12px 34px;
        font-family: inherit; font-size: clamp(15px, 3.2vw, 18px);
        font-weight: 900; letter-spacing: 2.2px;
        animation: btIntroPulse 1.75s ease-in-out infinite;
        transition: background 0.18s ease, transform 0.12s ease;
      }
      .bt-intro-enter-btn:hover { background: #C82820; }
      .bt-intro-enter-btn:active { transform: scale(0.96); animation: none; }
      .bt-intro-hud-top {
        position: absolute; top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px;
        z-index: 20; display: flex; align-items: center; justify-content: space-between;
        pointer-events: none; gap: 8px;
      }
      .bt-intro-hud-right { display: flex; align-items: center; gap: 8px; margin-left: auto; pointer-events: auto; }
      .bt-intro-pill {
        appearance: none; cursor: pointer; pointer-events: auto;
        background: rgba(20, 15, 12, 0.72); color: #F5EFE4;
        border: 1.5px solid rgba(245, 239, 228, 0.42); border-radius: 999px;
        padding: 6px 13px; font-family: inherit; font-size: 12px; font-weight: 800;
        backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
      }
      .bt-intro-pill:hover { background: rgba(42, 32, 26, 0.9); }
      .bt-intro-pill.sound-hint {
        background: rgba(176, 42, 36, 0.88); border-color: #F4EDE0;
        display: none;
      }
      .bt-intro-pill.sound-hint.show { display: inline-flex; align-items: center; gap: 4px; }
      .bt-intro-progress {
        position: absolute; left: 0; right: 0; bottom: 0; height: 3px;
        background: rgba(255, 255, 255, 0.14); z-index: 18; pointer-events: none;
      }
      .bt-intro-progress-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #EBC34C, #D9382E);
      }
    `;
    document.head.appendChild(style);
  }

  let activeSession = null;

  function stop(invokeCallback = true) {
    if (!activeSession) return;
    const sess = activeSession;
    activeSession = null;
    sess.cleanup(invokeCallback);
  }

  function play(options = {}) {
    const onFinish = typeof options.onFinish === "function" ? options.onFinish : () => {};

    // Graceful fallback if Three.js failed to load (e.g. offline without CDN cache) or WebGL unavailable
    if (typeof window.THREE === "undefined") {
      onFinish();
      return false;
    }

    if (activeSession) stop(false);
    injectStyles();

    // Pause game BGM while intro plays (restore when finished)
    const prevBgmEnabled = (window.GameSettings && typeof window.GameSettings.get === "function")
      ? window.GameSettings.get().bgm !== false
      : true;
    const prevSfxEnabled = (window.GameSettings && typeof window.GameSettings.get === "function")
      ? window.GameSettings.get().sfx !== false
      : true;
    if (window.BTAudioEngine && typeof window.BTAudioEngine.setEnabled === "function") {
      window.BTAudioEngine.setEnabled(false);
    }

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.innerHTML = `
      <div class="bt-intro-stage" id="btIntroFrame">
        <div class="bt-intro-gl-host" id="btIntroGlHost"></div>
        <div class="bt-intro-dof-top" id="btIntroDofTop"></div>
        <div class="bt-intro-dof-bot" id="btIntroDofBot"></div>
        <canvas class="bt-intro-fx" id="btIntroFx"></canvas>
        <div class="bt-intro-cine-top"></div>
        <div class="bt-intro-cine-bot"></div>
        <div class="bt-intro-flash" id="btIntroFlash"></div>
        <div class="bt-intro-title-wrap" id="btIntroTitleStamp">
          <div class="bt-intro-title-plaque">
            <div class="bt-intro-title-main">BASKETBALL TIME</div>
          </div>
          <button type="button" class="bt-intro-enter-btn" id="btIntroEnterBtn">點擊進行遊戲</button>
        </div>
        <div class="bt-intro-hud-top">
          <button type="button" class="bt-intro-pill sound-hint" id="btIntroSoundHint">🔊 點擊開啟配樂</button>
          <div class="bt-intro-hud-right">
            <button type="button" class="bt-intro-pill" id="btIntroMute" aria-label="音效開關">🔊</button>
            <button type="button" class="bt-intro-pill" id="btIntroSkip">跳過片頭 ▸</button>
          </div>
        </div>
        <div class="bt-intro-progress"><div class="bt-intro-progress-fill" id="btIntroProgFill"></div></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const frameEl = overlay.querySelector("#btIntroFrame");
    const glHost = overlay.querySelector("#btIntroGlHost");
    const fxCanvas = overlay.querySelector("#btIntroFx");
    const pressFlash = overlay.querySelector("#btIntroFlash");
    const titleStamp = overlay.querySelector("#btIntroTitleStamp");
    const enterBtn = overlay.querySelector("#btIntroEnterBtn");
    const dofTop = overlay.querySelector("#btIntroDofTop");
    const dofBot = overlay.querySelector("#btIntroDofBot");
    const btnSkip = overlay.querySelector("#btIntroSkip");
    const btnMute = overlay.querySelector("#btIntroMute");
    const btnSoundHint = overlay.querySelector("#btIntroSoundHint");
    const progFill = overlay.querySelector("#btIntroProgFill");

    const bgmAudio = new Audio("./assets/audio/intro_theme.mp3");
    bgmAudio.preload = "auto";
    bgmAudio.volume = 0.92;

    let idleTime = 0;

    try {
      const PAGE_W = 36.0, PAGE_H = 22.0;
      const RIM_R_X = 12.425;
      const RIM_Y   = 3.10;
      const RIM_Z   = 0.0;
      const RIM_RAD = 0.42;
      const BALL_RAD = 0.22;
      const DUNK_HAND_LOCAL_X = 0.275;
      const DUNK_HAND_LOCAL_Y = 2.20;

      const DURATION = 22.5;
      
      
      
      const fxCtx = fxCanvas.getContext("2d");

      // ============================================================
      // 1. CINEMA SFX + PAGE-TURN FOLEY
      // ============================================================
      const Foley = (() => {
        let ac = null, muted = false, fired = new Set();
        function ensure() {
          if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
          if (ac && ac.state === "suspended") ac.resume().catch(() => {});
          return ac;
        }
        function pageTurn() {
          if (muted) return; const c = ensure(); if (!c) return;
          const dur = 0.40, len = Math.floor(c.sampleRate * dur);
          const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) { const u = i / len; d[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(u * 24)); }
          const src = c.createBufferSource(); src.buffer = buf;
          const bp = c.createBiquadFilter(); bp.type = "bandpass";
          bp.frequency.setValueAtTime(760, c.currentTime);
          bp.frequency.exponentialRampToValueAtTime(2050, c.currentTime + dur * 0.6);
          bp.frequency.exponentialRampToValueAtTime(640, c.currentTime + dur);
          bp.Q.value = 1.25;
          const g = c.createGain(); g.gain.value = 0.24;
          src.connect(bp); bp.connect(g); g.connect(c.destination); src.start();
        }
        function swish(vol = 0.35) {
          if (muted) return; const c = ensure(); if (!c) return;
          const dur = 0.30, len = Math.floor(c.sampleRate * dur);
          const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) { const u = i / len; d[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * (1 - u); }
          const src = c.createBufferSource(); src.buffer = buf;
          const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3400; bp.Q.value = 1.7;
          const g = c.createGain(); g.gain.value = vol;
          src.connect(bp); bp.connect(g); g.connect(c.destination); src.start();
        }
        function rimBoom(vol = 0.48) {
          if (muted) return; const c = ensure(); if (!c) return;
          const osc = c.createOscillator(), g = c.createGain();
          osc.type = "sine"; osc.frequency.setValueAtTime(125, c.currentTime); osc.frequency.exponentialRampToValueAtTime(34, c.currentTime + 0.28);
          g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.34);
          osc.connect(g); g.connect(c.destination); osc.start(); osc.stop(c.currentTime + 0.36);
          const len = Math.floor(c.sampleRate * 0.16);
          const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
          const src = c.createBufferSource(); src.buffer = buf;
          const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200; bp.Q.value = 1.4;
          const ng = c.createGain(); ng.gain.value = vol * 0.65;
          src.connect(bp); bp.connect(ng); ng.connect(c.destination); src.start();
        }
        function squeak() {
          if (muted) return; const c = ensure(); if (!c) return;
          const osc = c.createOscillator(), g = c.createGain();
          osc.type = "triangle"; osc.frequency.setValueAtTime(2400, c.currentTime); osc.frequency.exponentialRampToValueAtTime(1650, c.currentTime + 0.09);
          g.gain.setValueAtTime(0.11, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.10);
          osc.connect(g); g.connect(c.destination); osc.start(); osc.stop(c.currentTime + 0.11);
        }
        function shutter() {
          if (muted) return; const c = ensure(); if (!c) return;
          const len = Math.floor(c.sampleRate * 0.055);
          const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
          const src = c.createBufferSource(); src.buffer = buf;
          const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
          const g = c.createGain(); g.gain.value = 0.22;
          src.connect(hp); hp.connect(g); g.connect(c.destination); src.start();
        }
        const cueList = [
          ["sq1",   1.65, () => squeak()],
          ["sw1",   3.35, () => { swish(0.36); rimBoom(0.18); }],
          ["turn1", 4.55, () => pageTurn()],
          ["sq2",   6.65, () => squeak()],
          ["dunk2", 8.55, () => { rimBoom(0.50); swish(0.32); }],
          ["turn2", 9.95, () => pageTurn()],
          ["cam1", 12.15, () => { rimBoom(0.18); shutter(); }],
          ["cam2", 12.68, () => shutter()],
          ["cam3", 13.28, () => shutter()],
          ["cam4", 13.85, () => shutter()],
          ["turn3",14.60, () => pageTurn()],
          ["sq4",  16.05, () => squeak()],
          ["win4", 18.20, () => { rimBoom(0.58); swish(0.44); }],
          ["title",20.42, () => rimBoom(0.30)]
        ];
        function check(t) { for (const [id, at, fn] of cueList) { if (t >= at && t < at + 0.18 && !fired.has(id)) { fired.add(id); fn(); } } }
        function reset(t = 0) { fired.clear(); for (const [id, at] of cueList) if (at < t - 0.05) fired.add(id); }
        function setMuted(val) { muted = val; bgmAudio.muted = val; }
        return { check, reset, setMuted, isMuted: () => muted };
      })();

      // ============================================================
      // 2. MATTE CARDSTOCK MATERIALS & THICKER SCULPTED SLABS
      // ============================================================
      function makePaperBump() {
        const c = document.createElement("canvas"); c.width = 256; c.height = 256;
        const g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 820; i++) {
          const x = Math.random() * 256, y = Math.random() * 256, l = 3 + Math.random() * 8, a = Math.random() * Math.PI;
          const v = 115 + Math.floor(Math.random() * 26);
          g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.7;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
        return tex;
      }
      const PAPER_BUMP = makePaperBump();

      function makeTex(w, h, drawFn) {
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d");
        const P = {
          layer(fn, fill, sh = "rgba(56,34,20,0.25)", lip = "rgba(255,250,240,0.45)") {
            g.save(); g.shadowColor = sh; g.shadowBlur = 5; g.shadowOffsetX = 2.0; g.shadowOffsetY = 3.0;
            g.fillStyle = fill; g.beginPath(); fn(g); g.fill(); g.restore();
            g.save(); g.strokeStyle = lip; g.lineWidth = 1.4; g.beginPath(); fn(g); g.stroke(); g.restore();
          }
        };
        drawFn(g, w, h, P);
        for (let i = 0; i < Math.floor((w * h) / 360); i++) {
          g.fillStyle = i % 2 === 0 ? "rgba(70,48,32,0.04)" : "rgba(255,252,245,0.06)";
          g.fillRect(Math.random() * w, Math.random() * h, 2.5, 1.1);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
        return tex;
      }

      const matteMat = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.94, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.012 });

      // Thicker sculpted cardstock slabs (0.14m on players so low-angle shots never look paper-thin!)
      function makeCard(w, h, th, tex, edgeHex = "#B8A68E", transparent = false) {
        const geo = new THREE.BoxGeometry(w, h, th);
        const fMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.014, transparent, alphaTest: transparent ? 0.35 : 0 });
        const eMat = transparent ? new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }) : matteMat(edgeHex);
        const m = new THREE.Mesh(geo, [eMat, eMat, eMat, eMat, fMat, fMat]);
        m.castShadow = true; m.receiveShadow = true;
        return m;
      }
      function makeHinged(w, h, th, tex, edgeHex = "#B8A68E", transparent = false, addBaseTab = false) {
        const piv = new THREE.Group();
        const m = makeCard(w, h, th, tex, edgeHex, transparent);
        m.position.y = h / 2;
        piv.add(m);
        if (addBaseTab) {
          // Crisp die-cut paper base stand tab so characters never look disconnected from the floor
          const tab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.04, 0.42), matteMat("#D8C9B2"));
          tab.position.y = 0.02; tab.receiveShadow = true;
          piv.add(tab);
        }
        return piv;
      }
      function makeCross(w, h, th, tex, edgeHex = "#B8A68E") {
        const piv = new THREE.Group();
        const a = makeCard(w, h, th, tex, edgeHex, true);
        const b = makeCard(w, h, th, tex, edgeHex, true);
        a.position.y = h / 2; b.position.y = h / 2; b.rotation.y = Math.PI / 2;
        piv.add(a, b);
        return piv;
      }

      // ============================================================
      // REAL 3D BUILT PAPERCRAFT HOOP (EXACT 3.10m RIM HEIGHT!)
      // ============================================================
      const backboardTex = makeTex(256, 172, (g, w, h) => {
        g.fillStyle = "#F7F3EA"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#2C2623"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
        g.strokeStyle = "#B02A24"; g.lineWidth = 8; g.strokeRect(w * 0.34, h * 0.44, w * 0.32, h * 0.42);
      });

      function make3DHoopAssembly(isRightSide = true) {
        const dir = isRightSide ? -1 : 1;
        const root = new THREE.Group();

        const basePad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.3), matteMat("#334155"));
        basePad.position.set(0, 0.425, 0); basePad.castShadow = true; basePad.receiveShadow = true;
        root.add(basePad);

        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.30, 3.65, 0.30), matteMat("#475569"));
        pole.position.set(dir * 0.25, 1.95, 0); pole.castShadow = true;
        root.add(pole);

        const boom = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 0.26), matteMat("#334155"));
        boom.position.set(dir * 1.28, 3.50, 0); boom.castShadow = true;
        root.add(boom);

        const bbMat = new THREE.MeshStandardMaterial({ map: backboardTex, roughness: 0.88, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.008 });
        const bbSide = matteMat("#CBD5E1");
        const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.22, 2.00), [bbMat, bbMat, bbSide, bbSide, bbSide, bbSide]);
        backboard.position.set(dir * 2.40, 3.55, 0); // World x = ±12.80
        backboard.castShadow = true; backboard.receiveShadow = true;
        root.add(backboard);

        const rimGroup = new THREE.Group();
        rimGroup.position.set(dir * 2.46, RIM_Y, 0); // Exact 3.10m!
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), matteMat("#991B1B"));
        bracket.position.set(dir * 0.08, 0, 0);
        rimGroup.add(bracket);

        const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(RIM_RAD, 0.052, 12, 28), matteMat("#C82820"));
        rimTorus.rotation.x = Math.PI / 2;
        rimTorus.position.set(dir * 0.315, 0, 0); // World x = ±12.425 = RIM_R_X!
        rimTorus.castShadow = true;
        rimGroup.add(rimTorus);

        // Crisp 3D Net with visible diamond strands that physically whip & flare on score!
        const netGroup = new THREE.Group();
        netGroup.position.set(dir * 0.315, -0.02, 0);
        const netMat = new THREE.MeshStandardMaterial({ color: "#FAF6EE", roughness: 0.90, wireframe: true });
        const netOuter = new THREE.Mesh(new THREE.CylinderGeometry(RIM_RAD * 0.96, RIM_RAD * 0.54, 0.56, 12, 4, true), netMat);
        netOuter.position.y = -0.28;
        netGroup.add(netOuter);
        rimGroup.add(netGroup);

        root.add(rimGroup);
        root.userData.rimGroup = rimGroup;
        root.userData.netGroup = netGroup;
        return root;
      }

      // ============================================================
      // 3. THREE.JS SCENE, CLEAN SHADOW LIGHTS + ACT 3 SUBJECT FLASH LIGHT!
      // ============================================================
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#DDD0BC");

      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      glHost.appendChild(renderer.domElement);

      const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.25, 160);
      const hemi = new THREE.HemisphereLight("#FFF6E6", "#8B6C58", 0.70); scene.add(hemi);
      const fill = new THREE.DirectionalLight("#FFF3DC", 0.34); fill.position.set(0, 14, 24); scene.add(fill);
      const key = new THREE.DirectionalLight("#FFD7A3", 1.22);
      key.position.set(-16, 16, 12);
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 2; key.shadow.camera.far = 68;
      key.shadow.camera.left = -22; key.shadow.camera.right = 22;
      key.shadow.camera.top = 22; key.shadow.camera.bottom = -22;
      key.shadow.bias = -0.0005; key.shadow.normalBias = 0.025;
      scene.add(key);

      // Dedicated 3D Flash PointLight for Act 3 so flashes ILLUMINATE the protagonist instead of blinding the screen!
      const subjectFlashLight = new THREE.PointLight("#FFFDF4", 0, 22, 1.5);
      subjectFlashLight.position.set(0.5, 3.6, 5.2);
      scene.add(subjectFlashLight);

      // ============================================================
      // 4. 1:1 FIBA COURT SPREADS + 3D 180° TURNING BOOK PAGE
      // ============================================================
      function makeCourtSpreadTex(mode) {
        return makeTex(1440, 880, (g, w, h, P) => {
          const wx = (x) => ((x + PAGE_W / 2) / PAGE_W) * w;
          const wz = (z) => ((z + PAGE_H / 2) / PAGE_H) * h;
          const sx = (d) => (d / PAGE_W) * w;
          const sz = (d) => (d / PAGE_H) * h;

          if (mode === "SIGNING") {
            g.fillStyle = "#2A2422"; g.fillRect(0, 0, w, h);
            P.layer(c => c.rect(wx(-13), wz(-7), sx(26), sz(14)), "#7F1D1D");
            P.layer(c => c.rect(wx(-11.5), wz(-5.8), sx(23), sz(11.6)), "#992520");
            g.strokeStyle = "#E5B95C"; g.lineWidth = 4; g.strokeRect(wx(-11), wz(-5.3), sx(22), sz(10.6));
          } else {
            const isPro = mode === "PRO_FINAL";
            g.fillStyle = isPro ? "#202838" : "#E8DEC9"; g.fillRect(0, 0, w, h);
            if (isPro) P.layer(c => c.rect(wx(-15.8), wz(-8.8), sx(31.6), sz(17.6)), "#8C221E");
            P.layer(c => c.rect(wx(-14), wz(-7.5), sx(28), sz(15)), isPro ? "#D8A96B" : "#DCAD73");
            g.strokeStyle = "rgba(120,76,36,0.16)"; g.lineWidth = 2;
            for (let z = -7.0; z <= 7.0; z += 0.75) { g.beginPath(); g.moveTo(wx(-14), wz(z)); g.lineTo(wx(14), wz(z)); g.stroke(); }

            const lineCol = isPro ? "#FAF5EB" : "#4A3222";
            const paintCol = isPro ? "rgba(176,42,36,0.82)" : (mode === "HS_FINAL" ? "rgba(176,42,36,0.34)" : "rgba(176,42,36,0.18)");
            g.strokeStyle = lineCol; g.lineWidth = 4.2;

            g.fillStyle = paintCol;
            g.fillRect(wx(-14), wz(-2.45), sx(5.8), sz(4.9)); g.fillRect(wx(8.2), wz(-2.45), sx(5.8), sz(4.9));
            g.strokeRect(wx(-14), wz(-2.45), sx(5.8), sz(4.9)); g.strokeRect(wx(8.2), wz(-2.45), sx(5.8), sz(4.9));
            g.strokeRect(wx(-14), wz(-7.5), sx(28), sz(15));
            g.beginPath(); g.moveTo(wx(0), wz(-7.5)); g.lineTo(wx(0), wz(7.5)); g.stroke();
            if (isPro) { g.fillStyle = "#B02A24"; g.beginPath(); g.arc(wx(0), wz(0), sx(1.8), 0, Math.PI * 2); g.fill(); }
            g.beginPath(); g.arc(wx(0), wz(0), sx(1.8), 0, Math.PI * 2); g.stroke();
            g.beginPath(); g.arc(wx(-8.2), wz(0), sx(1.8), 0, Math.PI * 2); g.stroke();
            g.beginPath(); g.arc(wx(8.2), wz(0), sx(1.8), 0, Math.PI * 2); g.stroke();
            g.beginPath(); g.arc(wx(-RIM_R_X), wz(0), sx(1.25), -Math.PI / 2, Math.PI / 2); g.stroke();
            g.beginPath(); g.arc(wx(RIM_R_X), wz(0), sx(1.25), Math.PI / 2, Math.PI * 1.5); g.stroke();

            const a3 = Math.asin(6.6 / 6.75);
            g.beginPath(); g.moveTo(wx(-14), wz(-6.6)); g.lineTo(wx(-RIM_R_X + Math.cos(a3) * 6.75), wz(-6.6)); g.arc(wx(-RIM_R_X), wz(0), sx(6.75), -a3, a3); g.lineTo(wx(-14), wz(6.6)); g.stroke();
            g.beginPath(); g.moveTo(wx(14), wz(-6.6)); g.lineTo(wx(RIM_R_X - Math.cos(a3) * 6.75), wz(-6.6)); g.arc(wx(RIM_R_X), wz(0), sx(6.75), Math.PI + a3, Math.PI - a3, true); g.lineTo(wx(14), wz(6.6)); g.stroke();
          }
          g.strokeStyle = "rgba(28,22,18,0.28)"; g.lineWidth = 4;
          g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
        });
      }

      const spreadTex = [makeCourtSpreadTex("SOLO"), makeCourtSpreadTex("HS_FINAL"), makeCourtSpreadTex("SIGNING"), makeCourtSpreadTex("PRO_FINAL")];
      const floorMat = new THREE.MeshStandardMaterial({ map: spreadTex[0], roughness: 0.95, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.015 });
      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), floorMat);
      floorMesh.rotation.x = -Math.PI / 2; floorMesh.receiveShadow = true; scene.add(floorMesh);

      const outerPad = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 100),
        new THREE.MeshStandardMaterial({ color: "#DFD3BE", roughness: 0.97, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.01 })
      );
      outerPad.rotation.x = -Math.PI / 2; outerPad.position.y = -0.06; outerPad.receiveShadow = true; scene.add(outerPad);

      const pagePivot = new THREE.Group(); pagePivot.position.set(0, 0.05, 0);
      const pageLeafTex = makeTex(512, 640, (g, w, h) => {
        g.fillStyle = "#EFE6D5"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(92,68,48,0.22)"; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24);
      });
      const pageLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(PAGE_W / 2, 0.07, PAGE_H),
        new THREE.MeshStandardMaterial({ map: pageLeafTex, roughness: 0.94, metalness: 0, bumpMap: PAPER_BUMP, bumpScale: 0.014 })
      );
      pageLeaf.position.x = PAGE_W / 4; pageLeaf.castShadow = true; pageLeaf.receiveShadow = true;
      pagePivot.add(pageLeaf); pagePivot.visible = false; scene.add(pagePivot);

      // ============================================================
      // 5. PRECISION-CALIBRATED PLAYER & ACT 3 SIGNING PORTRAIT ART
      // ============================================================
      const hsWallTex = makeTex(1024, 384, (g, w, h, P) => {
        g.fillStyle = "#EAE0CC"; g.fillRect(0, 0, w, h);
        P.layer(c => c.rect(0, h * 0.62, w, h * 0.38), "#C89861");
        P.layer(c => c.rect(0, 0, w, h * 0.14), "#6B4E3B");
        for (let i = 0; i < 6; i++) {
          const wx = 44 + i * 160, wy = h * 0.20, ww = 124, wh = h * 0.36;
          P.layer(c => c.rect(wx, wy, ww, wh), "#F9D796");
          g.strokeStyle = "#5B4030"; g.lineWidth = 5; g.strokeRect(wx, wy, ww, wh);
        }
      });
      const hsBleacherTex = makeTex(512, 220, (g, w, h, P) => {
        g.fillStyle = "#D8C6AB"; g.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) {
          const ry = h * 0.16 + r * (h * 0.21);
          P.layer(c => c.rect(8, ry, w - 16, h * 0.16), r % 2 === 0 ? "#C49763" : "#B58550");
          for (let x = 28 + (r % 2) * 18; x < w - 28; x += 44) {
            const col = (x + r * 13) % 3 === 0 ? "#B02A24" : ((x + r) % 2 === 0 ? "#166534" : "#475569");
            P.layer(c => { c.arc(x, ry - 7, 8, 0, Math.PI * 2); c.rect(x - 10, ry, 20, 15); }, col);
          }
        }
      });
      const ballRackTex = makeTex(220, 180, (g, w, h, P) => {
        g.clearRect(0, 0, w, h);
        P.layer(c => c.rect(20, 40, w - 40, 14), "#475569"); P.layer(c => c.rect(20, 110, w - 40, 14), "#475569");
        P.layer(c => c.rect(24, 34, 14, 140), "#334155"); P.layer(c => c.rect(w - 38, 34, 14, 140), "#334155");
        for (let i = 0; i < 3; i++) { P.layer(c => c.arc(58 + i * 52, 26, 20, 0, Math.PI * 2), "#C65D2E"); P.layer(c => c.arc(58 + i * 52, 96, 20, 0, Math.PI * 2), "#C65D2E"); }
      });

      // Player poses with EXACT known hand coordinates (DUNK hand at px 160, py 28 on 240x340!)
      function makePlayerTex(jerseyCol, numStr, pose = "STAND", faceRight = true) {
        return makeTex(240, 340, (g, w, h, P) => {
          g.clearRect(0, 0, w, h);
          const cx = w * 0.5;
          g.save();
          if (!faceRight) { g.translate(w, 0); g.scale(-1, 1); }

          P.layer(c => c.roundRect(cx - 28, h - 16, 56, 13, 4), "#D8C9B2");
          P.layer(c => {
            if (pose === "DUNK") { c.roundRect(cx - 38, h - 140, 22, 86, 8); c.roundRect(cx + 10, h - 128, 22, 84, 8); }
            else if (pose === "JUMP") { c.roundRect(cx - 26, h - 122, 20, 88, 7); c.roundRect(cx + 6, h - 112, 20, 84, 7); }
            else if (pose === "DRIVE") { c.roundRect(cx - 44, h - 112, 22, 96, 7); c.roundRect(cx + 18, h - 102, 22, 88, 7); }
            else { c.roundRect(cx - 24, h - 108, 20, 94, 7); c.roundRect(cx + 6, h - 108, 20, 94, 7); }
          }, "#E6BEA0");
          P.layer(c => {
            if (pose === "DUNK") { c.roundRect(cx - 42, h - 62, 34, 18, 5); c.roundRect(cx + 10, h - 50, 34, 18, 5); }
            else { c.roundRect(cx - 36, h - 28, 32, 18, 5); c.roundRect(cx + 6, h - 28, 32, 18, 5); }
          }, "#F6F1E7");
          P.layer(c => c.roundRect(cx - 32, h - 156, 64, 52, 8), jerseyCol);
          P.layer(c => { c.moveTo(cx - 29, h - 228); c.lineTo(cx + 29, h - 228); c.lineTo(cx + 26, h - 148); c.lineTo(cx - 26, h - 148); c.closePath(); }, jerseyCol);
          g.strokeStyle = "#F7F2E8"; g.lineWidth = 4; g.strokeRect(cx - 20, h - 220, 40, 62);
          g.fillStyle = "#F7F2E8"; g.font = "900 30px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(numStr, cx, h - 188);

          // Arms: DUNK hand explicitly anchored at (160, 28) -> exact rim alignment!
          P.layer(c => {
            if (pose === "DUNK") {
              c.moveTo(cx + 18, h - 216); c.lineTo(150, 22); c.lineTo(170, 24); c.lineTo(cx + 34, h - 208); c.closePath();
              c.arc(160, 28, 12, 0, Math.PI * 2); // exact dunking palm!
              c.roundRect(cx - 50, h - 222, 18, 66, 8);
            } else if (pose === "JUMP") {
              c.roundRect(cx + 12, h - 300, 17, 82, 7);
              c.roundRect(cx - 30, h - 274, 16, 62, 7);
            } else if (pose === "DEFEND") {
              c.roundRect(cx - 46, h - 292, 17, 82, 7); c.roundRect(cx + 28, h - 292, 17, 82, 7);
            } else if (pose === "DRIVE") {
              c.roundRect(cx + 22, h - 196, 17, 68, 7); c.roundRect(cx - 38, h - 220, 17, 64, 7);
            } else {
              c.roundRect(cx - 40, h - 220, 17, 70, 7); c.roundRect(cx + 23, h - 220, 17, 70, 7);
            }
          }, "#E6BEA0");

          P.layer(c => c.arc(cx, h - 256, 24, 0, Math.PI * 2), "#E6BEA0");
          P.layer(c => {
            c.moveTo(cx - 25, h - 260); c.lineTo(cx - 32, h - 278); c.lineTo(cx - 13, h - 286);
            c.lineTo(cx - 2, h - 298); c.lineTo(cx + 12, h - 286); c.lineTo(cx + 28, h - 290);
            c.lineTo(cx + 28, h - 266); c.lineTo(cx + 20, h - 252); c.lineTo(cx + 8, h - 268);
            c.lineTo(cx - 8, h - 266); c.lineTo(cx - 21, h - 252); c.closePath();
          }, "#231C18");
          g.fillStyle = "#231C18"; g.fillRect(cx + 2, h - 258, 9, 4.5); g.fillRect(cx + 14, h - 258, 7, 4.5);
          g.restore();
        });
      }

      // DEDICATED HEROIC ACT 3 SIGNING PORTRAIT (3.55m tall front-and-center protagonist holding golden pen & contract!)
      const signingHeroTex = makeTex(340, 440, (g, w, h, P) => {
        g.clearRect(0, 0, w, h);
        const cx = w * 0.48;
        // Crisp dark tailored draft-day suit trousers & shoes
        P.layer(c => { c.roundRect(cx - 42, h - 150, 36, 134, 8); c.roundRect(cx + 8, h - 150, 36, 134, 8); }, "#1E2430");
        // Sharp tailored navy-charcoal draft blazer with crimson tie & white shirt!
        P.layer(c => {
          c.moveTo(cx - 64, h - 292); c.lineTo(cx + 64, h - 292);
          c.lineTo(cx + 52, h - 140); c.lineTo(cx - 52, h - 140); c.closePath();
        }, "#1E293B");
        // Crisp white dress shirt V + crimson tie
        P.layer(c => { c.moveTo(cx - 24, h - 292); c.lineTo(cx + 24, h - 292); c.lineTo(cx, h - 220); c.closePath(); }, "#FAF6EE");
        P.layer(c => { c.moveTo(cx - 7, h - 284); c.lineTo(cx + 7, h - 284); c.lineTo(cx + 10, h - 216); c.lineTo(cx, h - 204); c.lineTo(cx - 10, h - 216); c.closePath(); }, "#B02A24");
        // Left hand holding open Pro Contract folder clearly visible in front!
        P.layer(c => c.roundRect(cx - 92, h - 218, 94, 72, 6), "#FAF5EB");
        g.fillStyle = "#B02A24"; g.fillRect(cx - 82, h - 206, 74, 10);
        g.fillStyle = "#57534E"; g.fillRect(cx - 82, h - 188, 62, 5); g.fillRect(cx - 82, h - 176, 54, 5);
        // Signature stroke + wax seal on contract
        g.strokeStyle = "#1C1917"; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(cx - 78, h - 160); g.quadraticCurveTo(cx - 54, h - 172, cx - 32, h - 158); g.stroke();
        P.layer(c => c.arc(cx - 16, h - 164, 9, 0, Math.PI * 2), "#B02A24");
        // Right arm & hand clearly holding a GOLDEN FOUNTAIN PEN signing onto the contract!
        P.layer(c => { c.moveTo(cx + 50, h - 278); c.lineTo(cx + 88, h - 212); c.lineTo(cx + 18, h - 170); c.lineTo(cx + 8, h - 190); c.lineTo(cx + 58, h - 220); c.lineTo(cx + 34, h - 266); c.closePath(); }, "#1E293B");
        P.layer(c => c.arc(cx + 8, h - 176, 15, 0, Math.PI * 2), "#E6BEA0");
        // Golden pen angled sharply onto the signature line!
        g.strokeStyle = "#EAB308"; g.lineWidth = 7; g.lineCap = "round";
        g.beginPath(); g.moveTo(cx + 28, h - 206); g.lineTo(cx - 26, h - 162); g.stroke();
        g.strokeStyle = "#1C1917"; g.lineWidth = 2; g.stroke();
        // Confident 90s manga protagonist head & fierce proud expression!
        P.layer(c => c.arc(cx, h - 332, 38, 0, Math.PI * 2), "#E6BEA0");
        P.layer(c => {
          c.moveTo(cx - 40, h - 338); c.lineTo(cx - 50, h - 366); c.lineTo(cx - 20, h - 380);
          c.lineTo(cx - 2, h - 398); c.lineTo(cx + 20, h - 378); c.lineTo(cx + 46, h - 384);
          c.lineTo(cx + 44, h - 346); c.lineTo(cx + 32, h - 326); c.lineTo(cx + 14, h - 350);
          c.lineTo(cx - 14, h - 348); c.lineTo(cx - 34, h - 326); c.closePath();
        }, "#231C18");
        // Expressive eyes, strong brows & confident grin!
        g.fillStyle = "#231C18";
        g.fillRect(cx - 20, h - 338, 13, 5); g.fillRect(cx + 8, h - 338, 13, 5);
        g.strokeStyle = "#231C18"; g.lineWidth = 3.5;
        g.beginPath(); g.arc(cx, h - 318, 11, 0.15, Math.PI - 0.15); g.stroke();
      });

      const pressBackdropTex = makeTex(900, 340, (g, w, h, P) => {
        g.fillStyle = "#1B2230"; g.fillRect(0, 0, w, h);
        P.layer(c => c.rect(0, 0, w, 48), "#8F221D");
        P.layer(c => c.rect(0, h - 32, w, 32), "#B5832D");
        g.fillStyle = "rgba(250,245,235,0.78)"; g.font = "900 26px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("PRO BASKETBALL LEAGUE · OFFICIAL SIGNING", w / 2, 24);
      });
      const signingDeskTex = makeTex(420, 140, (g, w, h, P) => {
        P.layer(c => c.rect(0, 0, w, h), "#543825");
        P.layer(c => c.rect(14, 14, w - 28, h - 28), "#432B1C");
        P.layer(c => c.roundRect(w * 0.28, h * 0.28, w * 0.44, h * 0.44, 6), "#F4EDE0");
        g.fillStyle = "#B02A24"; g.font = "900 22px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("PRO CONTRACT", w / 2, h / 2);
      });
      const proJerseyFrameTex = makeTex(240, 300, (g, w, h, P) => {
        g.clearRect(0, 0, w, h); P.layer(c => c.roundRect(14, 10, w - 28, h - 20, 8), "#1C1917");
        P.layer(c => c.roundRect(24, 20, w - 48, h - 40, 4), "#F4EDE0");
        P.layer(c => { c.moveTo(w*0.26, 56); c.lineTo(w*0.74, 56); c.lineTo(w*0.70, 240); c.lineTo(w*0.30, 240); c.closePath(); }, "#B02A24");
        g.strokeStyle = "#EAB308"; g.lineWidth = 5; g.strokeRect(w*0.34, 72, w*0.32, 150);
        g.fillStyle = "#FAF5EB"; g.font = "900 58px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("10", w / 2, 150);
      });
      const cameraRigTex = makeTex(180, 220, (g, w, h, P) => {
        g.clearRect(0, 0, w, h);
        P.layer(c => { c.moveTo(w*0.48, 86); c.lineTo(w*0.20, h); c.lineTo(w*0.30, h); c.lineTo(w*0.50, 96); c.lineTo(w*0.70, h); c.lineTo(w*0.80, h); c.closePath(); }, "#334155");
        P.layer(c => c.roundRect(38, 36, 104, 62, 8), "#1E293B");
        P.layer(c => c.arc(90, 66, 22, 0, Math.PI * 2), "#94A3B8");
        P.layer(c => c.roundRect(66, 14, 48, 22, 4), "#FDE68A");
      });
      const proStandTex = makeTex(768, 320, (g, w, h, P) => {
        g.fillStyle = "#263042"; g.fillRect(0, 0, w, h);
        P.layer(c => c.rect(0, h * 0.48, w, 24), "#B02A24"); P.layer(c => c.rect(0, h * 0.88, w, 22), "#D69B38");
        [h*0.12, h*0.28, h*0.62, h*0.76].forEach((ty, ti) => {
          P.layer(c => c.rect(0, ty, w, 34), ti % 2 === 0 ? "#364359" : "#2D384B");
          for (let x = 18; x < w - 18; x += 26) {
            g.fillStyle = (x * 3 + ti) % 5 === 0 ? "#D69B38" : ((x + ti) % 4 === 0 ? "#C43B33" : "#CBD5E1");
            g.beginPath(); g.arc(x, ty + 14, 6, 0, Math.PI * 2); g.fill(); g.fillRect(x - 7, ty + 20, 14, 12);
          }
        });
      });
      function makeTrophyTex(isGold) {
        return makeTex(256, 360, (g, w, h, P) => {
          g.clearRect(0, 0, w, h);
          P.layer(c => c.roundRect(w*0.20, h*0.74, w*0.60, h*0.24, 6), "#231C18");
          P.layer(c => c.rect(w*0.30, h*0.82, w*0.40, h*0.08), isGold ? "#E4B24A" : "#CBD5E1");
          P.layer(c => { c.moveTo(w*0.38,h*0.74); c.lineTo(w*0.43,h*0.42); c.lineTo(w*0.57,h*0.42); c.lineTo(w*0.62,h*0.74); c.closePath(); }, isGold ? "#D69B38" : "#94A3B8");
          P.layer(c => c.arc(w*0.50, h*0.28, w*0.25, 0, Math.PI * 2), isGold ? "#F2C65A" : "#E2E8F0");
          g.strokeStyle = isGold ? "#8C5D1A" : "#475569"; g.lineWidth = 4;
          g.beginPath(); g.moveTo(w*0.25, h*0.28); g.lineTo(w*0.75, h*0.28); g.moveTo(w*0.50, h*0.03); g.lineTo(w*0.50, h*0.53); g.stroke();
        });
      }

      const boardCanvas = document.createElement("canvas"); boardCanvas.width = 512; boardCanvas.height = 220;
      const boardCtx = boardCanvas.getContext("2d");
      const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.encoding = THREE.sRGBEncoding;
      let lastBoardKey = "";
      function updateBoard(keyStr, title, clk, sc, isRed) {
        if (keyStr === lastBoardKey) return;
        lastBoardKey = keyStr;
        const g = boardCtx;
        g.fillStyle = "#1E1B1A"; g.fillRect(0, 0, 512, 220);
        g.strokeStyle = "#D69B38"; g.lineWidth = 9; g.strokeRect(8, 8, 496, 204);
        g.fillStyle = "#B02A24"; g.fillRect(14, 14, 484, 42);
        g.fillStyle = "#FAF5EB"; g.font = "900 24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(title, 256, 35);
        g.fillStyle = isRed ? "#EF4444" : "#F4D06F"; g.font = "900 44px monospace"; g.fillText(clk, 256, 102);
        g.fillStyle = "#FAF5EB"; g.font = "900 58px sans-serif"; g.fillText(sc, 256, 168);
        boardTex.needsUpdate = true;
      }

      // ============================================================
      // 6. POPULATE ALL 4 CHAPTERS (ZERO CLIPPING, ZERO FLOATING!)
      // ============================================================
      const allPieces = [];
      function addPiece(obj, x, z, rotY, riseAt, foldAt, dur = 0.60) {
        obj.position.set(x, 0, z); obj.rotation.y = rotY; obj.rotation.x = -Math.PI / 2;
        obj.userData.riseAt = riseAt; obj.userData.foldAt = foldAt; obj.userData.dur = dur;
        scene.add(obj); allPieces.push(obj);
        return obj;
      }

      const heroDriveTex = makePlayerTex("#B02A24", "10", "DRIVE", true);
      const heroJumpTex  = makePlayerTex("#B02A24", "10", "JUMP",  true);
      const heroDunkTex  = makePlayerTex("#B02A24", "10", "DUNK",  true);
      const mate4Tex     = makePlayerTex("#B02A24", "4",  "DRIVE", true);
      const mate7Tex     = makePlayerTex("#B02A24", "7",  "STAND", true);
      const rival7Tex    = makePlayerTex("#166534", "7",  "DEFEND", false);
      const rival15Tex   = makePlayerTex("#166534", "15", "DEFEND", false);
      const proDef34Tex  = makePlayerTex("#1E40AF", "34", "DEFEND", false);
      const proDef21Tex  = makePlayerTex("#1E40AF", "21", "DEFEND", false);

      // ACT 1: Solo Practice -> Jump Shot Swish through 3.10m 3D Rim
      addPiece(makeHinged(28, 6.0, 0.16, hsWallTex, "#B7A286"), 0, -9.2, 0, 0.15, 4.25, 0.70);
      const a1HoopR = addPiece(make3DHoopAssembly(true), 15.2, 0, 0, 0.35, 4.20, 0.62);
      addPiece(makeHinged(2.6, 2.0, 0.10, ballRackTex, "#475569", true), 2.5, -5.8, 0.18, 0.55, 4.15, 0.58);
      const a1Drive = addPiece(makeHinged(1.55, 2.15, 0.14, heroDriveTex, "#B8A68E", true, true), 0.5, 1.4, -0.18, 0.65, 2.18, 0.52);
      const a1Jump  = addPiece(makeHinged(1.60, 2.25, 0.14, heroJumpTex,  "#B8A68E", true, false), 6.2, 0.8, -0.15, 2.15, 4.15, 0.28);

      // ACT 2: Teamwork + Exact Hand-on-Rim Poster Dunk OVER Rival #7!
      addPiece(makeHinged(28, 5.2, 0.16, hsWallTex, "#B7A286"), 0, -9.5, 0, 5.15, 9.75, 0.65);
      addPiece(makeHinged(11, 2.9, 0.14, hsBleacherTex, "#A68964"), -7.5, -8.2, 0.12, 5.25, 9.70, 0.60);
      addPiece(makeHinged(11, 2.9, 0.14, hsBleacherTex, "#A68964"),  7.5, -8.2, -0.12, 5.30, 9.70, 0.60);
      addPiece(make3DHoopAssembly(false), -15.2, 0, 0, 5.35, 9.65, 0.60);
      const a2HoopR = addPiece(make3DHoopAssembly(true), 15.2, 0, 0, 5.35, 9.65, 0.60);
      const a2Hero  = addPiece(makeHinged(1.55, 2.15, 0.14, heroDriveTex, "#B8A68E", true, true), 0.5, 1.0, -0.15, 5.45, 7.65, 0.48);
      const a2Dunk  = addPiece(makeHinged(1.65, 2.40, 0.14, heroDunkTex,  "#B8A68E", true, false), 9.4, 0.0, -0.18, 7.60, 9.65, 0.25);
      const a2Mate4 = addPiece(makeHinged(1.55, 2.15, 0.14, mate4Tex, "#B8A68E", true, true),     8.2, 4.6, 0.15, 5.55, 9.60, 0.52);
      const a2Mate7 = addPiece(makeHinged(1.55, 2.15, 0.14, mate7Tex, "#B8A68E", true, true),     3.0, -3.5, 0, 5.60, 9.60, 0.52);
      const a2Rival1= addPiece(makeHinged(1.62, 2.28, 0.14, rival7Tex, "#334155", true, true),   11.1, -0.35, 0.12, 5.55, 9.10, 0.52);
      const a2Rival2= addPiece(makeHinged(1.58, 2.20, 0.14, rival15Tex, "#334155", true, true),   6.8, 0.6, 0.10, 5.62, 9.10, 0.52);
      const a2Cup   = addPiece(makeCross(3.5, 4.6, 0.10, makeTrophyTex(false), "#94A3B8"),        0.0, 0.2, 0, 8.85, 9.75, 0.58);

      // ACT 3: COMPLETELY REDESIGNED HERO-FOCUSED PRO CONTRACT SIGNING!
      // Hero is HUGE (3.55m tall!), positioned IN FRONT of the low desk (z = +0.55 vs desk z = -0.55)!
      addPiece(makeHinged(24, 6.2, 0.16, pressBackdropTex, "#1E293B"), 0, -8.2, 0, 10.62, 14.35, 0.60);
      addPiece(makeHinged(6.8, 1.35, 0.20, signingDeskTex, "#4A301F"), 0, -0.55, 0, 10.75, 14.30, 0.55);
      addPiece(makeHinged(2.4, 3.0, 0.10, proJerseyFrameTex, "#1C1917", true), 4.2, -1.6, -0.28, 11.00, 14.25, 0.55);
      // Camera rigs pushed far to the sides so they frame without stealing attention!
      addPiece(makeHinged(1.8, 2.3, 0.08, cameraRigTex, "#334155", true), -8.8, 3.2, 0.50, 10.95, 14.20, 0.52);
      addPiece(makeHinged(1.8, 2.3, 0.08, cameraRigTex, "#334155", true),  8.8, 3.2, -0.50, 11.00, 14.20, 0.52);
      // HERO FRONT & CENTER: 3.55m tall sculpted cardstock protagonist signing contract right in front of camera!
      const a3Hero = addPiece(makeHinged(2.70, 3.55, 0.14, signingHeroTex, "#B8A68E", true, true), -0.15, 0.55, 0.08, 10.80, 14.30, 0.52);

      // ACT 4 & 5: GAME 7 BUZZER-BEATER -> Crossover Past 2 Defenders -> EXACT HAND-ON-RIM 0.3s SLOW-MO SLAM!
      addPiece(makeHinged(22, 7.0, 0.16, proStandTex, "#1E293B"), 0, -10.5, 0, 15.25, 99, 0.65);
      addPiece(makeHinged(14, 6.4, 0.16, proStandTex, "#1E293B"), -14.2, -7.8, 0.42, 15.35, 99, 0.65);
      addPiece(makeHinged(14, 6.4, 0.16, proStandTex, "#1E293B"),  14.2, -7.8, -0.42, 15.40, 99, 0.65);
      addPiece(make3DHoopAssembly(false), -15.2, 0, 0, 15.40, 99, 0.60);
      const a4HoopR = addPiece(make3DHoopAssembly(true), 15.2, 0, 0, 15.40, 99, 0.60);
      const a4Drive = addPiece(makeHinged(1.58, 2.18, 0.14, heroDriveTex, "#B8A68E", true, true), 0.2, 1.2, -0.15, 15.45, 16.86, 0.40);
      const a4Dunk  = addPiece(makeHinged(1.65, 2.40, 0.14, heroDunkTex,  "#B8A68E", true, false), 9.4, 0.0, -0.18, 16.80, 19.25, 0.24);
      const a4Def1  = addPiece(makeHinged(1.62, 2.26, 0.14, proDef34Tex, "#94A3B8", true, true),   4.6, 0.6, 0.12, 15.50, 19.10, 0.50);
      const a4Def2  = addPiece(makeHinged(1.68, 2.34, 0.14, proDef21Tex, "#94A3B8", true, true),  11.0, -0.35, 0.14, 15.55, 19.10, 0.50);
      const a4Trophy= addPiece(makeCross(4.6, 6.2, 0.10, makeTrophyTex(true), "#B45309"),          0.0, 0.4, 0, 19.05, 99, 0.72);

      const jumboGroup = new THREE.Group();
      jumboGroup.add(makeCard(7.4, 3.2, 0.32, boardTex, "#181614"));
      jumboGroup.position.set(0, 18, -4.0);
      scene.add(jumboGroup);

      const ball = new THREE.Mesh(
        new THREE.IcosahedronGeometry(BALL_RAD, 2),
        new THREE.MeshStandardMaterial({ color: "#C65D2E", roughness: 0.88, metalness: 0, flatShading: true })
      );
      ball.castShadow = true; scene.add(ball);

      // Sakura & Confetti
      const sakura = [];
      const sMat = new THREE.MeshStandardMaterial({ color: "#F4B8C8", roughness: 0.92, side: THREE.DoubleSide });
      for (let i = 0; i < 34; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), sMat);
        m.userData = { bx: -12 + (i * 0.71) % 24, by: 2 + (i * 0.53) % 8, bz: -6 + (i * 0.89) % 12, sp: 1.0 + (i % 4) * 0.3, ph: i * 1.2 };
        m.visible = false; scene.add(m); sakura.push(m);
      }
      const confetti = [];
      const cMats = ["#EAB308", "#B02A24", "#FAF5EB"].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }));
      for (let i = 0; i < 84; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.22), cMats[i % 3]);
        m.userData = { bx: -12 + (i * 0.63) % 24, by: 9 + (i * 0.47) % 8, bz: -6 + (i * 0.83) % 12, sp: 1.9 + (i % 5) * 0.38, ph: i * 0.9 };
        m.visible = false; scene.add(m); confetti.push(m);
      }

      // ============================================================
      // 7. ANIME SPEEDLINES, MOTION BLUR & SHOCKWAVE OVERLAY
      // ============================================================
      function drawAnimeFX(t, speedIntensity, shockProgress, focusX = 0.56, focusY = 0.42) {
        const w = fxCanvas.width, h = fxCanvas.height;
        fxCtx.clearRect(0, 0, w, h);
        if (speedIntensity > 0.02) {
          fxCtx.save();
          const cx = w * focusX, cy = h * focusY, diag = Math.hypot(w, h);
          const count = Math.floor(22 + speedIntensity * 42);
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + Math.sin(t * 24 + i) * 0.03;
            const inner = diag * (0.20 + (1 - speedIntensity) * 0.16 + ((i * 19) % 10) * 0.012);
            const outer = diag * 0.65;
            fxCtx.strokeStyle = i % 5 === 0
              ? `rgba(176, 42, 36, ${(speedIntensity * 0.50).toFixed(3)})`
              : `rgba(28, 22, 18, ${(speedIntensity * 0.42).toFixed(3)})`;
            fxCtx.lineWidth = (i % 3 === 0 ? 3.0 : 1.5) * (w / 960);
            fxCtx.beginPath();
            fxCtx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
            fxCtx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
            fxCtx.stroke();
          }
          fxCtx.strokeStyle = `rgba(255, 248, 232, ${(speedIntensity * 0.22).toFixed(3)})`;
          fxCtx.lineWidth = 2.0 * (w / 960);
          for (let k = 0; k < 10; k++) {
            const y = ((k * 0.11 + t * 0.3) % 1) * h;
            const x0 = ((k * 0.27 + t * 2.8) % 1.3 - 0.15) * w;
            fxCtx.beginPath(); fxCtx.moveTo(x0, y); fxCtx.lineTo(x0 + w * 0.22 * speedIntensity, y); fxCtx.stroke();
          }
          fxCtx.restore();
        }
        if (shockProgress > 0 && shockProgress < 1) {
          fxCtx.save();
          const cx = w * focusX, cy = h * focusY, r = shockProgress * Math.min(w, h) * 0.58;
          const a = Math.pow(1 - shockProgress, 1.5);
          fxCtx.strokeStyle = `rgba(253, 224, 71, ${(a * 0.85).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(2, (1 - shockProgress) * 13);
          fxCtx.beginPath(); fxCtx.arc(cx, cy, r, 0, Math.PI * 2); fxCtx.stroke();
          fxCtx.strokeStyle = `rgba(176, 42, 36, ${(a * 0.65).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(1.5, (1 - shockProgress) * 7);
          fxCtx.beginPath(); fxCtx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); fxCtx.stroke();
          fxCtx.restore();
        }
      }

      // ============================================================
      // 8. PRECISION CONTACT CHOREOGRAPHY & CINEMA CAMERA
      // ============================================================
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const lerp = (a, b, u) => a + (b - a) * u;
      const easeInOut = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

      // 0.30s Slow-Mo (17.90s -> 18.20s) + 90ms Hitstop (18.20s -> 18.29s) on Game 7 Slam!
      function toCinemaTime(t) {
        if (t >= 17.90 && t < 18.20) return 17.90 + (t - 17.90) * 0.28;
        if (t >= 18.20 && t <= 18.29) return 17.984;
        if (t > 18.29 && t < 18.65) return lerp(17.984, 18.65, (t - 18.29) / 0.36);
        return t;
      }

      function springFold(t, riseAt, foldAt, dur) {
        if (t < riseAt) return -Math.PI / 2;
        if (t >= foldAt) {
          const u = clamp01((t - foldAt) / 0.36);
          return lerp(0, -Math.PI / 2, u * u * (3 - 2 * u));
        }
        const u = clamp01((t - riseAt) / dur);
        if (u >= 1) return 0;
        return -Math.PI / 2 * (1 - (1 - Math.exp(-5.8 * u) * Math.cos(11.6 * u)));
      }

      // Synchronized physical Rim-Bend & Net-Whip response!
      function animateRimNet(hoopObj, sinceHitSec, intensity = 1.0) {
        const rg = hoopObj.userData.rimGroup;
        const ng = hoopObj.userData.netGroup;
        if (!rg || !ng) return;
        if (sinceHitSec >= 0 && sinceHitSec < 0.72) {
          const u = sinceHitSec / 0.72;
          const damp = Math.exp(-4.8 * u);
          // Positive Z rotation bends the right-side rim cleanly DOWNWARD on impact then springs back!
          rg.rotation.z = Math.sin(u * Math.PI * 5) * 0.28 * intensity * damp;
          ng.scale.set(
            1 + Math.sin(u * Math.PI * 3.5) * 0.36 * intensity * damp,
            1 - Math.sin(u * Math.PI * 2.5) * 0.30 * intensity * damp,
            1 + Math.sin(u * Math.PI * 3.5) * 0.36 * intensity * damp
          );
        } else {
          rg.rotation.z = 0; ng.scale.set(1, 1, 1);
        }
      }

      const bgCols = [new THREE.Color("#DDD0BC"), new THREE.Color("#D6C6AE"), new THREE.Color("#231E1D"), new THREE.Color("#1A2030")];
      const keyCols = [new THREE.Color("#FFD399"), new THREE.Color("#FFE4BD"), new THREE.Color("#FFF2DE"), new THREE.Color("#FFEAD0")];

      function updateScene(t) {
        const vt = toCinemaTime(t);

        const turns = [[4.45, 5.15], [9.85, 10.55], [14.50, 15.20]];
        let activeTurn = null;
        for (const tr of turns) { if (vt >= tr[0] && vt <= tr[1]) { activeTurn = tr; break; } }

        let curSpread = 0;
        if (vt >= 14.85) curSpread = 3;
        else if (vt >= 10.20) curSpread = 2;
        else if (vt >= 4.80) curSpread = 1;
        if (floorMat.map !== spreadTex[curSpread]) { floorMat.map = spreadTex[curSpread]; floorMat.needsUpdate = true; }

        if (activeTurn) {
          const u = easeInOut(clamp01((vt - activeTurn[0]) / (activeTurn[1] - activeTurn[0])));
          pagePivot.visible = true; pagePivot.rotation.z = u * Math.PI;
        } else {
          pagePivot.visible = false;
        }

        scene.background.copy(bgCols[curSpread]);
        outerPad.material.color.copy(bgCols[curSpread]);
        key.color.copy(keyCols[curSpread]);

        for (const p of allPieces) {
          const ang = springFold(vt, p.userData.riseAt, p.userData.foldAt, p.userData.dur);
          p.rotation.x = ang;
          p.visible = ang > -Math.PI / 2 + 0.012;
        }

        ball.visible = false;
        pressFlash.style.opacity = "0";
        subjectFlashLight.intensity = 0;
        jumboGroup.position.y = 18;
        animateRimNet(a1HoopR, -1); animateRimNet(a2HoopR, -1); animateRimNet(a4HoopR, -1);

        let camX = 0, camY = 14, camZ = 21, lookX = 0, lookY = 2.0, lookZ = 0, fov = 28;
        let shakeAmp = 0, speedFX = 0, shockP = 0, fxFocusX = 0.56, fxFocusY = 0.42;
        let cinemaBars = false;

        // ==================== ACT 1 (0.0 - 4.45s): 獨自練球 -> 急停跳投精準空心穿過 3.10m 3D 籃框 ====================
        if (vt < 4.45) {
          if (vt < 1.65) {
            const u = clamp01((vt - 0.7) / 0.95);
            a1Drive.position.x = lerp(0.5, 3.2, u); a1Drive.position.z = 1.4;
            ball.visible = vt > 0.75;
            // Clean dribble right below dribbling hand (y: 0.22..0.95m, zero floating!)
            ball.position.set(a1Drive.position.x + 0.44, BALL_RAD + Math.abs(Math.sin(vt * 8.5)) * 0.72, 1.55);
            camX = lerp(-0.5, 2.5, u); camY = 6.2; camZ = 12.8; lookX = a1Drive.position.x + 2.0; lookY = 1.5; fov = 27;
          } else if (vt < 2.22) {
            const u = easeOut((vt - 1.65) / 0.57);
            a1Drive.position.x = lerp(3.2, 6.2, u); a1Drive.position.z = lerp(1.4, 0.8, u);
            ball.visible = true;
            ball.position.set(a1Drive.position.x + 0.44, BALL_RAD + Math.abs(Math.sin(vt * 16)) * 0.68, a1Drive.position.z + 0.15);
            camX = lerp(2.5, 5.4, u); camY = lerp(6.2, 3.8, u); camZ = lerp(12.8, 9.8, u);
            lookX = lerp(5.2, 8.2, u); lookY = 1.9; fov = 30; speedFX = 0.48;
          } else {
            const jU = clamp01((vt - 2.15) / 1.05);
            const jY = Math.sin(jU * Math.PI) * 0.88;
            a1Jump.position.set(6.2, jY, 0.8);
            const sU = clamp01((vt - 2.38) / 0.97);
            if (vt <= 3.95) {
              ball.visible = true;
              if (vt < 3.35) {
                // Starts at exact shooting hand (6.39, 2.82, 0.78) -> enters dead-center of 3.10m Rim (12.425, 3.10, 0)!
                ball.position.set(lerp(6.39, RIM_R_X, sU), lerp(2.82, RIM_Y, sU) + Math.sin(sU * Math.PI) * 2.55, lerp(0.78, RIM_Z, sU));
              } else {
                // Drops cleanly vertically through the 3D net and bounces once on the floor!
                const dU = clamp01((vt - 3.35) / 0.60);
                const dropY = dU < 0.52
                  ? lerp(RIM_Y, BALL_RAD, (dU / 0.52) * (dU / 0.52))
                  : BALL_RAD + Math.sin(((dU - 0.52) / 0.48) * Math.PI) * 0.95;
                ball.position.set(RIM_R_X - dU * 0.35, dropY, RIM_Z);
              }
              ball.rotation.x = vt * 16;
            }
            animateRimNet(a1HoopR, vt - 3.35, 0.72);
            if (vt >= 3.35 && vt < 3.62) shakeAmp = 0.14 * (1 - (vt - 3.35) / 0.27);
            const trackU = easeInOut(clamp01((vt - 2.38) / 0.95));
            camX = lerp(5.4, 9.2, trackU); camY = lerp(3.8, 3.9, trackU); camZ = lerp(9.8, 8.2, trackU);
            lookX = lerp(8.2, RIM_R_X, trackU); lookY = lerp(2.4, RIM_Y - 0.1, trackU); fov = lerp(30, 23, trackU);
            speedFX = vt < 3.35 ? 0.35 : 0;
          }
        }
        // ==================== ACT 2 (5.15 - 9.85s): 團隊傳導 + 毫米級手觸籃框暴扣壓制宿敵! ====================
        else if (vt >= 5.15 && vt < 9.85) {
          jumboGroup.position.y = lerp(18, 8.6, easeOut(clamp01((vt - 5.25) / 0.55)));
          updateBoard(vt >= 8.55 ? "HS_W" : "HS_P", "NATIONAL HIGH SCHOOL FINALS", vt >= 8.55 ? "FINAL 00:00" : "Q4  00:06", vt >= 8.55 ? "78 - 76" : "76 - 76", vt >= 7.8);
          if (vt < 7.65) {
            const runU = easeOut(clamp01((vt - 5.5) / 1.15));
            a2Hero.position.x = lerp(1.0, 6.2, runU); a2Hero.position.z = lerp(1.0, 0.6, runU);
            if (vt < 6.65) {
              ball.visible = true;
              ball.position.set(a2Hero.position.x + 0.44, BALL_RAD + Math.abs(Math.sin(vt * 14)) * 0.68, a2Hero.position.z + 0.15);
              camX = lerp(1.0, 5.5, runU); camY = 8.4; camZ = 14.5; lookX = a2Hero.position.x + 2.2; lookY = 1.7; speedFX = 0.40;
            } else if (vt < 7.20) {
              const pU = clamp01((vt - 6.65) / 0.55);
              ball.visible = true;
              ball.position.set(lerp(6.5, 8.2, pU), BALL_RAD + Math.abs(Math.sin(pU * Math.PI)) * 0.95, lerp(0.8, 4.4, pU));
              camX = lerp(5.5, 7.2, pU); camY = 7.4; camZ = 13.2; lookX = 8.5; lookY = 1.9; speedFX = 0.50;
            } else {
              const lU = clamp01((vt - 7.20) / 0.45);
              ball.visible = true;
              ball.position.set(lerp(8.2, 10.6, lU), lerp(1.8, 3.2, lU) + Math.sin(lU * Math.PI) * 1.1, lerp(4.4, 0.0, lU));
              camX = lerp(7.2, 8.6, lU); camY = lerp(7.4, 2.2, lU); camZ = lerp(13.2, 7.8, lU);
              lookX = lerp(8.5, RIM_R_X - 0.3, lU); lookY = lerp(1.9, RIM_Y, lU); fov = 31; speedFX = 0.70;
            }
          } else {
            // EXACT HAND-ON-RIM POSTER DUNK!
            // Dunk impact target root: x = RIM_R_X - DUNK_HAND_LOCAL_X (12.15), y = RIM_Y - DUNK_HAND_LOCAL_Y + 0.12 (1.02)
            cinemaBars = vt < 9.20;
            const dU = clamp01((vt - 7.65) / 0.90);
            const targetRootX = RIM_R_X - DUNK_HAND_LOCAL_X; // 12.15m
            const targetRootY = RIM_Y - DUNK_HAND_LOCAL_Y + 0.12; // 1.02m -> hand at EXACT 3.22m on 3.10m rim!
            if (vt < 8.55) {
              a2Dunk.position.x = lerp(9.4, targetRootX, easeOut(dU));
              a2Dunk.position.y = Math.sin(Math.pow(dU, 0.72) * Math.PI * 0.52) * targetRootY;
            } else {
              const landU = clamp01((vt - 8.55) / 0.45);
              a2Dunk.position.x = targetRootX;
              a2Dunk.position.y = targetRootY * (1 - landU * landU);
            }
            a2Dunk.position.z = 0.0;
            if (vt >= 8.55) {
              const kU = easeOut(clamp01((vt - 8.55) / 0.45));
              a2Rival1.position.x = lerp(11.1, 9.4, kU);
              a2Rival1.rotation.z = lerp(0, 0.34, kU);
              const rU = clamp01((vt - 8.55) / 0.42);
              shakeAmp = 0.45 * (1 - rU); shockP = rU;
            }
            animateRimNet(a2HoopR, vt - 8.55, 1.25);
            if (vt < 9.10) {
              ball.visible = true;
              if (vt < 8.55) {
                // Ball locked directly to dunking hand!
                ball.position.set(a2Dunk.position.x + DUNK_HAND_LOCAL_X, a2Dunk.position.y + DUNK_HAND_LOCAL_Y - 0.05, 0.0);
              } else {
                const dropU = clamp01((vt - 8.55) / 0.48);
                ball.position.set(RIM_R_X, Math.max(BALL_RAD, RIM_Y - dropU * dropU * 3.4), 0.0);
              }
            }
            if (vt < 8.85) {
              camX = 8.4; camY = 2.1; camZ = 7.2; lookX = RIM_R_X - 0.35; lookY = RIM_Y - 0.1; fov = lerp(32, 23, dU);
              speedFX = vt < 8.68 ? 0.85 : 0.28; fxFocusX = 0.60; fxFocusY = 0.42;
            } else {
              const cU = easeOut(clamp01((vt - 8.85) / 0.72));
              camX = lerp(8.4, 0, cU); camY = lerp(2.1, 13.0, cU); camZ = lerp(7.2, 19.0, cU);
              lookX = lerp(RIM_R_X - 0.35, 0, cU); lookY = lerp(RIM_Y, 1.8, cU); fov = lerp(23, 28, cU);
              a2Cup.rotation.y = Math.sin((vt - 8.85) * 2.5) * 0.25;
            }
          }
        }
        // ==================== ACT 3 (10.55 - 14.50s): 主角特寫簽約（人為絕對主體＋3D 補光閃燈不遮臉！） ====================
        else if (vt >= 10.55 && vt < 14.50) {
          const flTimes = [12.15, 12.68, 13.28, 13.85];
          let flVal = 0;
          for (const ft of flTimes) {
            if (vt >= ft && vt < ft + 0.18) {
              const u = (vt - ft) / 0.18;
              flVal = Math.max(flVal, 1 - u);
              shakeAmp = Math.max(shakeAmp, 0.11 * (1 - u));
            }
          }
          // Illuminate the protagonist brightly with 3D flash light (only tiny edge glint on screen, NEVER blinding!)
          subjectFlashLight.intensity = flVal * 4.8;
          pressFlash.style.opacity = (flVal * 0.22).toFixed(3);
          // Subtle lively pen-signing lean & proud nod!
          const signBob = vt >= 12.15 ? Math.sin(clamp01((vt - 12.15) / 0.45) * Math.PI) * 0.14 : 0;
          a3Hero.position.y = signBob;
          a3Hero.rotation.z = vt >= 11.4 && vt < 12.5 ? -0.04 * Math.sin((vt - 11.4) * 9) : 0;
          // CLOSE, LOW PORTRAIT CAMERA FOCUSED DIRECTLY ON HERO UPPER BODY + SIGNING HAND!
          const pushU = easeOut(clamp01((vt - 11.0) / 2.2));
          camX = lerp(1.1, 0.15, pushU);
          camY = lerp(3.3, 2.75, pushU);
          camZ = lerp(8.4, 6.2, pushU);
          lookX = lerp(0.1, -0.1, pushU);
          lookY = lerp(2.25, 2.40, pushU);
          lookZ = 0.45;
          fov = lerp(27, 22, pushU);
        }
        // ==================== ACT 4 & 5 (15.20 - 22.5s): 過兩人 -> 延長滯空 -> 0.3s 慢動作手框球精準合體絕殺 -> 獎盃書名! ====================
        else if (vt >= 15.20) {
          jumboGroup.position.y = lerp(18, 8.5, easeOut(clamp01((vt - 15.35) / 0.55)));
          const isWin = t >= 18.20;
          const stKey = isWin ? "PRO_W" : (t >= 17.4 ? "PRO_1" : "PRO_3");
          updateBoard(stKey, "PRO LEAGUE FINALS · GAME 7", isWin ? "FINAL 00:00" : (stKey === "PRO_1" ? "Q4  00:01" : "Q4  00:03"), isWin ? "101 - 99" : "98 - 99", true);

          if (vt < 16.86) {
            cinemaBars = true;
            const dU = clamp01((vt - 15.45) / 1.41);
            a4Drive.position.x = lerp(0.2, 9.2, easeInOut(dU));
            a4Drive.position.z = 1.2 + Math.sin(dU * Math.PI * 3.0) * 1.35;
            if (dU > 0.36) a4Def1.rotation.z = 0.28;
            ball.visible = true;
            ball.position.set(a4Drive.position.x + 0.44, BALL_RAD + Math.abs(Math.sin(vt * 18)) * 0.68, a4Drive.position.z + 0.15);
            camX = lerp(-0.5, 7.6, dU); camY = lerp(9.2, 3.8, dU); camZ = lerp(15.2, 8.8, dU);
            lookX = a4Drive.position.x + 2.2; lookY = 1.9; fov = lerp(30, 27, dU);
            speedFX = 0.70;
          } else if (t < 18.80) {
            // EXACT HAND-ON-RIM 0.3s SLOW-MO GAME 7 SLAM!
            cinemaBars = true;
            const airU = clamp01((vt - 16.80) / 1.184); // reaches 1.000 at EXACT slow-mo impact (vt = 17.984, t = 18.20s)!
            const targetRootX = RIM_R_X - DUNK_HAND_LOCAL_X; // 12.15m
            const targetRootY = RIM_Y - DUNK_HAND_LOCAL_Y + 0.12; // 1.02m -> hand at EXACT 3.22m on 3.10m rim!
            if (t < 18.20) {
              a4Dunk.position.x = lerp(9.2, targetRootX, easeOut(airU));
              // Extended hang-time curve peaking cleanly at targetRootY!
              a4Dunk.position.y = Math.sin(Math.pow(airU, 0.62) * Math.PI * 0.54) * (targetRootY + 0.28);
              if (airU > 0.85) a4Dunk.position.y = lerp(a4Dunk.position.y, targetRootY, (airU - 0.85) / 0.15);
            } else {
              const landU = clamp01((t - 18.29) / 0.45);
              a4Dunk.position.x = targetRootX;
              a4Dunk.position.y = t <= 18.29 ? targetRootY : targetRootY * (1 - landU * landU);
            }
            a4Dunk.position.z = 0.0;
            if (t >= 18.20) {
              const impU = clamp01((t - 18.20) / 0.55);
              a4Def2.position.x = lerp(11.0, 9.0, easeOut(impU));
              a4Def2.rotation.z = 0.40 * easeOut(impU);
              shakeAmp = (t <= 18.29 ? 0.20 : 0.65 * (1 - impU));
              shockP = impU;
            }
            animateRimNet(a4HoopR, t - 18.20, 1.45);
            ball.visible = true;
            if (t < 18.20) {
              // Ball locked to dunking hand right into the 3.10m rim!
              ball.position.set(a4Dunk.position.x + DUNK_HAND_LOCAL_X, a4Dunk.position.y + DUNK_HAND_LOCAL_Y - 0.05, 0.0);
            } else {
              const dropU = clamp01((t - 18.20) / 0.46);
              ball.position.set(RIM_R_X, Math.max(BALL_RAD, RIM_Y - dropU * dropU * 3.4), 0.0);
            }
            // Low-angle Dolly-Zoom Push-In straight onto the 3.10m Rim & Dunking Hand!
            const pushU = easeOut(clamp01((t - 16.80) / 1.40));
            camX = lerp(7.6, 8.8, pushU);
            camY = lerp(3.8, 1.95, pushU);
            camZ = lerp(8.8, 6.4, pushU);
            lookX = lerp(10.5, RIM_R_X - 0.25, pushU);
            lookY = lerp(2.5, RIM_Y - 0.05, pushU);
            fov = lerp(33, 21, pushU);
            speedFX = t <= 18.29 ? 0.96 : Math.max(0, 1 - (t - 18.29) / 0.45);
            fxFocusX = 0.60; fxFocusY = 0.42;
          } else {
            cinemaBars = false;
            const relU = easeOut(clamp01((t - 18.80) / 1.40));
            camX = lerp(8.8, 0, relU); camY = lerp(1.95, 14.2, relU); camZ = lerp(6.4, 20.8, relU);
            lookX = lerp(RIM_R_X - 0.25, 0, relU); lookY = lerp(RIM_Y, 2.0, relU); fov = lerp(21, 28, relU);
            if (t >= 19.05) a4Trophy.rotation.y = Math.sin((t - 19.05) * 2.1) * 0.25;
            if (t >= 20.42 && t < 20.72) shakeAmp = 0.24 * (1 - (t - 20.42) / 0.30);
          }
        }

        frameEl.classList.toggle("cinema-bars", cinemaBars);
        const dofOp = (cinemaBars || curSpread === 2) ? "0.18" : "1";
        dofTop.style.opacity = dofOp; dofBot.style.opacity = dofOp;

        const isPortrait = (camera.aspect < 0.85);
        camera.fov = isPortrait ? fov + 11 : fov;
        camera.updateProjectionMatrix();
        const sx = shakeAmp ? Math.sin(t * 118) * shakeAmp : 0;
        const sy = shakeAmp ? Math.cos(t * 97) * shakeAmp * 0.8 : 0;
        camera.position.set(camX + sx, camY + sy, camZ);
        camera.lookAt(lookX, lookY, lookZ);

        const showSak = vt >= 9.6 && vt <= 12.2;
        sakura.forEach(m => {
          m.visible = showSak; if (!showSak) return;
          const dt = vt - 9.6;
          m.position.set(m.userData.bx - dt * 1.3 + Math.sin(dt * 2 + m.userData.ph), ((m.userData.by - dt * m.userData.sp + 20) % 9) + 0.3, m.userData.bz);
          m.rotation.set(dt * 2.6 + m.userData.ph, dt * 2.0, dt * 1.5);
        });
        const showConf = t >= 18.28;
        confetti.forEach(m => {
          m.visible = showConf; if (!showConf) return;
          const dt = Math.max(t, idleTime) - 18.28;
          m.position.set(m.userData.bx + Math.sin(dt * 3.0 + m.userData.ph) * 1.1, ((m.userData.by - dt * m.userData.sp + 30) % 10) + 0.2, m.userData.bz);
          m.rotation.set(dt * 5.0 + m.userData.ph, dt * 4.2, dt * 3.2);
        });

        titleStamp.classList.toggle("show", t >= 20.40);
        renderer.render(scene, camera);
        drawAnimeFX(t, speedFX, shockP, fxFocusX, fxFocusY);
      }

      // ============================================================
      

      // Respect user audio preference on start
      const initialMuted = !prevBgmEnabled && !prevSfxEnabled;
      Foley.muted = initialMuted;
      bgmAudio.muted = initialMuted;
      btnMute.textContent = initialMuted ? "🔇" : "🔊";

      let playing = true;
      let finishedAnim = false;
      let curTime = 0;
      let lastTs = 0;
      let rafId = null;
      let disposed = false;

      function resize() {
        if (disposed) return;
        const r = frameEl.getBoundingClientRect();
        const w = Math.max(300, Math.round(r.width));
        const h = Math.max(220, Math.round(r.height));
        renderer.setSize(w, h, false);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        fxCanvas.width = Math.round(w * dpr);
        fxCanvas.height = Math.round(h * dpr);
        camera.aspect = w / h;
        updateScene(curTime);
      }

      function tryUnlockAudio() {
        if (disposed || bgmAudio.muted || finishedAnim) return;
        try {
          if (bgmAudio.paused) {
            bgmAudio.currentTime = Math.min(curTime, Math.max(0, (bgmAudio.duration || DURATION) - 0.1));
            const p = bgmAudio.play();
            if (p && typeof p.then === "function") {
              p.then(() => { btnSoundHint.classList.remove("show"); }).catch(() => {});
            }
          } else {
            btnSoundHint.classList.remove("show");
          }
        } catch (_) {}
      }

      function finishAndExit() {
        if (disposed) return;
        stop(true);
      }

      function tick(now) {
        if (disposed || !playing) { rafId = null; return; }
        if (!lastTs) lastTs = now;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        if (!finishedAnim) {
          if (!bgmAudio.paused && !bgmAudio.ended && Math.abs(bgmAudio.currentTime - curTime) < 0.35) {
            curTime = bgmAudio.currentTime;
          } else {
            curTime += dt;
          }
          Foley.check(curTime);
          idleTime = curTime;
          if (curTime >= DURATION) {
            curTime = DURATION;
            finishedAnim = true;
            btnSkip.style.display = "none";
            try { bgmAudio.pause(); } catch (_) {}
          }
        } else {
          // Keep confetti gently alive while awaiting "點擊進行遊戲"
          idleTime += dt;
        }

        progFill.style.width = `${Math.min(100, (curTime / DURATION) * 100).toFixed(1)}%`;
        updateScene(curTime);
        rafId = requestAnimationFrame(tick);
      }

      btnSkip.addEventListener("click", (e) => {
        e.stopPropagation();
        finishAndExit();
      });

      enterBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        finishAndExit();
      });

      titleStamp.addEventListener("click", (e) => {
        if (curTime >= 20.40) {
          e.stopPropagation();
          finishAndExit();
        }
      });

      btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextMuted = !bgmAudio.muted;
        bgmAudio.muted = nextMuted;
        Foley.muted = nextMuted;
        btnMute.textContent = nextMuted ? "🔇" : "🔊";
        if (!nextMuted) tryUnlockAudio();
        else btnSoundHint.classList.remove("show");
      });

      btnSoundHint.addEventListener("click", (e) => {
        e.stopPropagation();
        bgmAudio.muted = false;
        Foley.muted = false;
        btnMute.textContent = "🔊";
        tryUnlockAudio();
      });

      const onPointerUnlock = (e) => {
        if (e.target && (e.target.closest("#btIntroSkip") || e.target.closest("#btIntroMute") || e.target.closest("#btIntroEnterBtn"))) return;
        if (finishedAnim || curTime >= 20.40) {
          finishAndExit();
          return;
        }
        tryUnlockAudio();
      };
      overlay.addEventListener("pointerdown", onPointerUnlock);

      const onKeyDown = (e) => {
        if (e.key === "Escape") finishAndExit();
        else if ((e.key === "Enter" || e.key === " ") && (finishedAnim || curTime >= 20.40)) {
          e.preventDefault();
          finishAndExit();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("resize", resize);

      activeSession = {
        cleanup(runCb) {
          if (disposed) return;
          disposed = true;
          playing = false;
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          window.removeEventListener("resize", resize);
          window.removeEventListener("keydown", onKeyDown);
          overlay.removeEventListener("pointerdown", onPointerUnlock);
          try { bgmAudio.pause(); bgmAudio.src = ""; } catch (_) {}
          overlay.classList.add("fade-out");
          setTimeout(() => {
            try {
              scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                  mats.forEach((m) => {
                    ["map", "bumpMap", "roughnessMap", "normalMap", "emissiveMap", "aoMap", "alphaMap", "metalnessMap"].forEach((ch) => {
                      if (m[ch] && typeof m[ch].dispose === "function") m[ch].dispose();
                    });
                    m.dispose();
                  });
                }
              });
              renderer.dispose();
              if (typeof renderer.forceContextLoss === "function") renderer.forceContextLoss();
              if (glHost) glHost.innerHTML = "";
            } catch (_) {}
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
          }, 460);
          if (window.BTAudioEngine && typeof window.BTAudioEngine.setEnabled === "function") {
            window.BTAudioEngine.setEnabled(prevBgmEnabled);
          }
          if (runCb) onFinish();
        }
      };

      Foley.reset(0);
      resize();
      if (!initialMuted) {
        const playPromise = bgmAudio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            if (!disposed) btnSoundHint.classList.add("show");
          });
        }
      }
      rafId = requestAnimationFrame(tick);
      return true;
    } catch (err) {
      console.warn("[BTIntro] 3D 片頭初始化失敗，直接進入首頁:", err);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (window.BTAudioEngine && typeof window.BTAudioEngine.setEnabled === "function") {
        window.BTAudioEngine.setEnabled(prevBgmEnabled);
      }
      onFinish();
      return false;
    }
  }

  // Bind Settings Replay button automatically
  document.addEventListener("DOMContentLoaded", () => {
    const btnReplay = document.getElementById("btnSettingReplayIntro");
    if (btnReplay) {
      btnReplay.addEventListener("click", () => {
        const modal = document.getElementById("settingsModal");
        if (modal) modal.classList.add("hidden");
        play({ onFinish: () => {} });
      });
    }
  });

  window.BTIntro = {
    play,
    stop,
    isPlaying: () => Boolean(activeSession)
  };
})();
