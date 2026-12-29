(() => {
  "use strict";

  const stageContainer = document.getElementById("stage-container");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudFps = document.getElementById("hud-fps");
  const hudWavelength = document.getElementById("hud-wavelength");
  const viewportInfo = document.getElementById("viewport-info");
  const overlayHint = document.getElementById("overlay-hint");
  const btnToggleGrid = document.getElementById("btn-toggle-grid");
  const btnReset = document.getElementById("btn-reset");

  if (!ctx || !stageContainer) {
    return;
  }

  // Logical reference frame scaled cleanly inside any viewport size.
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const state = {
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

    // Fit the logical 16:9 playfield inside the container without clipping.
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
      const nm = Math.round(380 + (pos.x / LOGICAL_WIDTH) * 320);
      hudWavelength.textContent = `${nm} nm`;
      overlayHint.textContent = `Logical (${Math.round(pos.x)}, ${Math.round(pos.y)}) · ${nm} nm`;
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

    btnToggleGrid.addEventListener("click", () => {
      state.showGrid = !state.showGrid;
      btnToggleGrid.setAttribute("aria-pressed", String(state.showGrid));
      btnToggleGrid.textContent = `Grid: ${state.showGrid ? "On" : "Off"}`;
    });

    btnReset.addEventListener("click", () => {
      state.pointer.x = LOGICAL_WIDTH / 2;
      state.pointer.y = LOGICAL_HEIGHT / 2;
      state.pointer.active = false;
      hudWavelength.textContent = "486 nm";
      overlayHint.textContent = "Canvas ready — move pointer or tap to test coordinates";
      resizeCanvas();
    });
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, state.height);
    grad.addColorStop(0, "#082032");
    grad.addColorStop(0.55, "#051421");
    grad.addColorStop(1, "#030b14");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function drawPlayfieldFrame() {
    ctx.save();
    ctx.translate(state.offsetX, state.offsetY);
    ctx.scale(state.scale, state.scale);

    // Subtle playfield backdrop.
    ctx.fillStyle = "rgba(8, 28, 44, 0.55)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (state.showGrid) {
      ctx.strokeStyle = "rgba(56, 217, 245, 0.1)";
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

    // Animated hydro-spectral reference wave across the canvas.
    const waveGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, 0);
    waveGrad.addColorStop(0, "#6366f1");
    waveGrad.addColorStop(0.3, "#38bdf8");
    waveGrad.addColorStop(0.55, "#2dd4bf");
    waveGrad.addColorStop(0.8, "#facc15");
    waveGrad.addColorStop(1, "#f43f5e");

    ctx.strokeStyle = waveGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const midY = LOGICAL_HEIGHT * 0.5;
    for (let x = 0; x <= LOGICAL_WIDTH; x += 8) {
      const y =
        midY +
        Math.sin(x * 0.012 + state.time * 2.2) * 34 +
        Math.cos(x * 0.005 - state.time * 1.1) * 18;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Pointer reticle for verifying responsive coordinate mapping.
    const { x, y, active } = state.pointer;
    ctx.strokeStyle = active ? "rgba(56, 217, 245, 0.9)" : "rgba(138, 176, 191, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, active ? 18 : 12, 0, Math.PI * 2);
    ctx.stroke();

    // Safe logical boundary outline.
    ctx.strokeStyle = "rgba(56, 217, 245, 0.35)";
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

    drawBackground();
    drawPlayfieldFrame();

    requestAnimationFrame(frame);
  }

  bindEvents();
  resizeCanvas();
  requestAnimationFrame(frame);
})();
