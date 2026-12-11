/* AXIS — two live spatial canvases, a little daylight, and a waitlist. */

(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  const MODE_LABELS = {
    mass: "MASS / VOLUME STUDY",
    plan: "PLAN / LEVEL 00",
    light: "LIGHT / 4PM STUDY",
  };

  const hexToRgba = (hex, alpha) => {
    const n = parseInt(hex.replace("#", ""), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  };

  class AxisScene {
    constructor(app) {
      this.app = app;
      this.canvas = app.querySelector("[data-axis-canvas]");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");
      this.theme = app.dataset.axisTheme || "light";
      this.auto = app.dataset.axisAuto === "true";
      this.mode = "mass";
      this.angle = -0.62;
      this.targetAngle = this.angle;
      this.massScale = 1;
      this.targetMass = 1;
      this.atrium = 0;
      this.targetAtrium = 0;
      this.flash = 0;
      this.visible = true;
      this.dragging = false;
      this.dragStartX = 0;
      this.dragStartAngle = 0;
      this.raf = 0;
      this.last = performance.now();
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.buttons = Array.from(app.querySelectorAll("[data-axis-mode]"));
      this.rail = Array.from(app.querySelectorAll(".axis-app__rail span"));

      this.boxes = [
        { x: -3.25, y: -2.15, w: 3.15, d: 2.1, h: 2.65, kind: "main" },
        { x: 0.15, y: -2.15, w: 3.0, d: 2.1, h: 3.75, kind: "main" },
        { x: -3.25, y: 0.45, w: 2.45, d: 2.3, h: 1.55, kind: "main" },
        { x: 0.45, y: 0.45, w: 2.7, d: 2.3, h: 2.55, kind: "main" },
        { x: -0.58, y: -0.02, w: 1.15, d: 1.05, h: 1.8, kind: "atrium" },
      ];

      this.resize = this.resize.bind(this);
      this.draw = this.draw.bind(this);
      this.loop = this.loop.bind(this);

      this.init();
    }

    init() {
      this.resize();

      this.buttons.forEach((button) => {
        button.addEventListener("click", () => this.setMode(button.dataset.axisMode));
      });

      this.canvas.addEventListener("pointerdown", (event) => {
        this.dragging = true;
        this.auto = false;
        this.dragStartX = event.clientX;
        this.dragStartAngle = this.angle;
        this.canvas.setPointerCapture?.(event.pointerId);
        this.start();
      });

      this.canvas.addEventListener("pointermove", (event) => {
        if (!this.dragging) return;
        const delta = (event.clientX - this.dragStartX) / Math.max(180, this.width);
        this.targetAngle = this.dragStartAngle + delta * 2.8;
      });

      const endDrag = (event) => {
        if (!this.dragging) return;
        this.dragging = false;
        if (this.canvas.hasPointerCapture?.(event.pointerId)) {
          this.canvas.releasePointerCapture(event.pointerId);
        }
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);

      this.canvas.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          this.auto = false;
          const direction = event.key === "ArrowRight" ? 1 : -1;
          this.targetAngle += direction * 0.24;
          this.start();
        } else if (event.key === "Home") {
          event.preventDefault();
          this.reset();
        }
      });

      if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(() => this.resize());
        ro.observe(this.canvas);
      } else {
        window.addEventListener("resize", this.resize);
      }

      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              this.visible = entry.isIntersecting;
              if (this.visible) this.start();
              else this.stop();
            });
          },
          { threshold: 0.02 }
        );
        io.observe(this.app);
      }

      this.start();
      document.fonts?.ready.then(() => {
        if (!this.raf) this.draw(performance.now());
      });
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, Math.round(rect.width));
      this.height = Math.max(1, Math.round(rect.height));
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!this.raf) this.draw(performance.now());
    }

    start() {
      if (reduce.matches) {
        this.draw(performance.now());
        return;
      }
      if (this.raf) return;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      if (!this.raf) return;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (this.auto && !this.dragging) this.targetAngle += dt * 0.075;
      this.angle += (this.targetAngle - this.angle) * (1 - Math.exp(-7 * dt));
      this.massScale += (this.targetMass - this.massScale) * (1 - Math.exp(-6 * dt));
      this.atrium += (this.targetAtrium - this.atrium) * (1 - Math.exp(-5 * dt));
      this.flash = Math.max(0, this.flash - dt * 1.8);
      this.draw(now);
      this.raf = requestAnimationFrame(this.loop);
    }

    setMode(mode) {
      if (!["mass", "plan", "light"].includes(mode)) return;
      this.mode = mode;
      this.flash = 1;
      this.buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.axisMode === mode));
      });
      this.rail.forEach((item, index) => {
        if (item.classList.contains("axis-app__rail-plus")) return;
        item.classList.toggle("is-active", index === ["mass", "plan", "light"].indexOf(mode));
      });
      this.onMode?.(mode);
      this.start();
      if (reduce.matches) this.draw(performance.now());
    }

    setAtrium(open) {
      this.targetAtrium = open ? 1 : 0;
      this.start();
      if (reduce.matches) this.draw(performance.now());
    }

    setMass(scale) {
      this.targetMass = scale;
      this.start();
      if (reduce.matches) this.draw(performance.now());
    }

    reset() {
      this.targetMass = 1;
      this.targetAtrium = 0;
      this.angle = -0.62;
      this.targetAngle = -0.62;
      this.mode = "mass";
      this.flash = 1;
      this.buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.axisMode === "mass"));
      });
      this.rail.forEach((item, index) => {
        if (item.classList.contains("axis-app__rail-plus")) return;
        item.classList.toggle("is-active", index === 0);
      });
      this.onMode?.("mass");
      this.start();
      if (reduce.matches) this.draw(performance.now());
    }

    colors() {
      if (this.theme === "dark") {
        return {
          grid: "rgba(240, 242, 235, 0.11)",
          gridStrong: "rgba(240, 242, 235, 0.2)",
          line: "rgba(118, 134, 255, 0.92)",
          fill: "#3a4dff",
          fillAlpha: 0.13,
          topAlpha: 0.22,
          accent: "#ff5c35",
          accentAlpha: 0.24,
          text: "rgba(240, 242, 235, 0.54)",
          textStrong: "rgba(240, 242, 235, 0.9)",
          planFill: "rgba(58, 77, 255, 0.13)",
          shadow: "rgba(0, 0, 0, 0.28)",
          sun: "#ff4a21",
        };
      }
      return {
        grid: "rgba(11, 13, 12, 0.1)",
        gridStrong: "rgba(11, 13, 12, 0.2)",
        line: "rgba(32, 54, 255, 0.9)",
        fill: "#2036ff",
        fillAlpha: 0.07,
        topAlpha: 0.11,
        accent: "#ff4a21",
        accentAlpha: 0.16,
        text: "rgba(11, 13, 12, 0.5)",
        textStrong: "rgba(11, 13, 12, 0.88)",
        planFill: "rgba(32, 54, 255, 0.08)",
        shadow: "rgba(11, 13, 12, 0.09)",
        sun: "#ff4a21",
      };
    }

    project(x, y, z) {
      const c = Math.cos(this.angle);
      const s = Math.sin(this.angle);
      const rx = x * c - y * s;
      const ry = x * s + y * c;
      return [
        this.cx + (rx - ry) * 0.866 * this.scale,
        this.cy + (rx + ry) * 0.5 * this.scale - z * this.scale,
        rx + ry,
      ];
    }

    drawBoxes(ctx, colors, options = {}) {
      const faces = [];
      const edgeGroups = [];

      this.boxes.forEach((box, index) => {
        const isAtrium = box.kind === "atrium";
        const height =
          box.h *
          this.massScale *
          (isAtrium ? 1 - this.atrium * 0.82 : 1);
        const x0 = box.x;
        const y0 = box.y;
        const x1 = box.x + box.w;
        const y1 = box.y + box.d;
        const base = [
          this.project(x0, y0, 0),
          this.project(x1, y0, 0),
          this.project(x1, y1, 0),
          this.project(x0, y1, 0),
        ];
        const top = [
          this.project(x0, y0, height),
          this.project(x1, y0, height),
          this.project(x1, y1, height),
          this.project(x0, y1, height),
        ];
        const colour = isAtrium ? colors.accent : colors.line;
        const fill = isAtrium ? colors.accent : colors.fill;

        const addFace = (pts, alpha, type) => {
          const depth = pts.reduce((sum, point) => sum + point[2], 0) / pts.length;
          faces.push({ pts, alpha, colour: fill, depth, type, index, isAtrium });
        };

        addFace(top, isAtrium ? colors.accentAlpha : colors.topAlpha, "top");
        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          addFace([base[i], base[next], top[next], top[i]], isAtrium ? colors.accentAlpha * 0.7 : colors.fillAlpha, "side");
        }

        edgeGroups.push({ base, top, colour, index, isAtrium });
      });

      faces
        .sort((a, b) => a.depth - b.depth)
        .forEach((face) => {
          ctx.beginPath();
          face.pts.forEach((point, i) => {
            if (i === 0) ctx.moveTo(point[0], point[1]);
            else ctx.lineTo(point[0], point[1]);
          });
          ctx.closePath();
          ctx.fillStyle = face.colour;
          ctx.globalAlpha = face.alpha;
          ctx.fill();
        });

      ctx.globalAlpha = 1;
      edgeGroups.forEach(({ base, top, colour, isAtrium }) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = isAtrium ? 1.5 : 1;
        ctx.globalAlpha = isAtrium ? 1 : 0.88;
        ctx.beginPath();
        [0, 1, 2, 3].forEach((i) => {
          ctx.moveTo(top[i][0], top[i][1]);
          ctx.lineTo(top[(i + 1) % 4][0], top[(i + 1) % 4][1]);
          ctx.moveTo(base[i][0], base[i][1]);
          ctx.lineTo(base[(i + 1) % 4][0], base[(i + 1) % 4][1]);
          ctx.moveTo(base[i][0], base[i][1]);
          ctx.lineTo(top[i][0], top[i][1]);
        });
        ctx.stroke();
      });

      // A vertical dimension on the tallest volume.
      const tallest = this.boxes.reduce((a, b) => (a.h > b.h ? a : b));
      const topPoint = this.project(tallest.x + tallest.w + 0.3, tallest.y + tallest.d + 0.3, tallest.h * this.massScale);
      const basePoint = this.project(tallest.x + tallest.w + 0.3, tallest.y + tallest.d + 0.3, 0);
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 0.7;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(topPoint[0], topPoint[1]);
      ctx.lineTo(basePoint[0], basePoint[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colors.text;
      ctx.font = '7px "Azeret Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("+6.2", topPoint[0] + 5, topPoint[1] + 3);

      // Centre marker.
      const centre = this.project(0.2, -0.1, 0);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(centre[0], centre[1], 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.gridStrong;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(centre[0], centre[1], 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = colors.text;
      ctx.font = '7px "Azeret Mono", monospace';
      ctx.fillText("COURTYARD", centre[0] + 18, centre[1] + 3);
    }

    drawScene() {
      const ctx = this.ctx;
      const colors = this.colors();
      ctx.clearRect(0, 0, this.width, this.height);

      this.scale = Math.min(this.width / 13.2, this.height / 10.1);
      this.cx = this.width * 0.5;
      this.cy = this.height * 0.52;

      if (this.mode === "plan") {
        this.drawPlan(ctx, colors);
        return;
      }

      // Shadow / sun field.
      if (this.mode === "light") {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = colors.shadow;
        this.boxes.forEach((box) => {
          const h = box.h * this.massScale;
          const offsetX = 1.35 - h * 0.08;
          const offsetY = 1.1 - h * 0.05;
          const points = [
            this.project(box.x + offsetX, box.y + offsetY, 0),
            this.project(box.x + box.w + offsetX, box.y + offsetY, 0),
            this.project(box.x + box.w + offsetX, box.y + box.d + offsetY, 0),
            this.project(box.x + offsetX, box.y + box.d + offsetY, 0),
          ];
          ctx.beginPath();
          points.forEach((point, i) => {
            if (i === 0) ctx.moveTo(point[0], point[1]);
            else ctx.lineTo(point[0], point[1]);
          });
          ctx.closePath();
          ctx.fill();
        });
        ctx.restore();
      }

      // Ground grid.
      ctx.save();
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 0.7;
      for (let i = -4; i <= 4; i++) {
        const a = this.project(i, -4, 0);
        const b = this.project(i, 4, 0);
        const c = this.project(-4, i, 0);
        const d = this.project(4, i, 0);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.moveTo(c[0], c[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.stroke();
      }
      // Ground boundary.
      const ground = [
        this.project(-4.2, -4.2, 0),
        this.project(4.2, -4.2, 0),
        this.project(4.2, 4.2, 0),
        this.project(-4.2, 4.2, 0),
      ];
      ctx.strokeStyle = colors.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ground.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      this.drawBoxes(ctx, colors);

      if (this.mode === "light") {
        this.drawSun(ctx, colors);
      } else {
        // Massing axes.
        const origin = this.project(-4.6, 4.6, 0);
        const xEnd = this.project(-2.4, 4.6, 0);
        const yEnd = this.project(-4.6, 2.4, 0);
        const zEnd = this.project(-4.6, 4.6, 2.2);
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = colors.line;
        ctx.globalAlpha = 0.55;
        [
          [origin, xEnd],
          [origin, yEnd],
          [origin, zEnd],
        ].forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        });
        ctx.fillStyle = colors.text;
        ctx.font = '7px "Azeret Mono", monospace';
        ctx.fillText("X", xEnd[0] + 4, xEnd[1] + 3);
        ctx.fillText("Y", yEnd[0] + 4, yEnd[1] + 3);
        ctx.fillText("Z", zEnd[0] + 3, zEnd[1] - 4);
        ctx.restore();
      }

      if (this.mode === "light" && this.atrium > 0.5) {
        // A small open-sky marker over the sunken atrium.
        const open = this.project(-0.02, 0.5, 0);
        ctx.save();
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = 0.78;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.arc(open[0], open[1], 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = colors.accent;
        ctx.font = '6px "Azeret Mono", monospace';
        ctx.fillText("OPEN SKY", open[0] + 23, open[1] + 2);
        ctx.restore();
      }

      if (this.flash > 0.01) {
        const sweep = this.width * (1 - this.flash) * 0.8;
        ctx.save();
        ctx.globalAlpha = this.flash * 0.4;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sweep, 0);
        ctx.lineTo(sweep, this.height);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPlan(ctx, colors) {
      this.scale = Math.min(this.width / 8.2, this.height / 6.6);
      this.cx = this.width * 0.5;
      this.cy = this.height * 0.5;

      const planPoint = (x, y) => [
        this.cx + x * this.scale,
        this.cy + y * this.scale,
      ];

      const ground = [
        planPoint(-4.2, -3.7),
        planPoint(4.2, -3.7),
        planPoint(4.2, 3.8),
        planPoint(-4.2, 3.8),
      ];
      ctx.save();
      ctx.strokeStyle = colors.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ground.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 0.7;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(planPoint(i, -3.7)[0], planPoint(i, -3.7)[1]);
        ctx.lineTo(planPoint(i, 3.8)[0], planPoint(i, 3.8)[1]);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(planPoint(-4.2, i)[0], planPoint(-4.2, i)[1]);
        ctx.lineTo(planPoint(4.2, i)[0], planPoint(4.2, i)[1]);
        ctx.stroke();
      }

      this.boxes.forEach((box, index) => {
        const isAtrium = box.kind === "atrium";
        const p0 = planPoint(box.x, box.y);
        const w = box.w * this.scale;
        const d = box.d * this.scale;
        ctx.fillStyle = isAtrium ? hexToRgba(colors.accent, colors.accentAlpha) : colors.planFill;
        ctx.fillRect(p0[0], p0[1], w, d);
        ctx.strokeStyle = isAtrium ? colors.accent : colors.line;
        ctx.lineWidth = isAtrium ? 1.4 : 1.1;
        ctx.strokeRect(p0[0], p0[1], w, d);
        // inner offset line suggests a wall thickness
        if (!isAtrium) {
          ctx.globalAlpha = 0.35;
          ctx.strokeRect(p0[0] + 3, p0[1] + 3, w - 6, d - 6);
          ctx.globalAlpha = 1;
        }
      });

      // doors and a section cut
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      const door = planPoint(0.1, -2.15);
      ctx.arc(door[0], door[1], 12, Math.PI, Math.PI * 1.5);
      ctx.stroke();

      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = 0.65;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(planPoint(-4.4, -0.1)[0], planPoint(-4.4, -0.1)[1]);
      ctx.lineTo(planPoint(4.4, -0.1)[0], planPoint(4.4, -0.1)[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      ctx.fillStyle = colors.textStrong;
      ctx.font = '8px "Azeret Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("LIVING", planPoint(-2.9, -1.2)[0], planPoint(-2.9, -1.2)[1]);
      ctx.fillText("STUDIO", planPoint(0.8, -1.2)[0], planPoint(0.8, -1.2)[1]);
      ctx.fillText("SLEEP", planPoint(-2.8, 1.2)[0], planPoint(-2.8, 1.2)[1]);
      ctx.fillText("COURTYARD", planPoint(0.8, 1.2)[0], planPoint(0.8, 1.2)[1]);
      ctx.fillText("ENTRY", planPoint(0.1, 3.25)[0], planPoint(0.1, 3.25)[1]);

      // North arrow and scale.
      ctx.strokeStyle = colors.text;
      ctx.beginPath();
      ctx.moveTo(this.width - 34, 30);
      ctx.lineTo(this.width - 34, 54);
      ctx.moveTo(this.width - 34, 30);
      ctx.lineTo(this.width - 39, 40);
      ctx.moveTo(this.width - 34, 30);
      ctx.lineTo(this.width - 29, 40);
      ctx.stroke();
      ctx.fillText("N", this.width - 39, 70);

      ctx.strokeStyle = colors.gridStrong;
      ctx.beginPath();
      ctx.moveTo(16, this.height - 28);
      ctx.lineTo(78, this.height - 28);
      ctx.moveTo(16, this.height - 32);
      ctx.lineTo(16, this.height - 24);
      ctx.moveTo(78, this.height - 32);
      ctx.lineTo(78, this.height - 24);
      ctx.stroke();
      ctx.fillText("0          5m", 16, this.height - 14);
      ctx.textAlign = "left";
      ctx.restore();

      if (this.flash > 0.01) {
        const sweep = this.width * (1 - this.flash) * 0.8;
        ctx.save();
        ctx.globalAlpha = this.flash * 0.4;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sweep, 0);
        ctx.lineTo(sweep, this.height);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawSun(ctx, colors) {
      const x = this.width * 0.78;
      const y = this.height * 0.19;
      ctx.save();
      ctx.strokeStyle = colors.sun;
      ctx.fillStyle = colors.sun;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * 14, y + Math.sin(angle) * 14);
        ctx.lineTo(x + Math.cos(angle) * 21, y + Math.sin(angle) * 21);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 28);
      ctx.quadraticCurveTo(this.width * 0.48, this.height * 0.06, this.width * 0.28, this.height * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = colors.text;
      ctx.font = '7px "Azeret Mono", monospace';
      ctx.fillText("SEPT / 16:00", x - 42, y + 42);
      ctx.restore();
    }

    draw(now = performance.now()) {
      if (!this.width || !this.height) return;
      this.drawScene();
    }
  }

  const apps = Array.from(document.querySelectorAll("[data-axis-app]"));
  const scenes = [];

  apps.forEach((app) => {
    const scene = new AxisScene(app);
    if (scene.canvas) {
      app._axisScene = scene;
      scenes.push(scene);
    }
  });

  // The demo's prompt bar speaks to the demo scene; the smaller hero
  // scene can still change modes independently.
  const demoApp = document.querySelector(".axis-demo [data-axis-app]");
  const demoScene = demoApp?._axisScene;
  const statusEl = document.querySelector("[data-axis-status]");
  const modeLabel = document.querySelector("[data-axis-mode-label]");
  let statusTimer = 0;

  const setStatus = (text, hold = 0) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    window.clearTimeout(statusTimer);
    if (hold) {
      statusTimer = window.setTimeout(() => {
        statusEl.textContent = "MODEL READY / AWAITING INPUT";
      }, hold);
    }
  };

  if (demoScene) {
    demoScene.onMode = (mode) => {
      if (modeLabel) modeLabel.textContent = MODE_LABELS[mode];
      setStatus(`MODE / ${MODE_LABELS[mode]}`);
    };
  }

  const prompts = Array.from(document.querySelectorAll("[data-axis-prompt]"));
  prompts.forEach((button) => {
    button.addEventListener("click", () => {
      const prompt = button.dataset.axisPrompt;
      if (!demoScene) return;

      if (prompt === "atrium") {
        demoScene.setMode("mass");
        demoScene.setAtrium(true);
        setStatus("ATRIUM OPEN / +24 M² OF SHARED AIR", 5200);
      } else if (prompt === "sun") {
        demoScene.setMode("light");
        demoScene.setAtrium(false);
        setStatus("4PM SUN / WEST GLAZING IN SHADE", 5200);
      } else if (prompt === "mass") {
        demoScene.setMode("mass");
        demoScene.setAtrium(false);
        demoScene.setMass(0.82);
        setStatus("MASS CUT / 18% LESS VOLUME / COURTYARD HOLDS", 5200);
      } else if (prompt === "reset") {
        demoScene.reset();
        setStatus("MODEL RESET / COURTYARD HOUSE / 04", 4200);
      }
    });
  });

  /* ------------------------------------------------------------
     Early-access form — a local demonstration only
     ------------------------------------------------------------ */

  const form = document.querySelector("[data-waitlist]");
  const input = form?.querySelector("input[type='email']");
  const errorEl = form?.querySelector("[data-form-error]");
  const success = document.querySelector("[data-form-success]");
  const resetForm = document.querySelector("[data-form-reset]");

  const showError = (message) => {
    if (!input || !errorEl) return;
    errorEl.textContent = message;
    errorEl.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  };

  const clearError = () => {
    if (!input || !errorEl) return;
    errorEl.hidden = true;
    errorEl.textContent = "";
    input.removeAttribute("aria-invalid");
  };

  if (form && input) {
    input.addEventListener("input", clearError);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) {
        showError("Enter a work email so we can find you.");
        return;
      }
      if (!input.validity.valid) {
        showError("That email doesn't look quite right. Try studio@name.com.");
        return;
      }

      clearError();
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.setAttribute("tabindex", "-1");
        success.focus({ preventScroll: false });
      }
    });
  }

  if (resetForm && form && input && success) {
    resetForm.addEventListener("click", () => {
      success.hidden = true;
      form.hidden = false;
      input.value = "";
      clearError();
      input.focus();
    });
  }
})();
