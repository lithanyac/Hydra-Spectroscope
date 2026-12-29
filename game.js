(() => {
  "use strict";

  const stageContainer = document.getElementById("stage-container");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudScore = document.getElementById("hud-score");
  const hudMoves = document.getElementById("hud-moves");
  const hudTimer = document.getElementById("hud-timer");
  const hudFps = document.getElementById("hud-fps");
  const hudWavelength = document.getElementById("hud-wavelength");
  const viewportInfo = document.getElementById("viewport-info");
  const canvasOverlay = document.getElementById("canvas-overlay");
  const overlayHint = document.getElementById("overlay-hint");

  const titleScreen = document.getElementById("title-screen");
  const panelInstructions = document.getElementById("panel-instructions");
  const panelLevels = document.getElementById("panel-levels");
  const panelResult = document.getElementById("panel-result");
  const resultTitle = document.getElementById("result-title");
  const resultSummary = document.getElementById("result-summary");
  const selectedLevelLabel = document.getElementById("selected-level-label");

  const btnStart = document.getElementById("btn-start");
  const btnLevels = document.getElementById("btn-levels");
  const btnInstructions = document.getElementById("btn-instructions");
  const btnCloseInstructions = document.getElementById("btn-close-instructions");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnRetryLevel = document.getElementById("btn-retry-level");
  const btnMenu = document.getElementById("btn-menu");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");
  const btnSound = document.getElementById("btn-sound");
  const btnRotatePrism = document.getElementById("btn-rotate-prism");
  const btnSwitchBand = document.getElementById("btn-switch-band");
  const btnToggleGrid = document.getElementById("btn-toggle-grid");
  const btnReset = document.getElementById("btn-reset");
  const levelCards = Array.from(document.querySelectorAll(".level-card"));

  if (!ctx || !stageContainer) {
    return;
  }

  // Logical reference frame scaled cleanly inside any viewport size.
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  // Elemental stopcock (valve) nodes controlling braided delta aqueduct channels.
  const elementalValves = [
    {
      id: "intake",
      label: "H2O",
      element: "Hydro",
      x: 260,
      y: 360,
      radius: 26,
      color: "#38d9f5",
      wavelength: "486 nm",
      open: true,
    },
    {
      id: "north",
      label: "ION",
      element: "Ion",
      x: 560,
      y: 190,
      radius: 24,
      color: "#2dd4bf",
      wavelength: "532 nm",
      open: true,
    },
    {
      id: "center",
      label: "THM",
      element: "Thermal",
      x: 640,
      y: 360,
      radius: 24,
      color: "#facc15",
      wavelength: "589 nm",
      open: true,
    },
    {
      id: "south",
      label: "PLS",
      element: "Plasma",
      x: 560,
      y: 530,
      radius: 24,
      color: "#a78bfa",
      wavelength: "434 nm",
      open: false,
    },
    {
      id: "east",
      label: "OUT",
      element: "Delta",
      x: 980,
      y: 360,
      radius: 26,
      color: "#38bdf8",
      wavelength: "496 nm",
      open: true,
    },
  ];

  // Braided delta aqueduct channel paths (cubic Bezier curves).
  const aqueductChannels = [
    // Main intake
    { from: [60, 360], cp1: [120, 360], cp2: [180, 360], to: [260, 360], width: 46, color: "#38d9f5", valves: ["intake"], speed: 95 },
    // Braid split from intake -> north / center / south
    { from: [260, 360], cp1: [340, 260], cp2: [430, 190], to: [560, 190], width: 34, color: "#2dd4bf", valves: ["intake"], speed: 80 },
    { from: [260, 360], cp1: [380, 390], cp2: [500, 330], to: [640, 360], width: 38, color: "#facc15", valves: ["intake"], speed: 90 },
    { from: [260, 360], cp1: [340, 460], cp2: [430, 530], to: [560, 530], width: 34, color: "#a78bfa", valves: ["intake"], speed: 78 },
    // Cross-braids connecting channels
    { from: [560, 190], cp1: [600, 245], cp2: [610, 310], to: [640, 360], width: 24, color: "#2dd4bf", valves: ["intake", "north"], speed: 72 },
    { from: [560, 530], cp1: [600, 475], cp2: [610, 410], to: [640, 360], width: 24, color: "#a78bfa", valves: ["intake", "south"], speed: 72 },
    // Eastbound braided convergence -> delta outlet basin
    { from: [560, 190], cp1: [720, 150], cp2: [860, 240], to: [980, 360], width: 34, color: "#2dd4bf", valves: ["intake", "north"], speed: 86 },
    { from: [640, 360], cp1: [760, 395], cp2: [870, 325], to: [980, 360], width: 38, color: "#facc15", valves: ["intake", "center"], speed: 94 },
    { from: [560, 530], cp1: [720, 570], cp2: [860, 480], to: [980, 360], width: 34, color: "#a78bfa", valves: ["intake", "south"], speed: 82 },
    // Final delta outflow branches
    { from: [980, 360], cp1: [1080, 300], cp2: [1150, 235], to: [1225, 220], width: 30, color: "#38d9f5", valves: ["east"], speed: 92 },
    { from: [980, 360], cp1: [1080, 360], cp2: [1150, 360], to: [1225, 360], width: 42, color: "#38bdf8", valves: ["east"], speed: 105 },
    { from: [980, 360], cp1: [1080, 420], cp2: [1150, 485], to: [1225, 500], width: 30, color: "#2dd4bf", valves: ["east"], speed: 88 },
  ];

  // Elemental spectral signatures: light colours and characteristic absorption lines (nm).
  const ELEMENT_SPECTRA = {
    intake: { name: "Hydro", label: "H2O", color: "#38d9f5", lines: [486, 656] },
    north:  { name: "Ion",     label: "ION", color: "#2dd4bf", lines: [468, 532] },
    center: { name: "Thermal", label: "THM", color: "#facc15", lines: [589, 612] },
    south:  { name: "Plasma",  label: "PLS", color: "#a78bfa", lines: [405, 434] },
  };

  function isValveOpen(id) {
    const v = elementalValves.find((item) => item.id === id);
    return Boolean(v && v.open);
  }

  function isChannelFlowing(channel) {
    return channel.valves.every(isValveOpen);
  }

  // Phase 19: Multiple selectable absorption-line light bands
  const LIGHT_BANDS = [
    { key: "A", label: "BAND A // FULL", shift: 0 },
    { key: "B", label: "BAND B // BLUE-SHIFT", shift: -18 },
    { key: "C", label: "BAND C // RED-SHIFT", shift: 18 },
  ];

  function getShiftedLines(spec) {
    const band = LIGHT_BANDS[state.bandIndex] || LIGHT_BANDS[0];
    return spec.lines.map((nm) => Math.max(385, Math.min(695, nm + band.shift)));
  }

  // Target elemental lock recipes per level (must match EXACTLY to unlock).
  const LEVEL_LOCKS = {
    1: { required: ["intake", "north", "center"], label: "Hydro + Ion + Thermal (3 Basic Locks)" },
    2: { required: ["intake", "north", "center"], label: "Dual Targets: Lane A (ION) + Lane B (THM)" },
    3: { required: ["intake", "north", "south"], label: "Hydro + Ion + Plasma" },
    4: { required: ["intake", "north", "center", "south"], label: "Full Spectrum" },
    5: { required: ["intake", "north", "center", "south"], label: "Final Master Resonance" },
  };

  function getActiveValveIds() {
    if (!isValveOpen("intake") || !isValveOpen("east")) {
      return [];
    }
    const ids = ["intake"];
    if (isValveOpen("north")) ids.push("north");
    if (isValveOpen("center")) ids.push("center");
    if (isValveOpen("south")) ids.push("south");
    return ids;
  }

  function getLockMatchStatus() {
    const recipe = LEVEL_LOCKS[state.level.number] || LEVEL_LOCKS[1];
    const activeIds = getActiveValveIds();
    const matched = recipe.required.filter((id) => activeIds.includes(id));
    const extras = activeIds.filter((id) => !recipe.required.includes(id));
    const prismAligned =
      state.level.number < 3 || (state.prismAngle % 360 === 0);
    const bandAligned =
      state.level.number < 5 || state.bandIndex === 0;
    const exactMatch =
      matched.length === recipe.required.length &&
      extras.length === 0 &&
      prismAligned &&
      bandAligned;
    return {
      recipe,
      activeIds,
      matched,
      extras,
      prismAligned,
      exactMatch,
    };
  }

  function playFeedbackTone(kind) {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ac = new AudioCtx();
      const now = ac.currentTime;
      const freqs = kind === "correct" ? [523.25, 659.25, 783.99] : [220, 185];
      freqs.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = kind === "correct" ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(kind === "correct" ? 0.08 : 0.05, now + idx * 0.08 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.32);
      });
    } catch (_err) {
      // Ignore audio errors if blocked by browser autoplay policy.
    }
  }

  function showFeedback(text, kind) {
    state.feedbackText = text;
    state.feedbackKind = kind; // "correct" | "incorrect"
    state.feedbackTimer = 2.1;
  }

  // Move budgets per level (refunds apply only on exact matches).
  const LEVEL_MOVE_BUDGETS = {
    1: 8,
    2: 7,
    3: 6,
    4: 6,
    5: 6,
  };
  const LEVEL_TIMERS = {
    1: 60,
    2: 45,
    3: 35,
    4: 28,
    5: 25,
  };
  const EXACT_MATCH_REFUND = 2;

  function updateMovesHud() {
    if (hudMoves) {
      hudMoves.textContent = String(state.movesLeft);
      hudMoves.style.color = state.movesLeft <= 2 ? "#fbbf24" : "";
    }
  }

  function updateTimerHud() {
    if (hudTimer) {
      const secs = Math.max(0, Math.ceil(state.timeLeft));
      hudTimer.textContent = `${secs}s`;
      hudTimer.style.color = secs <= 10 ? "#fb7185" : "";
    }
  }

  function resetMoveBudget() {
    state.movesLeft = LEVEL_MOVE_BUDGETS[state.level.number] || 8;
    state.timeTotal = LEVEL_TIMERS[state.level.number] || 60;
    state.timeLeft = state.timeTotal;
    updateMovesHud();
    updateTimerHud();
  }

  function checkExactMatch(toggledValve) {
    const status = getLockMatchStatus();
    if (status.exactMatch && !state.matchAwarded) {
      state.matchAwarded = true;
      state.score += 100 * state.level.number;
      state.matchFlash = 2.4;
      state.movesLeft += EXACT_MATCH_REFUND;
      updateMovesHud();
      if (hudScore) {
        hudScore.textContent = String(state.score);
      }
      const msg = `CORRECT MATCH  +${100 * state.level.number} PTS  (+${EXACT_MATCH_REFUND} MOVES)`;
      overlayHint.textContent = `${msg} — EXIT UNLOCKED`;
      showFeedback(msg, "correct");
      playFeedbackTone("correct");
      showResultPanel("win");
    } else if (!status.exactMatch) {
      state.matchAwarded = false;
      if (state.movesLeft <= 0 && state.screen === "playing") {
        const msg = "OUT OF MOVES — LEVEL FAILED";
        overlayHint.textContent = msg;
        showFeedback(msg, "incorrect");
        playFeedbackTone("incorrect");
        showResultPanel("lose");
      } else if (toggledValve && status.extras.includes(toggledValve.id) && toggledValve.open) {
        const msg = `INCORRECT BAND — CLOSE ${toggledValve.label}`;
        overlayHint.textContent = msg;
        showFeedback(msg, "incorrect");
        playFeedbackTone("incorrect");
      }
    }
  }

  function showResultPanel(outcome) {
    if (!panelResult) return;
    const isWin = outcome === "win";
    const hasNext = state.level.number < 5;
    state.levelOutcome = outcome;

    if (isWin && state.level.number >= state.unlockedLevel && state.level.number < 5) {
      state.unlockedLevel = state.level.number + 1;
      try {
        localStorage.setItem("hydro_spectroscope_unlocked", String(state.unlockedLevel));
      } catch (_err) {
        // Ignore storage errors
      }
      updateLevelCardLocks();
    }

    panelResult.hidden = false;
    resultTitle.textContent = isWin
      ? state.level.number === 2
        ? "Level 2 Complete — Level 3 Unlocked!"
        : state.level.number === 3
          ? "Level 3 Complete — Level 4 Unlocked!"
          : state.level.number === 4
            ? "Level 4 Complete — Final Level Unlocked!"
            : "Final Level Complete — Master Victory!"
      : `Level ${state.level.number} Failed`;
    resultSummary.textContent = isWin
      ? `All elemental targets activated! Score: ${state.score} · Moves remaining: ${state.movesLeft} · Time left: ${Math.ceil(state.timeLeft)}s.`
      : state.timeLeft <= 0
        ? `Time expired before matching all elemental targets. Try again!`
        : `You ran out of moves before aligning all elemental locks. Try again!`;
    btnNextLevel.hidden = !isWin;
    btnNextLevel.textContent = hasNext ? `Next Level (${state.level.number + 1})` : "Play Level 1";
  }

  function updateLevelCardLocks() {
    levelCards.forEach((card) => {
      const num = Number(card.dataset.level) || 1;
      const locked = num > state.unlockedLevel;
      card.disabled = locked;
      card.style.opacity = locked ? "0.45" : "1";
      card.style.cursor = locked ? "not-allowed" : "pointer";
      const badge = card.querySelector(".level-badge");
      if (badge) {
        badge.textContent = locked ? `Level ${num} · Locked` : `Level ${num}`;
      }
    });
  }

  function startLevelByNumber(num) {
    const card = levelCards.find((c) => Number(c.dataset.level) === num) || levelCards[0];
    if (card) {
      levelCards.forEach((c) => c.classList.remove("is-selected"));
      card.classList.add("is-selected");
      state.level = {
        number: Number(card.dataset.level) || 1,
        name: card.dataset.name || "Surface Refraction",
        wavelength: card.dataset.wavelength || "486 nm",
      };
      selectedLevelLabel.textContent = `Level ${state.level.number} — ${state.level.name}`;
    }
    // Reset valve states cleanly for the new level so the player solves fresh.
    elementalValves.forEach((v) => {
      if (v.id === "intake" || v.id === "east") {
        v.open = true;
      } else if (v.id === "north") {
        v.open = true;
      } else {
        v.open = false;
      }
    });
    if (panelResult) panelResult.hidden = true;
    state.levelOutcome = null;
    setScreen("playing");
  }

  function getActiveElements() {
    return getActiveValveIds().map((id) => ELEMENT_SPECTRA[id]);
  }

  // Bioluminescent particles drifting through the futuristic background.
  const PARTICLE_COUNT = 42;
  const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
    x: Math.random() * LOGICAL_WIDTH,
    y: Math.random() * LOGICAL_HEIGHT,
    r: 1 + Math.random() * 2.4,
    speed: 14 + Math.random() * 34,
    alpha: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    hue: Math.random() > 0.35 ? 190 : 168,
  }));

  const state = {
    screen: "title", // "title" | "instructions" | "levels" | "playing"
    level: {
      number: 1,
      name: "Surface Refraction",
      wavelength: "486 nm",
    },
    width: 0,
    height: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    showGrid: true,
    time: 0,
    score: 0,
    unlockedLevel: (() => {
      try {
        const saved = Number(localStorage.getItem("hydro_spectroscope_unlocked"));
        return Number.isFinite(saved) && saved >= 2 ? Math.min(5, saved) : 2;
      } catch (_err) {
        return 2;
      }
    })(),
    paused: false,
    soundEnabled: true,
    movesLeft: 8,
    timeTotal: 60,
    timeLeft: 60,
    prismAngle: 0,
    bandIndex: 0,
    siltGateOpen: false,
    northGateOpen: true,
    matchAwarded: false,
    matchFlash: 0,
    feedbackText: "",
    feedbackKind: "correct",
    feedbackTimer: 0,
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
    titleScreen.hidden = nextScreen !== "title";
    panelInstructions.hidden = nextScreen !== "instructions";
    panelLevels.hidden = nextScreen !== "levels";
    if (panelResult && nextScreen !== "playing") {
      panelResult.hidden = true;
    }
    canvasOverlay.hidden = nextScreen !== "playing";
    btnMenu.hidden = nextScreen !== "playing";
    if (btnPause) btnPause.hidden = nextScreen !== "playing";
    if (btnRestart) btnRestart.hidden = nextScreen !== "playing";
    if (nextScreen !== "playing") {
      state.paused = false;
      if (btnPause) btnPause.textContent = "Pause";
    }

    if (nextScreen === "playing") {
      state.matchAwarded = false;
      resetMoveBudget();
      const recipe = LEVEL_LOCKS[state.level.number] || LEVEL_LOCKS[1];
      hudWavelength.textContent = state.level.wavelength;
      overlayHint.textContent = `Level ${state.level.number} Target Lock: ${recipe.label} — ${state.movesLeft} moves available`;
      checkExactMatch();
    }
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

    btnStart.addEventListener("click", () => setScreen("playing"));
    btnInstructions.addEventListener("click", () => setScreen("instructions"));
    btnLevels.addEventListener("click", () => setScreen("levels"));
    btnCloseInstructions.addEventListener("click", () => setScreen("title"));
    btnCloseLevels.addEventListener("click", () => setScreen("title"));
    btnMenu.addEventListener("click", () => setScreen("title"));
    if (btnPause) {
      btnPause.addEventListener("click", () => {
        if (state.screen !== "playing") return;
        state.paused = !state.paused;
        btnPause.textContent = state.paused ? "Resume" : "Pause";
        overlayHint.textContent = state.paused ? "GAME PAUSED — click Resume or press P" : `Level ${state.level.number} resumed`;
      });
    }
    if (btnRestart) {
      btnRestart.addEventListener("click", () => {
        state.prismAngle = 0;
        state.bandIndex = 0;
        state.siltGateOpen = false;
        state.northGateOpen = true;
        if (btnSwitchBand) btnSwitchBand.textContent = "Band: A";
        startLevelByNumber(state.level.number);
      });
    }
    if (btnSound) {
      btnSound.addEventListener("click", () => {
        state.soundEnabled = !state.soundEnabled;
        btnSound.setAttribute("aria-pressed", String(state.soundEnabled));
        btnSound.textContent = `Sound: ${state.soundEnabled ? "On" : "Off"}`;
      });
    }
    btnNextLevel.addEventListener("click", () => {
      const nextNum = state.level.number < 5 ? state.level.number + 1 : 1;
      startLevelByNumber(nextNum);
    });
    btnRetryLevel.addEventListener("click", () => {
      startLevelByNumber(state.level.number);
    });

    levelCards.forEach((card) => {
      card.addEventListener("click", () => {
        levelCards.forEach((c) => c.classList.remove("is-selected"));
        card.classList.add("is-selected");

        state.level = {
          number: Number(card.dataset.level) || 1,
          name: card.dataset.name || "Surface Refraction",
          wavelength: card.dataset.wavelength || "486 nm",
        };
        selectedLevelLabel.textContent = `Level ${state.level.number} — ${state.level.name}`;
        hudWavelength.textContent = state.level.wavelength;
        setScreen("title");
      });
    });

    canvas.addEventListener("pointermove", (e) => {
      if (state.screen !== "playing") {
        return;
      }
      const pos = clientToLogical(e.clientX, e.clientY);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
      state.pointer.active = true;
      const nm = Math.round(380 + (pos.x / LOGICAL_WIDTH) * 320);
      hudWavelength.textContent = `${nm} nm`;
      overlayHint.textContent = `Logical (${Math.round(pos.x)}, ${Math.round(pos.y)}) · ${nm} nm`;
    });

    canvas.addEventListener("pointerdown", (e) => {
      if (state.screen !== "playing" || state.paused) {
        return;
      }
      const pos = clientToLogical(e.clientX, e.clientY);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
      state.pointer.active = true;

      for (let i = 0; i < elementalValves.length; i += 1) {
        const v = elementalValves[i];
        const dx = pos.x - v.x;
        const dy = pos.y - v.y;
        if (dx * dx + dy * dy <= (v.radius + 8) * (v.radius + 8)) {
          if (state.movesLeft <= 0) {
            const msg = "OUT OF MOVES — CLICK RESET VIEW";
            overlayHint.textContent = msg;
            showFeedback(msg, "incorrect");
            playFeedbackTone("incorrect");
            return;
          }
          state.movesLeft -= 1;
          updateMovesHud();
          v.open = !v.open;
          hudWavelength.textContent = v.wavelength;
          overlayHint.textContent = `${v.element} valve (${v.label}) ${v.open ? "OPEN" : "CLOSED"} — ${state.movesLeft} moves left`;
          checkExactMatch(v);
          return;
        }
      }

      // Phase 20: Interactive advanced flood gates on Levels 3 & 4
      if (state.level.number >= 3) {
        if (pos.x >= 405 && pos.x <= 445 && pos.y >= 460 && pos.y <= 540) {
          state.siltGateOpen = !state.siltGateOpen;
          showFeedback(
            state.siltGateOpen ? "SILT GATE CLEARED" : "SILT GATE SEALED",
            state.siltGateOpen ? "correct" : "incorrect"
          );
          playFeedbackTone(state.siltGateOpen ? "correct" : "incorrect");
          return;
        }
        if (state.level.number === 4 && pos.x >= 405 && pos.x <= 445 && pos.y >= 150 && pos.y <= 230) {
          state.northGateOpen = !state.northGateOpen;
          showFeedback(
            state.northGateOpen ? "NORTH GATE CLEARED" : "NORTH GATE SEALED",
            state.northGateOpen ? "correct" : "incorrect"
          );
          playFeedbackTone(state.northGateOpen ? "correct" : "incorrect");
          return;
        }
      }

      // Phase 11: Independent lane spectroscope clicking on Level 2
      if (state.level.number === 2) {
        const laneControls = [
          { x: 785, y: 175, valveId: "north", laneName: "Lane A" },
          { x: 785, y: 495, valveId: "center", laneName: "Lane B" },
        ];
        for (let i = 0; i < laneControls.length; i += 1) {
          const lc = laneControls[i];
          const dx = pos.x - lc.x;
          const dy = pos.y - lc.y;
          if (dx * dx + dy * dy <= 34 * 34) {
            const v = elementalValves.find((item) => item.id === lc.valveId);
            if (!v) return;
            if (state.movesLeft <= 0) {
              const msg = "OUT OF MOVES — CLICK RESET VIEW";
              overlayHint.textContent = msg;
              showFeedback(msg, "incorrect");
              playFeedbackTone("incorrect");
              return;
            }
            state.movesLeft -= 1;
            updateMovesHud();
            v.open = !v.open;
            hudWavelength.textContent = v.wavelength;
            overlayHint.textContent = `${lc.laneName} (${v.label}) ${v.open ? "LOCKED" : "OPEN"} — ${state.movesLeft} moves left`;
            checkExactMatch(v);
            return;
          }
        }
      }
    });

    canvas.addEventListener("pointerleave", () => {
      state.pointer.active = false;
    });

    function rotatePrism() {
      state.prismAngle = (state.prismAngle + 30) % 360;
      const aligned = state.prismAngle === 0;
      overlayHint.textContent = aligned
        ? `Prism rotated to 0° — light bands aligned`
        : `Prism rotated to ${state.prismAngle}° — align to 0° to lock`;
      checkExactMatch();
    }

    if (btnRotatePrism) {
      btnRotatePrism.addEventListener("click", rotatePrism);
    }

    function switchBand() {
      state.bandIndex = (state.bandIndex + 1) % LIGHT_BANDS.length;
      const band = LIGHT_BANDS[state.bandIndex];
      if (btnSwitchBand) {
        btnSwitchBand.textContent = `Band: ${band.key}`;
      }
      overlayHint.textContent = `Switched to ${band.label} (${band.shift >= 0 ? "+" : ""}${band.shift} nm shift)`;
      checkExactMatch();
    }

    if (btnSwitchBand) {
      btnSwitchBand.addEventListener("click", switchBand);
    }

    window.addEventListener("keydown", (e) => {
      if (state.screen === "playing" && (e.key === "r" || e.key === "R")) {
        rotatePrism();
      } else if (state.screen === "playing" && (e.key === "b" || e.key === "B")) {
        switchBand();
      } else if (state.screen === "playing" && (e.key === "p" || e.key === "P")) {
        state.paused = !state.paused;
        if (btnPause) btnPause.textContent = state.paused ? "Resume" : "Pause";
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
      state.matchAwarded = false;
      resetMoveBudget();
      hudWavelength.textContent = state.level.wavelength;
      resizeCanvas();
    });
  }

  function updateParticles(dt) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.speed * dt;
      p.x += Math.sin(state.time * 0.8 + p.phase) * 12 * dt;
      if (p.y < -10) {
        p.y = LOGICAL_HEIGHT + 10;
        p.x = Math.random() * LOGICAL_WIDTH;
      }
    }
  }

  function drawBackground() {
    const grad = ctx.createRadialGradient(
      state.width * 0.5,
      state.height * 0.25,
      state.width * 0.05,
      state.width * 0.5,
      state.height * 0.5,
      Math.max(state.width, state.height) * 0.85
    );
    grad.addColorStop(0, "#0b3550");
    grad.addColorStop(0.45, "#061b2d");
    grad.addColorStop(1, "#020a12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function drawHolographicRings(cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer rotating dashed ring.
    ctx.save();
    ctx.rotate(state.time * 0.12);
    ctx.strokeStyle = "rgba(56, 217, 245, 0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating ring with tick marks.
    ctx.save();
    ctx.rotate(-state.time * 0.18);
    ctx.strokeStyle = "rgba(45, 212, 191, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const inner = i % 3 === 0 ? 182 : 188;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * 195, Math.sin(a) * 195);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawSpectralWaves(levelFactor) {
    const waveGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, 0);
    waveGrad.addColorStop(0, "#6366f1");
    waveGrad.addColorStop(0.28, "#38bdf8");
    waveGrad.addColorStop(0.54, "#2dd4bf");
    waveGrad.addColorStop(0.8, "#facc15");
    waveGrad.addColorStop(1, "#f43f5e");

    const midY = LOGICAL_HEIGHT * 0.5;
    for (let layer = 0; layer < 3; layer += 1) {
      ctx.save();
      ctx.strokeStyle = waveGrad;
      ctx.globalAlpha = layer === 0 ? 0.8 : 0.26;
      ctx.lineWidth = layer === 0 ? 3 : 2;
      ctx.beginPath();
      const speed = (1.6 + layer * 0.55) * (0.85 + levelFactor * 0.2);
      const amp = 28 + layer * 18;
      for (let x = 0; x <= LOGICAL_WIDTH; x += 8) {
        const y =
          midY +
          Math.sin(x * (0.01 + layer * 0.002) + state.time * speed) * amp +
          Math.cos(x * 0.0045 - state.time * (0.8 + layer * 0.25)) * 18;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      ctx.fillStyle = `hsla(${p.hue}, 90%, 72%, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAqueductTerraces() {
    ctx.save();
    // Carved basalt terrace contours for the 2D game background.
    ctx.strokeStyle = "rgba(72, 138, 172, 0.12)";
    ctx.lineWidth = 2;
    const contours = [
      { y: 120, amp: 24, freq: 0.0045 },
      { y: 265, amp: 18, freq: 0.0055 },
      { y: 455, amp: 18, freq: 0.0055 },
      { y: 600, amp: 24, freq: 0.0045 },
    ];
    for (let i = 0; i < contours.length; i += 1) {
      const c = contours[i];
      ctx.beginPath();
      for (let x = 0; x <= LOGICAL_WIDTH; x += 24) {
        const y = c.y + Math.sin(x * c.freq + i * 1.4) * c.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Intake & delta basin arches
    ctx.fillStyle = state.level.number === 1 ? "rgba(14, 62, 84, 0.58)" : "rgba(11, 44, 66, 0.65)";
    ctx.strokeStyle = state.level.number === 1 ? "rgba(125, 224, 242, 0.34)" : "rgba(110, 198, 224, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(60, 360, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gentle calm water ripple rings for Level 1 environment
    if (state.level.number === 1) {
      const ripple = (state.time * 18) % 34;
      ctx.save();
      ctx.strokeStyle = `rgba(125, 232, 248, ${0.32 * (1 - ripple / 34)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(60, 360, 44 + ripple, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(1225, 220, 26, 0, Math.PI * 2);
    ctx.arc(1225, 360, 36, 0, Math.PI * 2);
    ctx.arc(1225, 500, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function traceChannelPath(ch) {
    ctx.beginPath();
    ctx.moveTo(ch.from[0], ch.from[1]);
    ctx.bezierCurveTo(ch.cp1[0], ch.cp1[1], ch.cp2[0], ch.cp2[1], ch.to[0], ch.to[1]);
  }

  function drawBraidedAqueducts() {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Pass 1: Stone outer banks
    for (let i = 0; i < aqueductChannels.length; i += 1) {
      const ch = aqueductChannels[i];
      traceChannelPath(ch);
      ctx.strokeStyle = "#173042";
      ctx.lineWidth = ch.width + 16;
      ctx.stroke();

      traceChannelPath(ch);
      ctx.strokeStyle = "rgba(148, 210, 230, 0.2)";
      ctx.lineWidth = ch.width + 12;
      ctx.stroke();
    }

    // Pass 2: Recessed dark aqueduct trough
    for (let i = 0; i < aqueductChannels.length; i += 1) {
      const ch = aqueductChannels[i];
      traceChannelPath(ch);
      ctx.strokeStyle = "#061624";
      ctx.lineWidth = ch.width;
      ctx.stroke();
    }

    // Pass 3: Flowing elemental water paths
    for (let i = 0; i < aqueductChannels.length; i += 1) {
      const ch = aqueductChannels[i];
      const flowing = isChannelFlowing(ch);

      traceChannelPath(ch);
      ctx.strokeStyle = ch.color;
      ctx.globalAlpha = flowing ? 0.34 : 0.08;
      ctx.lineWidth = ch.width - 8;
      ctx.stroke();

      if (flowing) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = "#e0f7ff";
        ctx.lineWidth = Math.max(2, ch.width * 0.12);
        ctx.setLineDash([18, 26]);
        const calmFactor = state.level.number === 1 ? 0.62 : 0.85 + state.level.number * 0.12;
        ctx.lineDashOffset = -state.time * ch.speed * calmFactor;
        traceChannelPath(ch);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawElementalValves() {
    for (let i = 0; i < elementalValves.length; i += 1) {
      const v = elementalValves[i];
      ctx.save();
      ctx.translate(v.x, v.y);

      // Outer glowing ring
      ctx.beginPath();
      ctx.arc(0, 0, v.radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(4, 15, 25, 0.9)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = v.open ? v.color : "rgba(148, 163, 184, 0.45)";
      ctx.stroke();

      // Metallic stopcock body
      ctx.beginPath();
      ctx.arc(0, 0, v.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#102838";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = v.open ? "rgba(224, 247, 255, 0.65)" : "rgba(100, 116, 139, 0.5)";
      ctx.stroke();

      // Rotatable cross-handle (horizontal = open, diagonal = closed)
      ctx.save();
      ctx.rotate(v.open ? 0 : Math.PI * 0.25);
      ctx.strokeStyle = v.open ? v.color : "#64748b";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-v.radius * 0.68, 0);
      ctx.lineTo(v.radius * 0.68, 0);
      ctx.moveTo(0, -v.radius * 0.68);
      ctx.lineTo(0, v.radius * 0.68);
      ctx.stroke();
      ctx.restore();

      // Center cap with element code
      ctx.beginPath();
      ctx.arc(0, 0, v.radius * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = "#061522";
      ctx.fill();
      ctx.fillStyle = v.open ? "#e6f7fc" : "#94a3b8";
      ctx.font = "600 10px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(v.label, 0, 0.5);

      ctx.restore();
    }
  }

  function drawConfluentSpectroscope() {
    const active = getActiveElements();
    const prismX = 980;
    const prismY = 360;

    // 1. Incoming confluent light beam from the braided channels
    if (active.length > 0) {
      ctx.save();
      const beamGrad = ctx.createLinearGradient(640, prismY, prismX, prismY);
      beamGrad.addColorStop(0, "rgba(255, 255, 255, 0.0)");
      beamGrad.addColorStop(0.5, active[0].color);
      beamGrad.addColorStop(1, "#e6f7fc");
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 6 + active.length * 1.5;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(680, prismY);
      ctx.lineTo(prismX, prismY);
      ctx.stroke();

      // Core white-hot beam
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = "#f0fbff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(720, prismY);
      ctx.lineTo(prismX, prismY);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Dispersed elemental light fan exiting the prism toward the spectrum analyzer
    const barX = 876;
    const barY = 594;
    const barW = 364;
    const barH = 34;

    if (active.length > 0 && isValveOpen("east")) {
      ctx.save();
      for (let i = 0; i < active.length; i += 1) {
        const el = active[i];
        const t = (el.lines[0] - 380) / 320;
        const targetX = barX + Math.max(0.04, Math.min(0.96, t)) * barW;

        ctx.beginPath();
        ctx.moveTo(prismX + 18, prismY);
        ctx.lineTo(targetX - 18, barY);
        ctx.lineTo(targetX + 18, barY);
        ctx.closePath();
        ctx.fillStyle = el.color;
        ctx.globalAlpha = 0.14;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(prismX + 18, prismY);
        ctx.lineTo(targetX, barY);
        ctx.strokeStyle = el.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Confluent-channel optical prism housing around the east junction (rotatable)
    ctx.save();
    ctx.translate(prismX, prismY);
    ctx.rotate(-Math.PI * 0.5 + (state.prismAngle * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(42, 34);
    ctx.lineTo(-42, 34);
    ctx.closePath();
    ctx.fillStyle = "rgba(56, 217, 245, 0.12)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = active.length > 0 ? "rgba(186, 242, 255, 0.72)" : "rgba(148, 163, 184, 0.35)";
    ctx.stroke();
    ctx.restore();

    // Prism rotation readout badge
    ctx.save();
    ctx.font = "600 10px ui-monospace, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = state.prismAngle === 0 ? "#2dd4bf" : "#fbbf24";
    ctx.fillText(`PRISM ${state.prismAngle}°`, prismX, prismY - 56);
    ctx.restore();

    // Level 2 Phase 10: Split-lane dual spectroscope devices & dual targets
    if (state.level.number === 2) {
      drawSplitLaneSpectroscopes();
    }

    // 4. Spectrum analyzer panel with continuous rainbow + dark absorption lines
    ctx.save();
    ctx.fillStyle = "rgba(4, 15, 25, 0.88)";
    ctx.strokeStyle = "rgba(56, 217, 245, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX - 16, barY - 30, barW + 32, barH + 72, 10);
    ctx.fill();
    ctx.stroke();

    // Header label
    ctx.fillStyle = "#8ab0bf";
    ctx.font = "600 10px ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const specTitle =
      state.level.number === 1
        ? "LVL 1 SIMPLE ARRAY  //  380–700 nm"
        : "CONFLUENT SPECTROSCOPE  //  380–700 nm";
    ctx.fillText(specTitle, barX, barY - 14);

    // Continuous visible spectrum bar
    const specGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    specGrad.addColorStop(0.0, "#4c1d95");
    specGrad.addColorStop(0.16, "#3b82f6");
    specGrad.addColorStop(0.32, "#06b6d4");
    specGrad.addColorStop(0.5, "#10b981");
    specGrad.addColorStop(0.68, "#facc15");
    specGrad.addColorStop(0.84, "#f97316");
    specGrad.addColorStop(1.0, "#dc2626");

    ctx.fillStyle = active.length > 0 && isValveOpen("east") ? specGrad : "#0f172a";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Stamp dark absorption lines for active flowing elements (band-shifted)
    if (active.length > 0 && isValveOpen("east")) {
      for (let i = 0; i < active.length; i += 1) {
        const el = active[i];
        const lines = getShiftedLines(el);
        for (let j = 0; j < lines.length; j += 1) {
          const nm = lines[j];
          const lx = barX + ((nm - 380) / 320) * barW;

          // Dark absorption trough
          ctx.fillStyle = "#020617";
          ctx.fillRect(lx - 1.75, barY, 3.5, barH);

          // Subtle colored marker tick below bar
          ctx.fillStyle = el.color;
          ctx.fillRect(lx - 1, barY + barH + 2, 2, 5);
        }
      }
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.font = "500 11px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("NO CONFLUENT SIGNAL — OPEN H2O & OUT VALVES", barX + barW * 0.5, barY + barH * 0.5 + 1);
    }

    // Phase 5: Target connect locks aligned directly with required absorption lines
    const lockStatus = getLockMatchStatus();
    for (let i = 0; i < lockStatus.recipe.required.length; i += 1) {
      const reqId = lockStatus.recipe.required[i];
      const spec = ELEMENT_SPECTRA[reqId];
      const isMatched = lockStatus.matched.includes(reqId);
      const reqLines = getShiftedLines(spec);
      for (let j = 0; j < reqLines.length; j += 1) {
        const lx = barX + ((reqLines[j] - 380) / 320) * barW;
        // Connect lock pin above spectrum bar
        ctx.fillStyle = isMatched ? "#2dd4bf" : "rgba(148, 163, 184, 0.55)";
        ctx.beginPath();
        ctx.arc(lx, barY - 6, 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (isMatched) {
          ctx.strokeStyle = spec.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lx, barY - 3);
          ctx.lineTo(lx, barY);
          ctx.stroke();
        }
      }
    }

    // Compact lock match status badge on right edge of spectrum header
    ctx.textAlign = "right";
    ctx.font = "700 10px ui-monospace, Consolas, monospace";
    if (lockStatus.exactMatch) {
      ctx.fillStyle = "#2dd4bf";
      ctx.fillText("EXACT MATCH", barX + barW, barY - 14);
    } else if (lockStatus.extras.length > 0) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`EXTRA: ${lockStatus.extras.length}`, barX + barW, barY - 14);
    } else {
      ctx.fillStyle = "#8ab0bf";
      ctx.fillText(
        `LOCKS ${lockStatus.matched.length}/${lockStatus.recipe.required.length}`,
        barX + barW,
        barY - 14
      );
    }

    // Bottom-left compact Element Locks tray for quick level readability
    const trayX = 40;
    const trayY = 594;
    const trayW = 308;
    const trayH = 76;
    ctx.fillStyle = "rgba(4, 15, 25, 0.85)";
    ctx.strokeStyle = lockStatus.exactMatch
      ? "rgba(45, 212, 191, 0.65)"
      : "rgba(56, 217, 245, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(trayX, trayY - 30, trayW, trayH + 30, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8ab0bf";
    ctx.font = "600 10px ui-monospace, Consolas, monospace";
    ctx.fillText(
      `LEVEL ${state.level.number} ELEMENT LOCKS (${lockStatus.matched.length}/${lockStatus.recipe.required.length})`,
      trayX + 14,
      trayY - 13
    );

    const cardGap = 10;
    const count = lockStatus.recipe.required.length;
    const cardW = (trayW - 28 - cardGap * (count - 1)) / count;
    for (let i = 0; i < count; i += 1) {
      const reqId = lockStatus.recipe.required[i];
      const spec = ELEMENT_SPECTRA[reqId];
      const matched = lockStatus.matched.includes(reqId);
      const cx = trayX + 14 + i * (cardW + cardGap);
      const cy = trayY + 2;

      ctx.fillStyle = matched ? "rgba(13, 62, 74, 0.85)" : "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = matched ? spec.color : "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, 56, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = matched ? spec.color : "#94a3b8";
      ctx.font = "700 12px ui-monospace, Consolas, monospace";
      ctx.fillText(spec.label, cx + cardW * 0.5, cy + 22);

      ctx.fillStyle = matched ? "#e6f7fc" : "rgba(148, 163, 184, 0.65)";
      ctx.font = "500 9.5px ui-monospace, Consolas, monospace";
      ctx.fillText(matched ? "LOCKED" : `${spec.lines[0]}nm`, cx + cardW * 0.5, cy + 40);

      // Phase 7: Glowing connector line linking active light band to its elemental lock card
      if (matched) {
        const bandX = barX + ((spec.lines[0] - 380) / 320) * barW;
        const startX = cx + cardW * 0.5;
        const startY = cy + 2;
        ctx.save();
        ctx.strokeStyle = spec.color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo((startX + bandX) * 0.5, 530, bandX, barY + barH);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Phase 7: On-canvas Correct / Incorrect feedback toast banner
    if (state.feedbackTimer > 0 && state.feedbackText) {
      const alpha = Math.min(1, state.feedbackTimer * 1.4);
      const isCorrect = state.feedbackKind === "correct";
      ctx.save();
      ctx.globalAlpha = alpha;
      const bw = 360;
      const bh = 40;
      const bx = (LOGICAL_WIDTH - bw) * 0.5;
      const by = 30;
      ctx.fillStyle = isCorrect ? "rgba(6, 78, 59, 0.92)" : "rgba(120, 53, 15, 0.92)";
      ctx.strokeStyle = isCorrect ? "#2dd4bf" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isCorrect ? "#d1fae5" : "#fef3c7";
      ctx.font = "700 13px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.feedbackText, LOGICAL_WIDTH * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }

    // Active element light-colour legend pills
    let pillX = barX;
    const pillY = barY + barH + 22;
    ctx.font = "600 10px ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    const allElements = [
      ELEMENT_SPECTRA.intake,
      ELEMENT_SPECTRA.north,
      ELEMENT_SPECTRA.center,
      ELEMENT_SPECTRA.south,
    ];
    for (let i = 0; i < allElements.length; i += 1) {
      const el = allElements[i];
      const isOn = active.includes(el) && isValveOpen("east");
      ctx.fillStyle = isOn ? el.color : "rgba(100, 116, 139, 0.3)";
      ctx.beginPath();
      ctx.arc(pillX + 5, pillY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isOn ? "#e6f7fc" : "rgba(148, 163, 184, 0.45)";
      ctx.fillText(`${el.label} ${el.lines[0]}nm`, pillX + 14, pillY + 0.5);
      pillX += 92;
    }

    ctx.restore();
  }

  function drawFinalLevelEnvironment() {
    ctx.save();
    // Grand resonant halo around the central confluence prism
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.5);
    const aura = ctx.createRadialGradient(980, 360, 20, 980, 360, 175 + pulse * 24);
    aura.addColorStop(0, "rgba(250, 204, 21, 0.16)");
    aura.addColorStop(0.5, "rgba(56, 217, 245, 0.1)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(980, 360, 200, 0, Math.PI * 2);
    ctx.fill();

    // Array beam links from auxiliary spectroscope units to the Master Prism
    const sources = [
      { x: 410, y: 190, color: "#2dd4bf" },
      { x: 785, y: 360, color: "#facc15" },
      { x: 410, y: 530, color: "#a78bfa" },
    ];
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -state.time * 65;
    for (let i = 0; i < sources.length; i += 1) {
      const s = sources[i];
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(980, 360);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Final level header badge + live interconnected checklist
    const locksOk =
      isValveOpen("intake") &&
      isValveOpen("north") &&
      isValveOpen("center") &&
      isValveOpen("south") &&
      isValveOpen("east");
    const prismOk = state.prismAngle % 360 === 0;
    const bandOk = state.bandIndex === 0;

    ctx.fillStyle = "#facc15";
    ctx.font = "700 10.5px ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText("LEVEL 5 // FINAL RESONANCE ARRAY", 40, 56);

    ctx.font = "600 9.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = locksOk ? "#2dd4bf" : "#94a3b8";
    ctx.fillText(`${locksOk ? "✓" : "○"} ALL LOCKS`, 40, 74);
    ctx.fillStyle = prismOk ? "#2dd4bf" : "#fbbf24";
    ctx.fillText(`${prismOk ? "✓" : "○"} PRISM 0°`, 128, 74);
    ctx.fillStyle = bandOk ? "#2dd4bf" : "#fbbf24";
    ctx.fillText(`${bandOk ? "✓" : "○"} BAND A`, 214, 74);
    ctx.restore();
  }

  function drawComplexCanalMap() {
    ctx.save();
    // Interconnected bypass canals linking the multi-path junctions
    const links = [
      { from: [260, 360], to: [410, 190], color: "#38d9f5", active: isValveOpen("intake") && isValveOpen("north") },
      { from: [410, 190], to: [560, 360], color: "#2dd4bf", active: isValveOpen("intake") && isValveOpen("north") && isValveOpen("center") },
      { from: [560, 360], to: [785, 520], color: "#facc15", active: isValveOpen("intake") && isValveOpen("center") && isValveOpen("south") },
      { from: [260, 360], to: [410, 530], color: "#a78bfa", active: isValveOpen("intake") && isValveOpen("south") },
    ];

    ctx.lineCap = "round";
    for (let i = 0; i < links.length; i += 1) {
      const l = links[i];
      ctx.beginPath();
      ctx.moveTo(l.from[0], l.from[1]);
      ctx.lineTo(l.to[0], l.to[1]);
      ctx.strokeStyle = "#163042";
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.strokeStyle = l.color;
      ctx.globalAlpha = l.active ? 0.5 : 0.12;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Multiple auxiliary spectroscope units across Level 4
    const units = [
      { x: 410, y: 190, label: "UNIT-A", color: "#2dd4bf", active: isValveOpen("intake") && isValveOpen("north") },
      { x: 785, y: 360, label: "UNIT-B", color: "#facc15", active: isValveOpen("intake") && isValveOpen("center") },
      { x: 410, y: 530, label: "UNIT-C", color: "#a78bfa", active: isValveOpen("intake") && isValveOpen("south") },
    ];

    for (let i = 0; i < units.length; i += 1) {
      const u = units[i];
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, 12);
      ctx.lineTo(-16, 12);
      ctx.closePath();
      ctx.fillStyle = u.active ? "rgba(16, 48, 66, 0.9)" : "rgba(15, 23, 42, 0.72)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = u.active ? u.color : "rgba(148, 163, 184, 0.35)";
      ctx.stroke();

      ctx.fillStyle = u.active ? u.color : "#94a3b8";
      ctx.font = "700 8.5px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(u.label, 0, -24);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawObstacles() {
    ctx.save();

    // Moving water obstacles (drifting sediment/debris buoys)
    const obsCount = state.level.number === 5 ? 4 : state.level.number >= 3 ? 3 : 2;
    for (let i = 0; i < obsCount; i += 1) {
      const speedMult = state.level.number === 5 ? 0.34 : 0.22;
      const t = (state.time * (speedMult + i * 0.05) + i * 0.29) % 1;
      const ox = 320 + t * 560;
      const oy =
        i === 0
          ? 200 + Math.sin(state.time * 2.1) * 28
          : i === 1
            ? 360 + Math.cos(state.time * 1.9) * 34
            : 520 + Math.sin(state.time * 2.4 + 1) * 26;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 6 + i);

      // Warning halo
      ctx.beginPath();
      ctx.arc(ox, oy, 20 + pulse * 6, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.25 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Debris core
      ctx.beginPath();
      ctx.arc(ox, oy, 11, 0, Math.PI * 2);
      ctx.fillStyle = "#451a03";
      ctx.fill();
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#fed7aa";
      ctx.font = "700 10px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", ox, oy + 0.5);
    }

    // Phase 20: Interactive advanced flood gates on Levels 3+
    if (state.level.number >= 3) {
      const gates = [
        { x: 415, y: 468, label: "SILT GATE", open: state.siltGateOpen },
      ];
      if (state.level.number === 4) {
        gates.push({ x: 415, y: 158, label: "NORTH GATE", open: state.northGateOpen });
      }
      const warn = 0.5 + 0.5 * Math.sin(state.time * 5);

      for (let i = 0; i < gates.length; i += 1) {
        const g = gates[i];
        ctx.fillStyle = g.open ? "rgba(6, 78, 59, 0.72)" : "rgba(120, 53, 15, 0.8)";
        ctx.strokeStyle = g.open
          ? "#2dd4bf"
          : `rgba(251, 191, 36, ${0.55 + warn * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(g.x, g.y, 16, g.open ? 22 : 64, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = g.open ? "#99f6e4" : "#fde68a";
        ctx.font = "700 9px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(g.open ? `${g.label} ✓` : g.label, g.x + 8, g.y - 10);
      }

      // Moving floodgate obstacle / timed channel barrier across mid-canal
      const cycleSpeed = state.level.number === 5 ? 2.2 : state.level.number === 4 ? 1.8 : 1.3;
      const cycle = Math.sin(state.time * cycleSpeed);
      const barrierClosed = cycle > 0;
      const by = 290 + cycle * 44;
      ctx.fillStyle = barrierClosed ? "rgba(159, 18, 57, 0.72)" : "rgba(15, 118, 110, 0.55)";
      ctx.strokeStyle = barrierClosed ? "#fb7185" : "#2dd4bf";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(690, by, 14, 72, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = barrierClosed ? "#fecdd3" : "#99f6e4";
      ctx.font = "700 8.5px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(barrierClosed ? "BARRIER SEALED" : "BARRIER OPEN", 697, by - 9);
    }

    ctx.restore();
  }

  function drawComplexBraids() {
    const extraBraids = [
      { from: [260, 360], cp1: [420, 120], cp2: [680, 110], to: [980, 360], color: "#2dd4bf", active: isValveOpen("intake") && isValveOpen("north") },
      { from: [260, 360], cp1: [420, 600], cp2: [680, 610], to: [980, 360], color: "#a78bfa", active: isValveOpen("intake") && isValveOpen("south") },
      { from: [560, 190], cp1: [700, 260], cp2: [520, 460], to: [560, 530], color: "#38d9f5", active: isValveOpen("intake") && isValveOpen("north") && isValveOpen("south") },
    ];

    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < extraBraids.length; i += 1) {
      const b = extraBraids[i];
      ctx.beginPath();
      ctx.moveTo(b.from[0], b.from[1]);
      ctx.bezierCurveTo(b.cp1[0], b.cp1[1], b.cp2[0], b.cp2[1], b.to[0], b.to[1]);

      // Outer stone rim
      ctx.strokeStyle = "#163042";
      ctx.lineWidth = 22;
      ctx.stroke();

      // Inner trough
      ctx.strokeStyle = "#061624";
      ctx.lineWidth = 14;
      ctx.stroke();

      // Flowing plasma/ion water stream
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = b.active ? 0.52 : 0.12;
      ctx.lineWidth = 8;
      ctx.stroke();

      if (b.active) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = "#e0f7ff";
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 18]);
        ctx.lineDashOffset = -state.time * 115;
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // Subtle Prism Labyrinth badge
    ctx.fillStyle = "rgba(167, 139, 250, 0.85)";
    ctx.font = "700 10px ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`LEVEL ${state.level.number} // COMPLEX BRAID LABYRINTH`, 40, 38);
    ctx.restore();
  }

  function drawSplitLaneSpectroscopes() {
    const laneAOn = isValveOpen("intake") && isValveOpen("north");
    const laneBOn = isValveOpen("intake") && isValveOpen("center");

    ctx.save();
    // Subtle center divider splitting Lane A (upper) and Lane B (lower)
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = "rgba(56, 217, 245, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(290, 290);
    ctx.lineTo(920, 290);
    ctx.stroke();
    ctx.setLineDash([]);

    const lanes = [
      { x: 785, y: 175, label: "LANE A // SPEC-01", target: "TARGET: ION 532nm", color: "#2dd4bf", nm: 532, active: laneAOn },
      { x: 785, y: 495, label: "LANE B // SPEC-02", target: "TARGET: THM 589nm", color: "#facc15", nm: 589, active: laneBOn },
    ];

    const barX = 876;
    const barY = 594;
    const barW = 364;

    for (let i = 0; i < lanes.length; i += 1) {
      const ln = lanes[i];

      // Connect active lane spectroscope to its absorption light band on the spectrum bar
      if (ln.active) {
        const bandX = barX + ((ln.nm - 380) / 320) * barW;
        ctx.save();
        ctx.strokeStyle = ln.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ln.x, ln.y + 16);
        ctx.quadraticCurveTo((ln.x + bandX) * 0.5, ln.y + 85, bandX, barY);
        ctx.stroke();
        ctx.restore();
      }

      // Mini spectroscope prism device
      ctx.save();
      ctx.translate(ln.x, ln.y);
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(22, 16);
      ctx.lineTo(-22, 16);
      ctx.closePath();
      ctx.fillStyle = ln.active ? "rgba(16, 48, 66, 0.85)" : "rgba(15, 23, 42, 0.7)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ln.active ? ln.color : "rgba(148, 163, 184, 0.35)";
      ctx.stroke();
      ctx.restore();

      // Target readout pill beside each mini-spectroscope
      const px = ln.x + 34;
      const py = ln.y - 22;
      ctx.fillStyle = ln.active ? "rgba(6, 78, 59, 0.85)" : "rgba(4, 15, 25, 0.85)";
      ctx.strokeStyle = ln.active ? ln.color : "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, 168, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = ln.active ? ln.color : "#8ab0bf";
      ctx.font = "700 9.5px ui-monospace, Consolas, monospace";
      ctx.fillText(ln.label, px + 10, py + 14);

      ctx.fillStyle = ln.active ? "#e6f7fc" : "rgba(148, 163, 184, 0.72)";
      ctx.font = "600 10px ui-monospace, Consolas, monospace";
      ctx.fillText(ln.active ? `${ln.target}  ✓` : ln.target, px + 10, py + 30);
    }

    ctx.restore();
  }

  function drawPlayfieldFrame() {
    ctx.save();
    ctx.translate(state.offsetX, state.offsetY);
    ctx.scale(state.scale, state.scale);

    // Subtle futuristic playfield tint.
    ctx.fillStyle = "rgba(6, 22, 36, 0.42)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (state.showGrid) {
      ctx.strokeStyle = "rgba(56, 217, 245, 0.09)";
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

    drawAqueductTerraces();
    drawHolographicRings(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
    drawBraidedAqueducts();
    if (state.level.number >= 3) {
      drawComplexBraids();
    }
    if (state.level.number >= 4) {
      drawComplexCanalMap();
    }
    if (state.level.number === 5) {
      drawFinalLevelEnvironment();
    }
    if (state.level.number >= 2) {
      drawObstacles();
    }
    drawSpectralWaves(state.level.number);
    drawConfluentSpectroscope();
    drawElementalValves();
    drawParticles();

    // Pointer reticle when in playing view.
    if (state.screen === "playing") {
      const { x, y, active } = state.pointer;
      ctx.strokeStyle = active ? "rgba(56, 217, 245, 0.92)" : "rgba(138, 176, 191, 0.48)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, active ? 18 : 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Safe logical boundary outline.
    ctx.strokeStyle = "rgba(56, 217, 245, 0.3)";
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

    if (!state.paused) {
      updateParticles(dt);
      if (state.matchFlash > 0) {
        state.matchFlash = Math.max(0, state.matchFlash - dt);
      }
      if (state.feedbackTimer > 0) {
        state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);
      }
      if (state.screen === "playing" && !state.levelOutcome && state.timeLeft > 0) {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        updateTimerHud();
        if (state.timeLeft <= 0) {
          const msg = "TIME EXPIRED — LEVEL FAILED";
          overlayHint.textContent = msg;
          showFeedback(msg, "incorrect");
          playFeedbackTone("incorrect");
          showResultPanel("lose");
        }
      }
    }
    drawBackground();
    drawPlayfieldFrame();

    requestAnimationFrame(frame);
  }

  bindEvents();
  updateLevelCardLocks();
  setScreen("title");
  resizeCanvas();
  requestAnimationFrame(frame);
})();
