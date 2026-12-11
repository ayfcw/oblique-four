/* HUSH — a mood bloom and a three-minute pause. */

(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ------------------------------------------------------------
     HUSH arrives one letter at a time
     ------------------------------------------------------------ */

  const title = document.querySelector("[data-hush-title]");
  if (title) {
    requestAnimationFrame(() => {
      window.setTimeout(() => title.classList.add("is-in"), 80);
    });
  }

  /* ------------------------------------------------------------
     The mood index
     ------------------------------------------------------------ */

  const MOODS = {
    calm: {
      kicker: "For the quiet hour",
      name: "Moss",
      cn: "苔",
      desc:
        "A bowl of shade and green. Steamed leaves, bamboo and the smell of rain on stone — for when the day needs to become smaller.",
      notes: "Cut grass / steamed rice / wet stone",
      brew: "80°C · 2 MIN",
      floating: "MOSS / 苔 / 01",
      palette: ["#5a6b4d", "#93a177", "#d4bd82", "#e8dfcc", "#3a4731"],
    },
    clear: {
      kicker: "For a clear head",
      name: "Mist",
      cn: "雾",
      desc:
        "White peony, bergamot and a little mint. A cool, lifting cup that opens the window even when the window is already open.",
      notes: "White flower / citrus peel / morning air",
      brew: "85°C · 2.5 MIN",
      floating: "MIST / 雾 / 02",
      palette: ["#809d95", "#a9c3bf", "#e6e4d4", "#c7d4dc", "#607b73"],
    },
    warm: {
      kicker: "For the last light",
      name: "Sun",
      cn: "晒",
      desc:
        "Roasted oolong, cacao shell and toasted rice. Amber, low and warm — a way to stay in the afternoon for one more page.",
      notes: "Roasted barley / amber / soft smoke",
      brew: "95°C · 3 MIN",
      floating: "SUN / 晒 / 03",
      palette: ["#bb7a56", "#d8a46e", "#edcf9c", "#b76142", "#744331"],
    },
  };

  const moodButtons = Array.from(document.querySelectorAll("[data-mood]"));
  const moodReadout = document.querySelector(".mood-readout");
  const moodArt = document.querySelector("[data-mood-art]");
  const moodName = document.querySelector("[data-mood-name]");
  const moodCn = document.querySelector("[data-mood-cn]");
  const moodKicker = document.querySelector("[data-mood-kicker]");
  const moodDesc = document.querySelector("[data-mood-desc]");
  const moodNotes = document.querySelector("[data-mood-notes]");
  const moodBrew = document.querySelector("[data-mood-brew]");
  const moodFloating = document.querySelector("[data-mood-floating]");
  const moodGlyph = document.querySelector("[data-mood-glyph]");
  const canvas = document.querySelector("[data-mood-canvas]");

  const hexToRgb = (hex) => {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbToCss = (rgb) =>
    `rgb(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])})`;
  const rgbaToCss = (rgb, alpha) =>
    `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;

  let bloom = null;

  if (canvas) {
    const context = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let time = 0;
    let last = performance.now();

    const state = {
      palette: MOODS.calm.palette.map(hexToRgb),
      target: MOODS.calm.palette.map(hexToRgb),
    };

    const shapes = [
      { x: 0.38, y: 0.44, r: 0.47, speed: 0.12, phase: 0.2, drift: 0.12, colour: 0 },
      { x: 0.67, y: 0.31, r: 0.35, speed: 0.16, phase: 2.1, drift: 0.1, colour: 1 },
      { x: 0.6, y: 0.68, r: 0.4, speed: 0.1, phase: 4.2, drift: 0.09, colour: 2 },
      { x: 0.28, y: 0.7, r: 0.31, speed: 0.19, phase: 1.2, drift: 0.12, colour: 3 },
      { x: 0.78, y: 0.6, r: 0.28, speed: 0.14, phase: 3.3, drift: 0.08, colour: 4 },
      { x: 0.48, y: 0.26, r: 0.3, speed: 0.09, phase: 5.1, drift: 0.07, colour: 1 },
      { x: 0.55, y: 0.55, r: 0.23, speed: 0.17, phase: 0.8, drift: 0.05, colour: 3 },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now = performance.now()) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce.matches) time += dt;

      // Ease each colour towards the newly chosen mood.
      for (let i = 0; i < state.palette.length; i++) {
        const current = state.palette[i];
        const target = state.target[i];
        for (let c = 0; c < 3; c++) {
          current[c] += (target[c] - current[c]) * (1 - Math.exp(-3.1 * dt));
        }
      }

      context.clearRect(0, 0, width, height);
      const baseColor = state.palette[4].map((v) => v * 0.46);
      context.fillStyle = rgbToCss(baseColor);
      context.fillRect(0, 0, width, height);

      // A tinted wash gives each mood its own temperature before the
      // watercolour shapes are layered on top.
      const wash = context.createLinearGradient(0, 0, width, height);
      wash.addColorStop(0, rgbaToCss(state.palette[0], 0.34));
      wash.addColorStop(0.55, rgbaToCss(state.palette[1], 0.18));
      wash.addColorStop(1, rgbaToCss(state.palette[4], 0.38));
      context.fillStyle = wash;
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = "screen";

      const base = Math.min(width, height);

      shapes.forEach((shape, i) => {
        const t = reduce.matches ? shape.phase : time;
        const x = (shape.x + Math.sin(t * shape.speed + shape.phase) * shape.drift) * width;
        const y = (shape.y + Math.cos(t * shape.speed * 0.83 + shape.phase) * shape.drift) * height;
        const radius = base * shape.r * (0.95 + Math.sin(t * shape.speed + i) * 0.08);
        const colour = rgbToCss(state.palette[shape.colour % state.palette.length]);
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, colour);
        gradient.addColorStop(0.48, colour);
        gradient.addColorStop(1, "rgba(40, 50, 34, 0)");

        // A soft, watercolour-like alpha rather than a crisp disc.
        context.globalAlpha = 0.32 + (i % 3) * 0.065;
        context.fillStyle = gradient;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      });

      // A lighter central wash gives the canvas a place to rest the eye.
      const centre = context.createRadialGradient(
        width * 0.5,
        height * 0.52,
        0,
        width * 0.5,
        height * 0.52,
        base * 0.48
      );
      centre.addColorStop(0, rgbaToCss(state.palette[3], 0.4));
      centre.addColorStop(0.16, rgbaToCss(state.palette[2], 0.2));
      centre.addColorStop(0.4, "rgba(244, 238, 228, 0.08)");
      centre.addColorStop(1, "rgba(244, 238, 228, 0)");
      context.globalAlpha = 1;
      context.fillStyle = centre;
      context.beginPath();
      context.arc(width / 2, height / 2, base * 0.48, 0, Math.PI * 2);
      context.fill();

      context.globalCompositeOperation = "source-over";

      if (!reduce.matches) raf = requestAnimationFrame(draw);
      else raf = 0;
    };

    const start = () => {
      if (raf || reduce.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    };

    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw(performance.now());

    if (!reduce.matches) {
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              visible = entry.isIntersecting;
              if (visible) start();
              else stop();
            });
          },
          { threshold: 0.04 }
        );
        io.observe(canvas);
      } else {
        start();
      }
    }

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => {
        resize();
        if (reduce.matches) {
          stop();
          draw(performance.now());
        }
      });
      ro.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    bloom = {
      setMood(mood) {
        state.target = MOODS[mood].palette.map(hexToRgb);
        if (reduce.matches) draw(performance.now());
      },
    };

    // Let the initial canvas settle into its first draw.
    visible = true;
  }

  const setMood = (moodKey) => {
    const mood = MOODS[moodKey];
    if (!mood) return;

    moodButtons.forEach((button) => {
      const active = button.getAttribute("data-mood") === moodKey;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    if (moodName) moodName.textContent = mood.name;
    if (moodCn) moodCn.textContent = mood.cn;
    if (moodKicker) moodKicker.textContent = mood.kicker;
    if (moodDesc) moodDesc.textContent = mood.desc;
    if (moodNotes) moodNotes.textContent = mood.notes;
    if (moodBrew) moodBrew.textContent = mood.brew;
    if (moodFloating) moodFloating.textContent = mood.floating;
    if (moodGlyph) moodGlyph.textContent = mood.cn;

    if (moodReadout) {
      moodReadout.classList.remove("is-switching");
      void moodReadout.offsetWidth;
      moodReadout.classList.add("is-switching");
    }

    if (moodArt) moodArt.dataset.mood = moodKey;
    bloom?.setMood(moodKey);
  };

  moodButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setMood(button.getAttribute("data-mood"));
    });
  });

  /* ------------------------------------------------------------
     The steep timer
     ------------------------------------------------------------ */

  const timerSection = document.querySelector(".hush-ritual");
  const timerRoot = document.querySelector("[data-brew-timer]");
  const ring = document.querySelector("[data-brew-ring]");
  const timeEl = document.querySelector("[data-brew-time]");
  const statusEl = document.querySelector("[data-brew-status]");
  const toggle = document.querySelector("[data-brew-toggle]");
  const reset = document.querySelector("[data-brew-reset]");

  if (timerRoot && ring && timeEl && statusEl && toggle) {
    const TOTAL = 180;
    let remaining = TOTAL;
    let state = "idle";
    let endAt = 0;
    let raf = 0;
    let lastAnnouncedMinute = 3;

    const format = (seconds) => {
      const safe = Math.max(0, Math.ceil(seconds));
      const m = Math.floor(safe / 60);
      const s = safe % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    const setRing = () => {
      const progress = 1 - remaining / TOTAL;
      ring.style.setProperty("--angle", `${(progress * 360).toFixed(2)}deg`);
    };

    const setButton = (label) => {
      const labelEl = toggle.querySelector(".mag");
      if (labelEl) labelEl.textContent = label;
      else toggle.textContent = label;
    };

    const paint = () => {
      timeEl.textContent = format(remaining);
      setRing();
    };

    const announce = (text) => {
      statusEl.textContent = text;
    };

    const tick = () => {
      const now = performance.now();
      remaining = Math.max(0, (endAt - now) / 1000);
      timeEl.textContent = format(remaining);
      setRing();

      const minute = Math.ceil(remaining / 60);
      if (minute !== lastAnnouncedMinute && minute > 0) {
        lastAnnouncedMinute = minute;
        announce(`${minute} minute${minute === 1 ? "" : "s"} remaining. Breathe.`);
      }

      if (remaining <= 0) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const finish = () => {
      state = "done";
      remaining = 0;
      paint();
      timerRoot.classList.remove("is-brewing", "is-paused");
      timerRoot.classList.add("is-ready");
      timerSection?.classList.remove("is-brewing");
      timerSection?.classList.add("is-ready");
      setButton("Steep another cup");
      announce("Tea is ready. Breathe, then pour slowly.");
      raf = 0;
    };

    const start = (resume = false) => {
      if (state === "running") {
        // Pause.
        state = "paused";
        cancelAnimationFrame(raf);
        raf = 0;
        remaining = Math.max(0, (endAt - performance.now()) / 1000);
        timerSection?.classList.remove("is-brewing");
        timerRoot.classList.remove("is-brewing");
        timerRoot.classList.add("is-paused");
        setButton("Resume the steep");
        announce(`Paused with ${format(remaining)} remaining.`);
        return;
      }

      if (state === "done" || remaining <= 0) {
        remaining = TOTAL;
        lastAnnouncedMinute = 3;
      }

      state = "running";
      endAt = performance.now() + remaining * 1000;
      timerRoot.classList.add("is-brewing");
      timerRoot.classList.remove("is-paused", "is-ready");
      timerSection?.classList.add("is-brewing");
      timerSection?.classList.remove("is-ready");
      lastAnnouncedMinute = Math.ceil(remaining / 60);
      setButton("Pause the steep");
      announce(
        resume
          ? "Steeping resumed. Take one long breath."
          : "Steeping. Three minutes. Put the phone down if you can."
      );
      paint();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };

    const resetTimer = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      remaining = TOTAL;
      state = "idle";
      lastAnnouncedMinute = 3;
      timerRoot.classList.remove("is-brewing", "is-paused", "is-ready");
      timerSection?.classList.remove("is-brewing", "is-ready");
      setButton("Begin the steep");
      paint();
      announce("Timer reset. Ninety degrees, three minutes, one cup.");
      toggle.focus({ preventScroll: true });
    };

    toggle.addEventListener("click", () => {
      start(state === "paused");
    });

    reset?.addEventListener("click", resetTimer);

    paint();
  }
})();
