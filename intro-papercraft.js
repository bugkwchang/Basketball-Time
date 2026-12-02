/* Basketball Time — Papercraft Cinema Video Opening (v19 Video Remake) */
(function () {
  "use strict";

  const STYLE_ID = "bt-papercraft-intro-style";
  const OVERLAY_ID = "btPapercraftIntroOverlay";
  const VIDEO_SRC = "./assets/video/intro_opening.mp4?v=20261202v19intro";
  const POSTER_SRC = "./assets/video/intro_poster.jpg?v=20261202v19intro";
  const CTA_REVEAL_SEC = 21.10;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${OVERLAY_ID} {
        position: fixed; inset: 0; z-index: 9990;
        background: radial-gradient(ellipse at 50% 48%, #261B14 0%, #14100D 68%, #0B0806 100%);
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        opacity: 1; transition: opacity 0.45s ease;
        font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif;
        touch-action: manipulation;
        user-select: none; -webkit-user-select: none;
      }
      #${OVERLAY_ID}.fade-out { opacity: 0; pointer-events: none; }
      .bt-intro-stage {
        position: relative; width: 100%; height: 100%;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        overflow: hidden;
      }
      .bt-intro-video-shell {
        position: relative;
        width: 100%;
        height: 100%;
        display: flex; align-items: center; justify-content: center;
        z-index: 2;
      }
      .bt-intro-video {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
        background: transparent;
      }
      @media (orientation: portrait) {
        .bt-intro-video-shell {
          width: 100%;
          height: auto;
          aspect-ratio: 16 / 9;
          max-height: 62vh;
          box-shadow: 0 22px 64px rgba(0, 0, 0, 0.88), 0 0 38px rgba(235, 195, 76, 0.14);
          border-top: 2px solid rgba(235, 195, 76, 0.28);
          border-bottom: 2px solid rgba(235, 195, 76, 0.28);
          background: #0D0A08;
        }
        .bt-intro-video {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
      }
      .bt-intro-confetti {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 6;
      }
      .bt-intro-cta-wrap {
        position: absolute; left: 0; right: 0; bottom: max(9%, calc(28px + env(safe-area-inset-bottom)));
        z-index: 14;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 10px; padding: 0 16px;
        opacity: 0; transform: translateY(18px) scale(0.96);
        pointer-events: none;
        transition: opacity 0.42s ease, transform 0.48s cubic-bezier(0.18, 1.32, 0.32, 1);
      }
      @media (orientation: portrait) {
        .bt-intro-cta-wrap {
          bottom: max(12%, calc(36px + env(safe-area-inset-bottom)));
        }
      }
      .bt-intro-cta-wrap.show {
        opacity: 1; transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      @keyframes btIntroPulse {
        0%, 100% {
          transform: translateY(0) scale(1);
          box-shadow: 0 10px 28px rgba(176, 42, 36, 0.55), 3px 3px 0 #1C1613;
        }
        50% {
          transform: translateY(-2px) scale(1.045);
          box-shadow: 0 14px 36px rgba(235, 195, 76, 0.58), 3px 3px 0 #1C1613;
        }
      }
      .bt-intro-enter-btn {
        appearance: none; cursor: pointer;
        background: linear-gradient(180deg, #C82F27 0%, #9E211B 100%);
        color: #FAF6EE;
        border: 2.5px solid #FAF6EE;
        border-radius: 999px;
        padding: 13px 38px;
        font-family: inherit;
        font-size: clamp(16px, 3.8vw, 19px);
        font-weight: 900; letter-spacing: 2.6px;
        animation: btIntroPulse 1.75s ease-in-out infinite;
        transition: background 0.18s ease, transform 0.12s ease;
      }
      .bt-intro-enter-btn:hover { background: linear-gradient(180deg, #DA362D 0%, #B0251F 100%); }
      .bt-intro-enter-btn:active { transform: scale(0.96); animation: none; }
      .bt-intro-hud-top {
        position: absolute; top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px;
        z-index: 20; display: flex; align-items: center; justify-content: space-between;
        pointer-events: none; gap: 8px;
      }
      .bt-intro-hud-right {
        display: flex; align-items: center; gap: 8px; margin-left: auto; pointer-events: auto;
      }
      .bt-intro-pill {
        appearance: none; cursor: pointer; pointer-events: auto;
        background: rgba(20, 15, 12, 0.74); color: #F5EFE4;
        border: 1.5px solid rgba(245, 239, 228, 0.44); border-radius: 999px;
        padding: 7px 14px; font-family: inherit; font-size: 12.5px; font-weight: 800;
        backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
        min-height: 36px; display: inline-flex; align-items: center; justify-content: center;
      }
      .bt-intro-pill:hover { background: rgba(44, 34, 28, 0.92); }
      .bt-intro-pill.sound-hint {
        background: rgba(176, 42, 36, 0.92); border-color: #F4EDE0;
        display: none;
      }
      .bt-intro-pill.sound-hint.show { display: inline-flex; align-items: center; gap: 4px; }
      .bt-intro-progress {
        position: absolute; left: 0; right: 0; bottom: 0; height: 3.5px;
        background: rgba(255, 255, 255, 0.14); z-index: 18; pointer-events: none;
      }
      .bt-intro-progress-fill {
        height: 100%; width: 0%;
        background: linear-gradient(90deg, #EBC34C, #D9382E);
        transition: width 0.08s linear;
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

    if (activeSession) stop(false);
    injectStyles();

    const prevBgmEnabled = (window.GameSettings && typeof window.GameSettings.get === "function")
      ? window.GameSettings.get().bgm !== false
      : true;
    const prevSfxEnabled = (window.GameSettings && typeof window.GameSettings.get === "function")
      ? window.GameSettings.get().sfx !== false
      : true;
    const initialMuted = !prevBgmEnabled && !prevSfxEnabled;

    if (window.BTAudioEngine && typeof window.BTAudioEngine.setEnabled === "function") {
      window.BTAudioEngine.setEnabled(false);
    }

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.innerHTML = `
      <div class="bt-intro-stage" id="btIntroFrame">
        <div class="bt-intro-video-shell">
          <video
            class="bt-intro-video"
            id="btIntroVideo"
            playsinline
            webkit-playsinline
            preload="auto"
            poster="${POSTER_SRC}"
            src="${VIDEO_SRC}"
          ></video>
        </div>
        <canvas class="bt-intro-confetti" id="btIntroConfetti"></canvas>
        <div class="bt-intro-cta-wrap" id="btIntroCtaWrap">
          <button type="button" class="bt-intro-enter-btn" id="btIntroEnterBtn">點擊進行遊戲</button>
        </div>
        <div class="bt-intro-hud-top">
          <button type="button" class="bt-intro-pill sound-hint" id="btIntroSoundHint">🔊 點擊開啟音效</button>
          <div class="bt-intro-hud-right">
            <button type="button" class="bt-intro-pill" id="btIntroMute" aria-label="音效開關">${initialMuted ? "🔇" : "🔊"}</button>
            <button type="button" class="bt-intro-pill" id="btIntroSkip">跳過片頭 ▸</button>
          </div>
        </div>
        <div class="bt-intro-progress"><div class="bt-intro-progress-fill" id="btIntroProgFill"></div></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const video = overlay.querySelector("#btIntroVideo");
    const confettiCanvas = overlay.querySelector("#btIntroConfetti");
    const ctaWrap = overlay.querySelector("#btIntroCtaWrap");
    const enterBtn = overlay.querySelector("#btIntroEnterBtn");
    const btnSkip = overlay.querySelector("#btIntroSkip");
    const btnMute = overlay.querySelector("#btIntroMute");
    const btnSoundHint = overlay.querySelector("#btIntroSoundHint");
    const progFill = overlay.querySelector("#btIntroProgFill");

    let disposed = false;
    let ctaShown = false;
    let ended = false;
    let rafId = null;
    let confettiActive = false;
    let particles = [];

    const ctx = confettiCanvas.getContext("2d");

    function resizeConfetti() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      confettiCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      confettiCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function initConfetti() {
      if (particles.length) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const colors = ["#F5C542", "#FFE28A", "#D9382E", "#F4EDE0", "#E89A2C"];
      particles = Array.from({ length: 42 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 26,
        vy: 18 + Math.random() * 34,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.2,
        col: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.45 + Math.random() * 0.45
      }));
    }

    function revealCta() {
      if (ctaShown) return;
      ctaShown = true;
      ctaWrap.classList.add("show");
      confettiActive = true;
      initConfetti();
    }

    function finishAndExit() {
      if (disposed) return;
      stop(true);
    }

    function syncMuteUi() {
      btnMute.textContent = video.muted ? "🔇" : "🔊";
      if (!video.muted) btnSoundHint.classList.remove("show");
    }

    function tryUnmute() {
      if (disposed) return;
      video.muted = false;
      syncMuteUi();
      if (video.paused && !ended) {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    }

    let lastTs = 0;
    function tick(now) {
      if (disposed) { rafId = null; return; }
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 22.87;
      const cur = ended ? dur : (video.currentTime || 0);
      progFill.style.width = `${Math.min(100, (cur / dur) * 100).toFixed(1)}%`;

      if (!ctaShown && cur >= Math.min(CTA_REVEAL_SEC, dur - 1.5)) {
        revealCta();
      }

      if (confettiActive && ctx) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.y > h + 14) { p.y = -12; p.x = Math.random() * w; }
          if (p.x < -14) p.x = w + 12;
          if (p.x > w + 14) p.x = -12;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.col;
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    const onEnded = () => {
      ended = true;
      btnSkip.style.display = "none";
      btnSoundHint.classList.remove("show");
      revealCta();
    };

    const onError = () => {
      console.warn("[BTIntro] 開場影片載入失敗，自動進入遊戲首頁");
      finishAndExit();
    };

    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);

    btnSkip.addEventListener("click", (e) => {
      e.stopPropagation();
      finishAndExit();
    });

    enterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      finishAndExit();
    });

    btnMute.addEventListener("click", (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      syncMuteUi();
      if (!video.muted && video.paused && !ended) {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    });

    btnSoundHint.addEventListener("click", (e) => {
      e.stopPropagation();
      tryUnmute();
    });

    const onPointerDown = (e) => {
      if (e.target && (e.target.closest("#btIntroSkip") || e.target.closest("#btIntroMute") || e.target.closest("#btIntroEnterBtn") || e.target.closest("#btIntroSoundHint"))) {
        return;
      }
      if (ended || ctaShown) {
        finishAndExit();
        return;
      }
      if (video.muted && !initialMuted) {
        tryUnmute();
      } else if (video.paused && !ended) {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    };
    overlay.addEventListener("pointerdown", onPointerDown);

    const onKeyDown = (e) => {
      if (e.key === "Escape") finishAndExit();
      else if ((e.key === "Enter" || e.key === " ") && (ended || ctaShown)) {
        e.preventDefault();
        finishAndExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", resizeConfetti);

    activeSession = {
      cleanup(runCb) {
        if (disposed) return;
        disposed = true;
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        window.removeEventListener("resize", resizeConfetti);
        window.removeEventListener("keydown", onKeyDown);
        overlay.removeEventListener("pointerdown", onPointerDown);
        video.removeEventListener("ended", onEnded);
        video.removeEventListener("error", onError);
        try {
          video.pause();
          video.removeAttribute("src");
          video.load();
        } catch (_) {}
        overlay.classList.add("fade-out");
        setTimeout(() => {
          if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 460);
        if (window.BTAudioEngine && typeof window.BTAudioEngine.setEnabled === "function") {
          window.BTAudioEngine.setEnabled(prevBgmEnabled);
        }
        if (runCb) onFinish();
      }
    };

    resizeConfetti();
    video.muted = initialMuted;
    syncMuteUi();

    const startPlay = () => {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (disposed) return;
          // Mobile autoplay policy fallback: play muted and show one-tap unmute pill
          video.muted = true;
          syncMuteUi();
          if (!initialMuted) btnSoundHint.classList.add("show");
          const p2 = video.play();
          if (p2 && typeof p2.catch === "function") {
            p2.catch(() => {
              // If even muted autoplay is blocked, show enter button immediately
              if (!disposed) revealCta();
            });
          }
        });
      }
    };

    startPlay();
    rafId = requestAnimationFrame(tick);
    return true;
  }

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
