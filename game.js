(() => {
  "use strict";

  const stageContainer = document.getElementById("stage-container");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudLevel = document.getElementById("hud-level");
  const hudFps = document.getElementById("hud-fps");
  const hudWavelength = document.getElementById("hud-wavelength");
  const viewportInfo = document.getElementById("viewport-info");
  const overlayHint = document.getElementById("overlay-hint");
  const canvasOverlay = document.getElementById("canvas-overlay");

  const screenTitle = document.getElementById("screen-title");
  const screenInstructions = document.getElementById("screen-instructions");
  const screenLevels = document.getElementById("screen-levels");
  const titleSelectedLevel = document.getElementById("title-selected-level");

  const btnStart = document.getElementById("btn-start");
  const btnInstructions = document.getElementById("btn-instructions");
  const btnLevels = document.getElementById("btn-levels");
  const btnCloseInstructions = document.getElementById("btn-close-instructions");
  const btnInstructionsBack = document.getElementById("btn-instructions-back");
  const btnInstructionsStart = document.getElementById("btn-instructions-start");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const btnLevelsBack = document.getElementById("btn-levels-back");
  const btnLevelsStart = document.getElementById("btn-levels-start");
  const levelCards = Array.from(document.querySelectorAll(".level-card"));

  const btnMenu = document.getElementById("btn-menu");
  const btnToggleGrid = document.getElementById("btn-toggle-grid");
  const btnReset = document.getElementById("btn-reset");

  if (!ctx || !stageContainer) {
    return;
  }

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const LEVELS = {
    1: { code: "01", name: "Shallow Reef", minNm: 380, maxNm: 520, depth: "50 m", accent: "#38d9f5" },
    2: { code: "02", name: "Thermocline", minNm: 450, maxNm: 610, depth: "320 m", accent: "#2dd4bf" },
    3: { code: "03", name: "Abyssal Trench", minNm: 520, maxNm: 680, depth: "2,400 m", accent: "#818cf8" },
    4: { code: "04", name: "Hadal Core", minNm: 380, maxNm: 700, depth: "8,900 m", accent: "#f472b6" },
  };

  // Ambient bioluminescent particles for the futuristic backdrop.
  const PARTICLE_COUNT = 54;
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    x: ((i * 197.3) % LOGICAL_WIDTH),
    y: ((i * 113.7) % LOGICAL_HEIGHT),
    radius: 1.2 + (i % 4) * 0.75,
    speedY: 12 + (i % 5) * 6.5,
    drift: 0.4 + (i % 3) * 0.35,
    phase: i * 0.8,
    alpha: 0.18 + (i % 5) * 0.1,
  }));

  const state = {
    screen: "title", // "title" | "instructions" | "levels" | "playing"
    selectedLevel: 1,
    width: 0,
    height: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    showGrid: true,
    time: 0,
    pointer: {
      active: false,
      x: LOGICAL_WIDTH / 2,
      y: LOGICAL_HEIGHT / 2,
    },
    fpsFrames: 0,
    fpsTimer: 0,
  };

  function setScreen(nextScreen) {
    state.screen = nextScreen;

    const screens = {
      title: screenTitle,
      instructions: screenInstructions,
      levels: screenLevels,
    };

    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      const active = key === nextScreen;
      if (active) {
        el.hidden = false;
        requestAnimationFrame(() => el.classList.add("is-active"));
      } else {
        el.classList.remove("is-active");
        el.hidden = true;
      }
    });

    const isPlaying = nextScreen === "playing";
    canvasOverlay.hidden = !isPlaying;
    btnMenu.hidden = !isPlaying;

    if (isPlaying) {
      const lvl = LEVELS[state.selectedLevel];
      overlayHint.textContent = `Level ${lvl.code} · ${lvl.name} (${lvl.minNm}–${lvl.maxNm} nm) — move pointer or tap to scan`;
      hudWavelength.textContent = `${Math.round((lvl.minNm + lvl.maxNm) * 0.5)} nm`;
    }
  }

  function selectLevel(levelId) {
    const id = LEVELS[levelId] ? levelId : 1;
    state.selectedLevel = id;
    const lvl = LEVELS[id];

    hudLevel.textContent = lvl.code;
    titleSelectedLevel.textContent = `Selected: Level ${lvl.code} — ${lvl.name} (${lvl.minNm}–${lvl.maxNm} nm)`;

    levelCards.forEach((card) => {
      const active = Number(card.dataset.level) === id;
      card.classList.toggle("is-selected", active);
      card.setAttribute("aria-checked", String(active));
    });
  }

  function resizeCanvas() {
    const rect = stageContainer.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.floor(rect.width));
    const cssHeight = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;

    state.width = cssWidth;
    state.height = cssHeight;
    state.dpr = dpr;

    state.scale = Math.min(cssWidth / LOGICAL_WIDTH, cssHeight / LOGICAL_HEIGHT);
    state.offsetX = (cssWidth - LOGICAL_WIDTH * state.scale) * 0.5;
    state.offsetY = (cssHeight - LOGICAL_HEIGHT * state.scale) * 0.5;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    viewportInfo.textContent = `${cssWidth} × ${cssHeight} px (DPR ${dpr})`;
  }

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const lx = (sx - state.offsetX) / state.scale;
    const ly = (sy - state.offsetY) / state.scale;
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, lx)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, ly)),
    };
  }

  function bindEvents() {
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(resizeCanvas);
      observer.observe(stageContainer);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    canvas.addEventListener("pointermove", (e) => {
      const pos = clientToLogical(e.clientX, e.clientY);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
      state.pointer.active = true;

      if (state.screen === "playing") {
        const lvl = LEVELS[state.selectedLevel];
        const nm = Math.round(lvl.minNm + (pos.x / LOGICAL_WIDTH) * (lvl.maxNm - lvl.minNm));
        hudWavelength.textContent = `${nm} nm`;
        overlayHint.textContent = `Level ${lvl.code} · (${Math.round(pos.x)}, ${Math.round(pos.y)}) · ${nm} nm`;
      }
    });

    canvas.addEventListener("pointerdown", (e) => {
      const pos = clientToLogical(e.clientX, e.clientY);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
      state.pointer.active = true;
    });

    canvas.addEventListener("pointerleave", () => {
      state.pointer.active = false;
    });

    // Title menu & modal navigation
    btnStart.addEventListener("click", () => setScreen("playing"));
    btnInstructions.addEventListener("click", () => setScreen("instructions"));
    btnLevels.addEventListener("click", () => setScreen("levels"));

    btnCloseInstructions.addEventListener("click", () => setScreen("title"));
    btnInstructionsBack.addEventListener("click", () => setScreen("title"));
    btnInstructionsStart.addEventListener("click", () => setScreen("playing"));

    btnCloseLevels.addEventListener("click", () => setScreen("title"));
    btnLevelsBack.addEventListener("click", () => setScreen("title"));
    btnLevelsStart.addEventListener("click", () => setScreen("playing"));

    btnMenu.addEventListener("click", () => setScreen("title"));

    levelCards.forEach((card) => {
      card.addEventListener("click", () => {
        selectLevel(Number(card.dataset.level));
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.screen !== "title") {
        setScreen("title");
      }
    });

    btnToggleGrid.addEventListener("click", () => {
      state.showGrid = !state.showGrid;
      btnToggleGrid.setAttribute("aria-pressed", String(state.showGrid));
      btnToggleGrid.textContent = `Grid: ${state.showGrid ? "On" : "Off"}`;
    });

    btnReset.addEventListener("click", () => {
      state.pointer.x = LOGICAL_WIDTH / 2;
      state.pointer.y = LOGICAL_HEIGHT / 2;
      state.pointer.active = false;
      const lvl = LEVELS[state.selectedLevel];
      hudWavelength.textContent = `${Math.round((lvl.minNm + lvl.maxNm) * 0.5)} nm`;
      if (state.screen === "playing") {
        overlayHint.textContent = `Level ${lvl.code} · ${lvl.name} (${lvl.minNm}–${lvl.maxNm} nm) — move pointer or tap to scan`;
      }
      resizeCanvas();
    });
  }

  function updateParticles(dt) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.speedY * dt;
      p.x += Math.sin(state.time * p.drift + p.phase) * 10 * dt;
      if (p.y < -10) {
        p.y = LOGICAL_HEIGHT + 10;
        p.x = (p.x + LOGICAL_WIDTH) % LOGICAL_WIDTH;
      }
    }
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, state.height);
    grad.addColorStop(0, "#072036");
    grad.addColorStop(0.45, "#041322");
    grad.addColorStop(1, "#020810");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);

    // Subtle luminous nebula glow across the viewport.
    const glow = ctx.createRadialGradient(
      state.width * 0.5,
      state.height * 0.42,
      20,
      state.width * 0.5,
      state.height * 0.42,
      Math.max(state.width, state.height) * 0.58
    );
    glow.addColorStop(0, "rgba(56, 217, 245, 0.16)");
    glow.addColorStop(0.45, "rgba(45, 212, 191, 0.06)");
    glow.addColorStop(1, "rgba(2, 8, 16, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function drawHorizonGrid() {
    const horizonY = LOGICAL_HEIGHT * 0.58;
    ctx.save();
    ctx.strokeStyle = "rgba(56, 217, 245, 0.13)";
    ctx.lineWidth = 1;

    // Converging perspective rays.
    const cx = LOGICAL_WIDTH * 0.5;
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 36, horizonY);
      ctx.lineTo(cx + i * 190, LOGICAL_HEIGHT);
      ctx.stroke();
    }

    // Animated horizontal depth lines.
    const offset = (state.time * 0.35) % 1;
    for (let i = 0; i < 9; i += 1) {
      const t = (i + offset) / 9;
      const y = horizonY + Math.pow(t, 2.2) * (LOGICAL_HEIGHT - horizonY);
      ctx.strokeStyle = `rgba(56, 217, 245, ${0.04 + t * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOpticalRings() {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = LOGICAL_HEIGHT * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer dashed rotating ring.
    ctx.save();
    ctx.rotate(state.time * 0.08);
    ctx.strokeStyle = "rgba(56, 217, 245, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, 290, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating arc ticks.
    ctx.save();
    ctx.rotate(-state.time * 0.14);
    ctx.strokeStyle = "rgba(45, 212, 191, 0.2)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const angle = (i / 24) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 215 : 226;
      const r2 = 240;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
      ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawSpectralWaves() {
    const midY = LOGICAL_HEIGHT * 0.5;

    const waveGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, 0);
    waveGrad.addColorStop(0, "rgba(129, 140, 248, 0.85)");
    waveGrad.addColorStop(0.28, "rgba(56, 217, 245, 0.92)");
    waveGrad.addColorStop(0.55, "rgba(45, 212, 191, 0.9)");
    waveGrad.addColorStop(0.8, "rgba(250, 204, 21, 0.72)");
    waveGrad.addColorStop(1, "rgba(244, 114, 182, 0.82)");

    const layers = [
      { amp1: 38, amp2: 18, speed: 1.8, width: 3.2, alpha: 0.9, yOffset: 0 },
      { amp1: 24, amp2: 14, speed: -1.3, width: 1.8, alpha: 0.48, yOffset: 16 },
      { amp1: 52, amp2: 12, speed: 0.9, width: 1.2, alpha: 0.28, yOffset: -20 },
    ];

    layers.forEach((layer) => {
      ctx.save();
      ctx.globalAlpha = layer.alpha;
      ctx.strokeStyle = waveGrad;
      ctx.lineWidth = layer.width;
      ctx.beginPath();
      for (let x = 0; x <= LOGICAL_WIDTH; x += 8) {
        const y =
          midY +
          layer.yOffset +
          Math.sin(x * 0.011 + state.time * layer.speed) * layer.amp1 +
          Math.cos(x * 0.0045 - state.time * (layer.speed * 0.6)) * layer.amp2;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawParticles() {
    ctx.save();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      ctx.fillStyle = i % 3 === 0
        ? `rgba(45, 212, 191, ${p.alpha})`
        : `rgba(56, 217, 245, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayfieldFrame() {
    ctx.save();
    ctx.translate(state.offsetX, state.offsetY);
    ctx.scale(state.scale, state.scale);

    // Flat reference grid (toggleable).
    if (state.showGrid) {
      ctx.strokeStyle = "rgba(56, 217, 245, 0.07)";
      ctx.lineWidth = 1;
      const step = 80;
      ctx.beginPath();
      for (let x = step; x < LOGICAL_WIDTH; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
      }
      for (let y = step; y < LOGICAL_HEIGHT; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
      }
      ctx.stroke();
    }

    drawHorizonGrid();
    drawOpticalRings();
    drawSpectralWaves();
    drawParticles();

    // Pointer reticle when actively playing.
    if (state.screen === "playing") {
      const { x, y, active } = state.pointer;
      const lvl = LEVELS[state.selectedLevel];
      ctx.strokeStyle = active ? lvl.accent : "rgba(138, 180, 198, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, active ? 20 : 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 217, 245, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Subtle logical boundary frame.
    ctx.strokeStyle = "rgba(56, 217, 245, 0.24)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, LOGICAL_WIDTH - 2, LOGICAL_HEIGHT - 2);

    ctx.restore();
  }

  let lastTimestamp = performance.now();

  function frame(now) {
    const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
    lastTimestamp = now;
    state.time += dt;

    state.fpsFrames += 1;
    state.fpsTimer += dt;
    if (state.fpsTimer >= 0.5) {
      hudFps.textContent = String(Math.round(state.fpsFrames / state.fpsTimer));
      state.fpsFrames = 0;
      state.fpsTimer = 0;
    }

    updateParticles(dt);
    drawBackground();
    drawPlayfieldFrame();

    requestAnimationFrame(frame);
  }

  bindEvents();
  selectLevel(1);
  setScreen("title");
  resizeCanvas();
  requestAnimationFrame(frame);
})();
