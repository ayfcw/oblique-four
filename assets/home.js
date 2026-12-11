/* Hub-only motion: the aperture bends towards the pointer. */

(() => {
  "use strict";

  const lens = document.querySelector("[data-lens]");
  if (!lens) return;

  const shift = lens.querySelector(".lens__shift");
  const iris = lens.querySelector(".lens__iris");
  const tagLayer = lens.querySelectorAll(".lens__tag");
  if (!shift) return;

  const fine = window.matchMedia("(pointer: fine)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!fine.matches || reduce.matches) return;

  let targetX = 0;
  let targetY = 0;
  let targetRot = 0;
  let currentX = 0;
  let currentY = 0;
  let currentRot = 0;
  let active = false;
  let raf = 0;
  let last = performance.now();

  const animate = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    currentX += (targetX - currentX) * (1 - Math.exp(-7 * dt));
    currentY += (targetY - currentY) * (1 - Math.exp(-7 * dt));
    currentRot += (targetRot - currentRot) * (1 - Math.exp(-5 * dt));

    shift.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(
      2
    )}px, 0) rotate(${currentRot.toFixed(2)}deg)`;

    tagLayer.forEach((tag, i) => {
      const depth = 2 + i * 0.7;
      tag.style.transform = `translate3d(${(-currentX / depth).toFixed(
        2
      )}px, ${(-currentY / depth).toFixed(2)}px, 0)`;
    });

    if (iris) {
      const distance = Math.min(1, Math.hypot(currentX / 18, currentY / 18));
      iris.style.transform = `translate(-50%, -50%) scale(${(1 - distance * 0.035).toFixed(3)})`;
    }

    if (active || Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
      raf = requestAnimationFrame(animate);
    } else {
      raf = 0;
    }
  };

  const start = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(animate);
    }
  };

  lens.addEventListener(
    "pointerenter",
    () => {
      active = true;
      start();
    },
    { passive: true }
  );

  lens.addEventListener(
    "pointermove",
    (event) => {
      const rect = lens.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetX = nx * 20;
      targetY = ny * 18;
      targetRot = nx * 3.2;
      active = true;
      start();
    },
    { passive: true }
  );

  lens.addEventListener(
    "pointerleave",
    () => {
      active = false;
      targetX = 0;
      targetY = 0;
      targetRot = 0;
      start();
    },
    { passive: true }
  );

  reduce.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    shift.style.transform = "";
    tagLayer.forEach((tag) => {
      tag.style.transform = "";
    });
    if (iris) iris.style.transform = "";
  });
})();
