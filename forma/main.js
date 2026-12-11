/* FORMA — horizontal work index + a plan that reads with you. */

(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  /* ------------------------------------------------------------
     Selected works, dragged or stepped
     ------------------------------------------------------------ */

  const scroller = document.querySelector("[data-works-scroller]");
  if (scroller) {
    const cards = Array.from(scroller.querySelectorAll(".work-card"));
    const progress = document.querySelector("[data-works-progress]");
    const count = document.querySelector("[data-works-count]");
    const prev = document.querySelector("[data-works-prev]");
    const next = document.querySelector("[data-works-next]");
    let raf = 0;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;

    const maxScroll = () => Math.max(0, scroller.scrollWidth - scroller.clientWidth);

    const stepSize = () => {
      if (!cards.length) return scroller.clientWidth * 0.8;
      const gap = parseFloat(getComputedStyle(scroller).columnGap || "0") || 0;
      return cards[0].getBoundingClientRect().width + gap;
    };

    const currentIndex = () => {
      if (!cards.length) return 0;
      let best = 0;
      let bestDistance = Infinity;
      const start = scroller.scrollLeft;
      cards.forEach((card, i) => {
        const distance = Math.abs(card.offsetLeft - scroller.offsetLeft - start);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      return best;
    };

    const update = () => {
      const max = maxScroll();
      const ratio = max > 0 ? clamp(scroller.scrollLeft / max, 0, 1) : 0;
      if (progress) progress.style.transform = `scaleX(${Math.max(0.035, ratio)})`;
      if (count) count.textContent = String(currentIndex() + 1).padStart(2, "0");
    };

    const scrollToX = (target, duration = 720) => {
      if (raf) cancelAnimationFrame(raf);
      const from = scroller.scrollLeft;
      const to = clamp(target, 0, maxScroll());
      const diff = to - from;
      if (Math.abs(diff) < 1) return;

      if (reduce.matches) {
        scroller.scrollLeft = to;
        update();
        return;
      }

      const started = performance.now();
      const tick = (now) => {
        const t = clamp((now - started) / duration, 0, 1);
        scroller.scrollLeft = from + diff * easeOutQuart(t);
        update();
        if (t < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          raf = 0;
          update();
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const move = (direction) => {
      scrollToX(scroller.scrollLeft + direction * stepSize());
    };

    prev?.addEventListener("click", () => move(-1));
    next?.addEventListener("click", () => move(1));

    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    scroller.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        scrollToX(0);
      } else if (event.key === "End") {
        event.preventDefault();
        scrollToX(maxScroll());
      }
    });

    scroller.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startLeft = scroller.scrollLeft;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      scroller.classList.add("is-dragging");
      scroller.setPointerCapture?.(event.pointerId);
    });

    scroller.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const delta = event.clientX - startX;
      if (Math.abs(delta) > 4) moved = true;
      scroller.scrollLeft = startLeft - delta;
    });

    const endDrag = (event) => {
      if (!dragging) return;
      dragging = false;
      scroller.classList.remove("is-dragging");
      if (scroller.hasPointerCapture?.(event.pointerId)) {
        scroller.releasePointerCapture(event.pointerId);
      }

      if (moved) {
        const gap = parseFloat(getComputedStyle(scroller).columnGap || "0") || 0;
        const width = cards[0]?.getBoundingClientRect().width || stepSize();
        const index = Math.round(scroller.scrollLeft / (width + gap));
        scrollToX(index * (width + gap), 560);
      }
    };

    scroller.addEventListener("pointerup", endDrag);
    scroller.addEventListener("pointercancel", endDrag);
    scroller.addEventListener("pointerleave", (event) => {
      if (dragging && event.buttons === 0) endDrag(event);
    });

    // Avoid an accidental click after a drag. The works are not links today,
    // but this keeps the behaviour honest if they become links.
    scroller.addEventListener(
      "click",
      (event) => {
        if (!moved) return;
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      },
      true
    );

    update();
  }

  /* ------------------------------------------------------------
     Method: crossing the drawing
     ------------------------------------------------------------ */

  const steps = Array.from(document.querySelectorAll(".method-step"));
  const visual = document.querySelector("[data-method-visual]");
  const stepNumber = document.querySelector("[data-method-step]");
  const stepLabel = document.querySelector("[data-method-label]");
  const labels = ["READ", "STRIP", "REBUILD", "INHABIT"];

  if (steps.length && visual) {
    let active = 0;

    const activate = (index) => {
      if (index === active) return;
      active = index;
      visual.dataset.active = String(index + 1);
      steps.forEach((step, i) => step.classList.toggle("is-active", i === index));
      if (stepNumber) stepNumber.textContent = String(index + 1).padStart(2, "0");
      if (stepLabel) stepLabel.textContent = labels[index] || labels[0];
    };

    if (reduce.matches) {
      steps.forEach((step, i) => {
        step.classList.toggle("is-active", i === 0);
        step.style.opacity = "1";
      });
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const index = Number(entry.target.getAttribute("data-method-step-index")) - 1;
            if (index >= 0) activate(index);
          });
        },
        { rootMargin: "-42% 0px -46% 0px", threshold: 0 }
      );

      steps.forEach((step) => observer.observe(step));
    }
  }
})();
