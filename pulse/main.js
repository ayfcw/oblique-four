/* PULSE 027 — a receiver, three nights, and a little static. */

(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const easeInOutQuart = (t) =>
    t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

  /* ------------------------------------------------------------
     Hero letter transmission
     ------------------------------------------------------------ */

  const title = document.querySelector("[data-pulse-title]");
  if (title) {
    requestAnimationFrame(() => {
      window.setTimeout(() => title.classList.add("is-in"), 80);
    });
  }

  /* ------------------------------------------------------------
     The receiver: a tuner, a scope, a small theatre of noise
     ------------------------------------------------------------ */

  const receiver = document.querySelector("[data-receiver]");
  const input = document.querySelector("[data-receiver-input]");
  const frequencyEl = document.querySelector("[data-frequency]");
  const stationEl = document.querySelector("[data-station]");
  const statusEl = document.querySelector("[data-frequency-status]");
  const waveLabel = document.querySelector("[data-wave-label]");
  const scanButton = document.querySelector("[data-receiver-scan]");
  const canvas = document.querySelector("[data-receiver-canvas]");

  if (receiver && input) {
    const stations = [
      { max: 18, name: "NIGHT SWIM", sub: "ambient / low light" },
      { max: 38, name: "STATIC BLOOM", sub: "live electronics" },
      { max: 58, name: "DEEP LISTENER", sub: "bass / body" },
      { max: 78, name: "PIER FM", sub: "field recordings" },
      { max: 101, name: "NO SIGNAL", sub: "static / the space between" },
    ];

    const stationAt = (value) =>
      stations.find((station) => value < station.max) || stations[stations.length - 1];

    let currentValue = Number(input.value);
    let targetLevel = 0.25 + (currentValue / 100) * 0.75;
    let level = targetLevel;
    let frequency = 87 + (currentValue / 100) * 21;
    let scanning = false;
    let scanFrame = 0;
    let visible = true;
    let drawFrame = 0;
    let lastTime = performance.now();
    let phase = 0;

    const context = canvas?.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resizeCanvas = () => {
      if (!canvas || !context) return;
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now = performance.now()) => {
      if (!context) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!reduce.matches) phase += dt * 0.9;
      level += (targetLevel - level) * (1 - Math.exp(-5 * dt));

      context.clearRect(0, 0, width, height);
      const mid = height * 0.5;
      const baseAmp = height * (0.08 + level * 0.25);
      const frequencyInfluence = 2.2 + (currentValue / 100) * 5.5;

      const lines = [
        { colour: "#d7ff27", alpha: 0.9, phaseOffset: 0, amp: 1, width: 1.1 },
        { colour: "#3f4fff", alpha: 0.72, phaseOffset: 1.8, amp: 0.65, width: 1 },
        { colour: "rgba(242,238,226,0.5)", alpha: 0.45, phaseOffset: 3.9, amp: 0.38, width: 1 },
      ];

      lines.forEach((line, lineIndex) => {
        context.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const nx = x / width;
          const envelope = Math.sin(nx * Math.PI) * (0.7 + level * 0.4);
          const y =
            mid +
            Math.sin(nx * frequencyInfluence * Math.PI * 2 + phase * (1 + lineIndex * 0.12) + line.phaseOffset) *
              baseAmp *
              line.amp *
              envelope +
            Math.sin(nx * 13.5 + phase * 0.5 + lineIndex) * 2.2;
          if (x === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = line.colour;
        context.globalAlpha = line.alpha;
        context.lineWidth = line.width;
        context.stroke();
      });

      context.globalAlpha = 1;
      // A small hot spot travels along the primary wave.
      const dotX = ((phase * 30) % (width + 80)) - 40;
      const dotY = mid + Math.sin(dotX / 34 + phase) * baseAmp;
      context.beginPath();
      context.fillStyle = "#d7ff27";
      context.arc(dotX, dotY, 2.2, 0, Math.PI * 2);
      context.fill();

      drawFrame = requestAnimationFrame(draw);
    };

    const startDraw = () => {
      if (!context || drawFrame) return;
      lastTime = performance.now();
      drawFrame = requestAnimationFrame(draw);
    };

    const stopDraw = () => {
      if (!drawFrame) return;
      cancelAnimationFrame(drawFrame);
      drawFrame = 0;
    };

    const applyValue = (raw, announce = true) => {
      const value = clamp(raw, 0, 100);
      currentValue = value;
      input.value = String(Math.round(value));
      frequency = 87 + (value / 100) * 21;
      targetLevel = 0.25 + (value / 100) * 0.75;
      const station = stationAt(Math.round(value));
      const formatted = frequency.toFixed(1);

      if (frequencyEl) frequencyEl.textContent = formatted;
      if (stationEl) stationEl.textContent = station.name;
      if (waveLabel) waveLabel.textContent = (0.32 + value / 160).toFixed(2);

      input.setAttribute(
        "aria-valuetext",
        `${formatted} MHz. ${station.name}. ${station.sub}.`
      );

      if (announce && statusEl) {
        statusEl.textContent = `Tuned to ${formatted} MHz. Station: ${station.name}.`;
      }

      if (reduce.matches) {
        startDraw();
        stopDraw();
        draw(performance.now());
      }
    };

    input.addEventListener("input", () => applyValue(Number(input.value)));

    if (canvas && context) {
      resizeCanvas();
      startDraw();
      if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(() => {
          resizeCanvas();
          if (reduce.matches) {
            stopDraw();
            draw(performance.now());
            stopDraw();
          }
        });
        ro.observe(canvas);
      } else {
        window.addEventListener("resize", resizeCanvas);
      }

      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              visible = entry.isIntersecting;
              if (visible && !reduce.matches) startDraw();
              else if (!reduce.matches) stopDraw();
            });
          },
          { threshold: 0.05 }
        );
        io.observe(receiver);
      }
    }

    if (scanButton) {
      const scanTo = () => {
        if (scanning) return;
        scanning = true;
        scanButton.classList.add("is-scanning");
        scanButton.disabled = true;
        scanButton.querySelector("span:first-child").textContent = "Scanning…";

        const candidates = [12, 30, 48, 66, 84];
        let target = candidates[Math.floor(Math.random() * candidates.length)];
        if (Math.abs(target - currentValue) < 8) {
          target = candidates[(candidates.indexOf(target) + 2) % candidates.length];
        }

        const from = currentValue;
        const started = performance.now();
        const duration = reduce.matches ? 1 : 2600;

        const tick = (now) => {
          const t = clamp((now - started) / duration, 0, 1);
          const eased = easeInOutQuart(t);
          const wobble = reduce.matches
            ? 0
            : Math.sin(t * Math.PI * 6.5) * (1 - t) * 4.2;
          applyValue(from + (target - from) * eased + wobble, false);
          if (t < 1) {
            scanFrame = requestAnimationFrame(tick);
          } else {
            applyValue(target, false);
            const station = stationAt(target);
            if (statusEl) {
              statusEl.textContent = `Scan complete. ${frequency.toFixed(1)} MHz. Station: ${station.name}.`;
            }
            scanning = false;
            scanButton.classList.remove("is-scanning");
            scanButton.disabled = false;
            scanButton.querySelector("span:first-child").textContent = "Scan frequencies";
            scanFrame = 0;
          }
        };
        scanFrame = requestAnimationFrame(tick);
      };

      scanButton.addEventListener("click", scanTo);
    }

    // Keep a static first frame ready even before the user touches the dial.
    applyValue(Number(input.value), false);
    if (reduce.matches) {
      startDraw();
      stopDraw();
      draw(performance.now());
    }
  }

  /* ------------------------------------------------------------
     Programme tabs
     ------------------------------------------------------------ */

  const tabs = Array.from(document.querySelectorAll("[data-day-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-day-panel]"));

  if (tabs.length) {
    let active = Math.max(
      0,
      tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true")
    );

    const activate = (index, moveFocus = false) => {
      const tab = tabs[index];
      const panel = panels[index];
      if (!tab || !panel) return;
      active = index;

      tabs.forEach((item, i) => {
        const selected = i === index;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-selected", String(selected));
        item.setAttribute("tabindex", selected ? "0" : "-1");
      });

      panels.forEach((item, i) => {
        if (i === index) {
          item.hidden = false;
          item.classList.remove("is-active");
          // Restart the row reveal on each visit.
          void item.offsetWidth;
          item.classList.add("is-active");
        } else {
          item.hidden = true;
          item.classList.remove("is-active");
        }
      });

      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(index));
      tab.addEventListener("keydown", (event) => {
        let next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;

        event.preventDefault();
        activate(next, true);
      });
    });
  }

  /* ------------------------------------------------------------
     Calendar: a real .ics download
     ------------------------------------------------------------ */

  const calendarButton = document.querySelector("[data-calendar]");
  const calendarNote = document.querySelector("[data-calendar-note]");

  if (calendarButton) {
    calendarButton.addEventListener("click", () => {
      const stamp = new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}Z$/, "Z");

      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//PULSE 027//Between Signals//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:pulse-027-between-signals@pulse.example",
        `DTSTAMP:${stamp}`,
        "DTSTART:20270917T100000Z",
        "DTEND:20270919T200000Z",
        "SUMMARY:PULSE 027 — Between Signals",
        "LOCATION:Pier 07\\, West Bund\\, Xuhui District\\, Shanghai",
        "DESCRIPTION:Three nights. Two stages. One frequency. 24 acts on Pier 07.",
        "URL:https://pulse.example/",
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ];

      const blob = new Blob([lines.join("\r\n")], {
        type: "text/calendar;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "pulse-027.ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      if (calendarNote) {
        calendarNote.textContent = "DOWNLOADS / SEE YOU ON THE PIER";
        calendarNote.classList.add("is-saved");
      }
      calendarButton.querySelector("span:first-child").textContent =
        "Added to your calendar";
      calendarButton.querySelector("span[aria-hidden='true']").textContent = "✓";
    });
  }
})();
