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

  // Ambient bioluminescent particles drifting through the aqueduct basin.
  const PARTICLE_COUNT = 54;
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    x: ((i * 197.3) % LOGICAL_WIDTH),
    y: ((i * 113.7) % LOGICAL_HEIGHT),
    radius: 1.2 + (i % 4) * 0.75,
    speedY: 12 + (i % 5) * 6.5,
    drift: 0.4 + (i % 3) * 0.35,
    phase: i * 0.8,
    alpha: 0.16 + (i % 5) * 0.09,
  }));

  // Braided delta aqueduct channels defined as cubic Bezier splines across the 1280x720 basin.
  const AQUEDUCT_CHANNELS = [
    // Upper outer distributary
    { p0: [-20, 340], p1: [240, 290], p2: [430, 110], p3: [740, 130], width: 54, speed: 0.24, flowOffset: 0.0 },
    { p0: [740, 130], p1: [940, 145], p2: [1080, 95], p3: [1300, 120], width: 48, speed: 0.26, flowOffset: 0.35 },
    // Upper-mid braided channel
    { p0: [120, 345], p1: [330, 240], p2: [520, 275], p3: [780, 225], width: 46, speed: 0.28, flowOffset: 0.18 },
    { p0: [780, 225], p1: [960, 190], p2: [1090, 255], p3: [1300, 240], width: 44, speed: 0.27, flowOffset: 0.52 },
    // Primary central spillway channel
    { p0: [-20, 360], p1: [280, 355], p2: [560, 380], p3: [860, 355], width: 70, speed: 0.32, flowOffset: 0.08 },
    { p0: [860, 355], p1: [1020, 340], p2: [1130, 365], p3: [1300, 360], width: 64, speed: 0.33, flowOffset: 0.41 },
    // Lower-mid braided channel
    { p0: [120, 375], p1: [350, 485], p2: [540, 445], p3: [800, 495], width: 48, speed: 0.27, flowOffset: 0.62 },
    { p0: [800, 495], p1: [980, 530], p2: [1110, 465], p3: [1300, 485], width: 44, speed: 0.26, flowOffset: 0.84 },
    // Lower outer distributary
    { p0: [-20, 380], p1: [250, 435], p2: [430, 610], p3: [730, 595], width: 52, speed: 0.23, flowOffset: 0.29 },
    { p0: [730, 595], p1: [950, 580], p2: [1090, 625], p3: [1300, 600], width: 48, speed: 0.25, flowOffset: 0.71 },
    // Cross-braid feeder links connecting adjacent channels
    { p0: [355, 250], p1: [420, 295], p2: [460, 330], p3: [520, 365], width: 28, speed: 0.29, flowOffset: 0.45 },
    { p0: [380, 470], p1: [445, 425], p2: [495, 395], p3: [565, 375], width: 28, speed: 0.28, flowOffset: 0.12 },
    { p0: [690, 138], p1: [725, 175], p2: [740, 200], p3: [770, 224], width: 26, speed: 0.3, flowOffset: 0.78 },
    { p0: [745, 232], p1: [790, 280], p2: [820, 315], p3: [855, 355], width: 30, speed: 0.31, flowOffset: 0.33 },
    { p0: [765, 495], p1: [805, 445], p2: [830, 400], p3: [860, 358], width: 30, speed: 0.3, flowOffset: 0.57 },
    { p0: [695, 592], p1: [735, 550], p2: [760, 525], p3: [795, 496], width: 26, speed: 0.29, flowOffset: 0.91 },
    { p0: [985, 195], p1: [1015, 270], p2: [1025, 315], p3: [1045, 345], width: 24, speed: 0.32, flowOffset: 0.22 },
    { p0: [995, 520], p1: [1025, 445], p2: [1035, 405], p3: [1055, 355], width: 24, speed: 0.31, flowOffset: 0.66 },
  ];

  // Sculpted silt bars / raised masonry islands sitting between the braided channels.
  const DELTA_ISLANDS = [
    { x: 525, y: 185, rx: 108, ry: 32, rot: -0.14 },
    { x: 645, y: 295, rx: 95, ry: 28, rot: 0.08 },
    { x: 545, y: 535, rx: 112, ry: 34, rot: 0.13 },
    { x: 665, y: 428, rx: 96, ry: 26, rot: -0.09 },
    { x: 935, y: 278, rx: 66, ry: 22, rot: 0.06 },
    { x: 940, y: 432, rx: 68, ry: 23, rot: -0.07 },
    { x: 1135, y: 182, rx: 72, ry: 24, rot: -0.04 },
    { x: 1140, y: 540, rx: 74, ry: 24, rot: 0.05 },
    { x: 255, y: 195, rx: 74, ry: 24, rot: -0.22 },
    { x: 260, y: 525, rx: 76, ry: 24, rot: 0.21 },
  ];

  // Optical sluice / flow gauge beacons positioned at major branch junctions.
  const SLUICE_NODES = [
    { x: 120, y: 360, label: "IN-01" },
    { x: 740, y: 130, label: "N-1" },
    { x: 780, y: 225, label: "N-2" },
    { x: 860, y: 355, label: "CORE" },
    { x: 800, y: 495, label: "S-2" },
    { x: 730, y: 595, label: "S-1" },
    { x: 1045, y: 350, label: "OUT" },
  ];

  // Cross-aqueduct bridge spans anchoring the architectural depth.
  const AQUEDUCT_BRIDGES = [
    { x: 300, width: 22 },
    { x: 620, width: 26 },
    { x: 1075, width: 20 },
  ];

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

  function traceChannel(ch) {
    ctx.beginPath();
    ctx.moveTo(ch.p0[0], ch.p0[1]);
    ctx.bezierCurveTo(ch.p1[0], ch.p1[1], ch.p2[0], ch.p2[1], ch.p3[0], ch.p3[1]);
  }

  function sampleBezier(ch, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * ch.p0[0] + 3 * uu * t * ch.p1[0] + 3 * u * tt * ch.p2[0] + ttt * ch.p3[0],
      y: uuu * ch.p0[1] + 3 * uu * t * ch.p1[1] + 3 * u * tt * ch.p2[1] + ttt * ch.p3[1],
    };
  }

  function drawAqueductBasinTerrain() {
    // Stepped stone/composite basin shading with subtle topographic contours.
    const basinGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    basinGrad.addColorStop(0, "rgba(10, 26, 38, 0.92)");
    basinGrad.addColorStop(0.5, "rgba(6, 19, 30, 0.88)");
    basinGrad.addColorStop(1, "rgba(4, 14, 24, 0.94)");
    ctx.fillStyle = basinGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle elevation terraces echoing the delta fan.
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const r = 210 + i * 165;
      ctx.strokeStyle = `rgba(56, 217, 245, ${0.055 - i * 0.01})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(110, LOGICAL_HEIGHT * 0.5, r * 1.65, r * 0.72, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBraidedAqueduct() {
    const lvl = LEVELS[state.selectedLevel];
    const accent = lvl.accent;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Outer masonry parapet / drop rim around every braided channel.
    for (let i = 0; i < AQUEDUCT_CHANNELS.length; i += 1) {
      const ch = AQUEDUCT_CHANNELS[i];
      traceChannel(ch);
      ctx.strokeStyle = "rgba(1, 7, 14, 0.9)";
      ctx.lineWidth = ch.width + 22;
      ctx.stroke();

      traceChannel(ch);
      ctx.strokeStyle = "rgba(46, 98, 122, 0.42)";
      ctx.lineWidth = ch.width + 12;
      ctx.stroke();

      traceChannel(ch);
      ctx.strokeStyle = "rgba(11, 44, 62, 0.95)";
      ctx.lineWidth = ch.width + 4;
      ctx.stroke();
    }

    // 2. Deep channel water bed.
    for (let i = 0; i < AQUEDUCT_CHANNELS.length; i += 1) {
      const ch = AQUEDUCT_CHANNELS[i];
      traceChannel(ch);
      ctx.strokeStyle = "rgba(10, 62, 86, 0.9)";
      ctx.lineWidth = ch.width - 2;
      ctx.stroke();

      // Inner luminous flow core.
      traceChannel(ch);
      ctx.strokeStyle = "rgba(38, 158, 186, 0.34)";
      ctx.lineWidth = ch.width * 0.62;
      ctx.stroke();
    }

    // 3. Upstream intake spillway reservoir (left edge).
    const intakeGrad = ctx.createRadialGradient(55, 360, 12, 85, 360, 150);
    intakeGrad.addColorStop(0, "rgba(56, 217, 245, 0.48)");
    intakeGrad.addColorStop(0.55, "rgba(14, 92, 118, 0.65)");
    intakeGrad.addColorStop(1, "rgba(6, 36, 54, 0)");
    ctx.fillStyle = intakeGrad;
    ctx.beginPath();
    ctx.arc(65, 360, 150, 0, Math.PI * 2);
    ctx.fill();

    // 4. Animated flowing current streaks moving downstream.
    ctx.save();
    for (let i = 0; i < AQUEDUCT_CHANNELS.length; i += 1) {
      const ch = AQUEDUCT_CHANNELS[i];
      ctx.setLineDash([28, 44]);
      ctx.lineDashOffset = -(state.time * 78 * (ch.speed / 0.25) + ch.flowOffset * 120);
      traceChannel(ch);
      ctx.strokeStyle = "rgba(125, 240, 255, 0.28)";
      ctx.lineWidth = Math.max(2, ch.width * 0.14);
      ctx.stroke();

      ctx.setLineDash([12, 58]);
      ctx.lineDashOffset = -(state.time * 112 * (ch.speed / 0.25) + ch.flowOffset * 180 + 25);
      traceChannel(ch);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = Math.max(1.5, ch.width * 0.08);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // 5. Shimmering caustic packets travelling along the braided waterways.
    for (let i = 0; i < AQUEDUCT_CHANNELS.length; i += 1) {
      const ch = AQUEDUCT_CHANNELS[i];
      for (let k = 0; k < 2; k += 1) {
        const t = (state.time * ch.speed + ch.flowOffset + k * 0.5) % 1;
        const pt = sampleBezier(ch, t);
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 3 + i + k * 2);
        const r = Math.max(2.5, ch.width * 0.09) + pulse * 2;
        ctx.fillStyle = `rgba(180, 248, 255, ${0.24 + pulse * 0.25})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Sculpted raised delta islands / silt bars separating braids.
    for (let i = 0; i < DELTA_ISLANDS.length; i += 1) {
      const isl = DELTA_ISLANDS[i];
      ctx.save();
      ctx.translate(isl.x, isl.y);
      ctx.rotate(isl.rot);

      // Drop shadow into surrounding water.
      ctx.fillStyle = "rgba(1, 7, 14, 0.55)";
      ctx.beginPath();
      ctx.ellipse(3, 5, isl.rx + 4, isl.ry + 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Masonry/silt bar body.
      const islGrad = ctx.createLinearGradient(0, -isl.ry, 0, isl.ry);
      islGrad.addColorStop(0, "#122b3d");
      islGrad.addColorStop(1, "#091824");
      ctx.fillStyle = islGrad;
      ctx.strokeStyle = "rgba(74, 186, 214, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, isl.rx, isl.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner terrace contour line.
      ctx.strokeStyle = "rgba(45, 212, 191, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, isl.rx * 0.68, isl.ry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    // 7. Cross-aqueduct bridges / stone arch spans.
    for (let i = 0; i < AQUEDUCT_BRIDGES.length; i += 1) {
      const b = AQUEDUCT_BRIDGES[i];
      ctx.save();
      // Cast shadow onto water below.
      ctx.fillStyle = "rgba(0, 6, 12, 0.45)";
      ctx.fillRect(b.x + 6, 0, b.width, LOGICAL_HEIGHT);

      // Bridge deck.
      const deckGrad = ctx.createLinearGradient(b.x, 0, b.x + b.width, 0);
      deckGrad.addColorStop(0, "#0b2030");
      deckGrad.addColorStop(0.5, "#17384f");
      deckGrad.addColorStop(1, "#0b2030");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(b.x, 0, b.width, LOGICAL_HEIGHT);

      // Parapet rails with faint accent lighting.
      ctx.strokeStyle = "rgba(56, 217, 245, 0.34)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x, 0);
      ctx.lineTo(b.x, LOGICAL_HEIGHT);
      ctx.moveTo(b.x + b.width, 0);
      ctx.lineTo(b.x + b.width, LOGICAL_HEIGHT);
      ctx.stroke();

      // Bridge deck expansion seams.
      ctx.strokeStyle = "rgba(56, 217, 245, 0.12)";
      ctx.lineWidth = 1;
      for (let y = 36; y < LOGICAL_HEIGHT; y += 48) {
        ctx.beginPath();
        ctx.moveTo(b.x + 2, y);
        ctx.lineTo(b.x + b.width - 2, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Glowing sluice gauge beacons at branch junctions.
    for (let i = 0; i < SLUICE_NODES.length; i += 1) {
      const n = SLUICE_NODES[i];
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.4 + i * 1.1);

      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.25 + pulse * 0.25;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 12 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.9;
      ctx.fillStyle = "#061826";
      ctx.beginPath();
      ctx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "600 10px 'Cascadia Code', Consolas, monospace";
      ctx.fillStyle = "rgba(215, 244, 255, 0.72)";
      ctx.textAlign = "center";
      ctx.fillText(n.label, n.x, n.y - 16);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPlayfieldFrame() {
    ctx.save();
    ctx.translate(state.offsetX, state.offsetY);
    ctx.scale(state.scale, state.scale);

    // Phase 3 braided delta aqueduct 2D environment.
    drawAqueductBasinTerrain();
    drawBraidedAqueduct();

    // Subtle futuristic overlays (stronger on title screen, gentler during play).
    ctx.save();
    ctx.globalAlpha = state.screen === "playing" ? 0.35 : 0.72;
    drawOpticalRings();
    drawSpectralWaves();
    ctx.restore();

    drawParticles();

    // Flat reference grid (toggleable).
    if (state.showGrid) {
      ctx.strokeStyle = "rgba(56, 217, 245, 0.08)";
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

    // Pointer reticle when actively playing.
    if (state.screen === "playing") {
      const { x, y, active } = state.pointer;
      const lvl = LEVELS[state.selectedLevel];
      ctx.strokeStyle = active ? lvl.accent : "rgba(138, 180, 198, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, active ? 20 : 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 217, 245, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Subtle logical boundary frame.
    ctx.strokeStyle = "rgba(56, 217, 245, 0.28)";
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
