/* ============================================================
   OBLIQUE — shared motion & chrome
   Vanilla JS. No libraries. Motion follows a few fixed rules:
   staggered entrances, damped pointer response, eased reveals.
   ============================================================ */

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  const reduced = () => reducedQuery.matches;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

  const CHAPTERS = [
    {
      no: "01",
      name: "FORMA",
      desc: "Architecture & adaptive reuse / 建筑与旧物新生",
      href: "forma/index.html",
      color: "#b94a2e",
      ink: "#f6eee5",
    },
    {
      no: "02",
      name: "PULSE",
      desc: "Sound, festival & night culture / 声音与夜晚文化",
      href: "pulse/index.html",
      color: "#d7ff27",
      ink: "#0c0c0b",
    },
    {
      no: "03",
      name: "HUSH",
      desc: "Tea, botany & slow living / 茶、植物与慢生活",
      href: "hush/index.html",
      color: "#cb8c64",
      ink: "#1e241d",
    },
    {
      no: "04",
      name: "AXIS",
      desc: "Spatial intelligence & tools / 空间智能与工具",
      href: "axis/index.html",
      color: "#2438ff",
      ink: "#f2efe8",
    },
  ];

  const BASE = document.body?.dataset.base || "";
  const CURRENT = document.body?.dataset.chapter || "00";
  const isHome = CURRENT === "00";

  /* ------------------------------------------------------------
     Full-screen index
     ------------------------------------------------------------ */

  let menu;
  let menuReturnFocus = null;
  let menuOpen = false;
  let backgroundEls = [];

  function buildMenu() {
    if (menu) return;
    menu = document.createElement("div");
    menu.className = "o-menu";
    menu.id = "o-menu";
    menu.setAttribute("aria-hidden", "true");
    menu.setAttribute("role", "dialog");
    menu.setAttribute("aria-modal", "true");
    menu.setAttribute("aria-label", "Oblique — index of four studies");
    menu.inert = true;

    const rows = CHAPTERS.map((c, i) => {
      const active = c.no === CURRENT;
      return `
        <a class="o-menu__item${active ? " is-current" : ""}"
           href="${BASE}${c.href}"
           style="--item:${c.color};--item-ink:${c.ink};--i:${i}"
           ${active ? 'aria-current="page"' : ""}>
          <span class="o-menu__no">${c.no}<span class="o-menu__no-total"> / 04</span></span>
          <span class="o-menu__name">${c.name}</span>
          <span class="o-menu__desc">${c.desc}</span>
          <span class="o-menu__go">${active ? "You are here" : "Enter study ↗"}</span>
        </a>`;
    }).join("");

    menu.innerHTML = `
      <div class="o-menu__top">
        <span>OBLIQUE — INDEX / 2026</span>
        <button class="o-menu__close" type="button" data-menu-close>
          Close <span class="o-menu__close-x" aria-hidden="true">×</span>
        </button>
      </div>
      <div class="o-menu__body">
        <p class="o-menu__eyebrow">
          <span>A study in four temperaments</span>
          <span>Shanghai · 31.23°N / 121.47°E</span>
        </p>
        <nav aria-label="The four studies">${rows}</nav>
      </div>
      <div class="o-menu__foot">
        <span>Four worlds. One eye.</span>
        <span>Independent design studies · 2026</span>
        <span>Press Esc to close</span>
      </div>`;

    document.body.appendChild(menu);

    $("[data-menu-close]", menu)?.addEventListener("click", closeMenu);

    menu.addEventListener("click", (event) => {
      const link = event.target.closest("a[aria-current='page']");
      if (link) {
        event.preventDefault();
        closeMenu();
      }
    });
  }

  function setExpanded(value) {
    $$("[data-menu-open]").forEach((btn) => {
      btn.setAttribute("aria-expanded", String(value));
    });
  }

  function openMenu(trigger) {
    if (!menu || menuOpen) return;
    menuOpen = true;
    menuReturnFocus = trigger || document.activeElement;
    menu.inert = false;
    menu.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("menu-open");
    setExpanded(true);

    backgroundEls = $$(".o-header, main, .o-footer, .o-quick");
    backgroundEls.forEach((el) => {
      el.inert = true;
    });

    quickSync?.();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        menu.classList.add("is-open");
        window.setTimeout(() => $("[data-menu-close]", menu)?.focus(), 120);
      });
    });
  }

  function closeMenu() {
    if (!menu || !menuOpen) return;
    menuOpen = false;
    menu.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    setExpanded(false);
    menu.setAttribute("aria-hidden", "true");
    menu.inert = true;
    backgroundEls.forEach((el) => {
      el.inert = false;
    });
    backgroundEls = [];

    quickSync?.();

    const target = menuReturnFocus;
    menuReturnFocus = null;
    window.setTimeout(() => {
      if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
    }, 40);
  }

  function initMenu() {
    buildMenu();

    $$("[data-menu-open]").forEach((btn) => {
      btn.setAttribute("aria-controls", "o-menu");
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", () => openMenu(btn));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key === "Tab" && menuOpen) {
        const focusable = $$(
          "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
          menu
        ).filter((el) => el.getClientRects().length > 0);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }

      const tag = document.activeElement?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable;
      if (!menuOpen && !typing && event.key.toLowerCase() === "i" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        openMenu($("[data-menu-open]"));
      }
    });
  }

  /* ------------------------------------------------------------
     Page curtain between studies
     ------------------------------------------------------------ */

  function initTransitions() {
    const curtain = document.createElement("div");
    curtain.className = "o-transition";
    curtain.setAttribute("aria-hidden", "true");
    curtain.innerHTML = `
      <div class="o-transition__panel"></div>
      <div class="o-transition__panel"></div>
      <div class="o-transition__panel"></div>
      <div class="o-transition__panel"></div>`;
    document.body.appendChild(curtain);

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("a[href]");
      if (!link) return;
      if (link.target === "_blank" || link.hasAttribute("download")) return;

      const raw = link.getAttribute("href");
      if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return;

      let url;
      try {
        url = new URL(raw, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.protocol === "file:" && window.location.protocol !== "file:") return;
      if (url.pathname === window.location.pathname && !url.search && !url.hash) return;
      if (url.pathname === window.location.pathname && url.hash) return;
      if (reduced()) return;

      event.preventDefault();
      curtain.classList.add("is-active");
      document.documentElement.classList.add("is-leaving");
      // Let all four panels finish their staggered fall before handing off.
      window.setTimeout(() => {
        window.location.href = url.href;
      }, 900);
    });
  }

  /* ------------------------------------------------------------
     Quick index — persistent after the first screen
     ------------------------------------------------------------ */

  let quickEl;
  let quickSync = null;

  function initQuickIndex() {
    quickEl = document.createElement("button");
    quickEl.type = "button";
    quickEl.className = "o-quick";
    quickEl.setAttribute("data-menu-open", "");
    quickEl.setAttribute("aria-controls", "o-menu");
    quickEl.setAttribute("aria-expanded", "false");
    quickEl.setAttribute("aria-label", "Open the Oblique index");
    quickEl.innerHTML = `
      <span class="o-quick__dots" aria-hidden="true">
        <i style="--dot:var(--c-forma)"></i>
        <i style="--dot:var(--c-pulse)"></i>
        <i style="--dot:var(--c-hush)"></i>
        <i style="--dot:var(--c-axis)"></i>
      </span>
      <span>Index</span>`;
    document.body.appendChild(quickEl);

    quickEl.addEventListener("click", () => openMenu(quickEl));

    let ticking = false;
    const blockers = $$("[data-quick-hide]");
    const blocked = new Set();
    let sectionBlocking = false;

    const update = () => {
      const on = window.scrollY > window.innerHeight * 0.55;
      const nearBottom =
        window.scrollY + window.innerHeight >
        document.documentElement.scrollHeight - Math.max(120, window.innerHeight * 0.16);
      quickEl.classList.toggle(
        "is-on",
        on && !nearBottom && !menuOpen && !sectionBlocking
      );
      ticking = false;
    };
    quickSync = update;

    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );

    if (blockers.length && "IntersectionObserver" in window) {
      const blockerObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) blocked.add(entry.target);
            else blocked.delete(entry.target);
          });
          sectionBlocking = blocked.size > 0;
          update();
        },
        { threshold: 0.01, rootMargin: "0px 0px -8% 0px" }
      );
      blockers.forEach((section) => blockerObserver.observe(section));
    }

    update();
  }

  /* ------------------------------------------------------------
     Pointer: a neutral dot with a damped ring
     ------------------------------------------------------------ */

  function initCursor() {
    if (!finePointer.matches || reduced()) {
      document.documentElement.classList.remove("has-cursor");
      return;
    }

    const cursor = document.createElement("div");
    cursor.className = "o-cursor";
    cursor.setAttribute("aria-hidden", "true");
    const ring = document.createElement("div");
    ring.className = "o-cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "o-cursor-label";
    label.setAttribute("aria-hidden", "true");

    document.body.append(cursor, ring, label);
    document.documentElement.classList.add("has-cursor");

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let labelX = mouseX;
    let labelY = mouseY;
    let last = performance.now();
    let visible = false;
    let rafId = 0;

    const setLabel = (el) => {
      const text = el?.getAttribute("data-cursor")?.trim();
      label.textContent = text || "";
      label.classList.toggle("is-on", Boolean(text));
      cursor.classList.toggle("is-hover", Boolean(el));
      ring.classList.toggle("is-hover", Boolean(el));
    };

    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        mouseX = event.clientX;
        mouseY = event.clientY;
        labelX = event.clientX + 20;
        labelY = event.clientY + 18;
        if (!visible) {
          visible = true;
          cursor.style.opacity = "";
          ring.style.opacity = "";
        }
        const target = event.target.closest?.("a, button, [data-cursor]") || null;
        setLabel(target);
      },
      { passive: true }
    );

    document.addEventListener("pointerdown", () => ring.classList.add("is-down"));
    document.addEventListener("pointerup", () => ring.classList.remove("is-down"));

    document.addEventListener("pointerleave", () => {
      cursor.style.opacity = "0";
      ring.style.opacity = "0";
      label.style.opacity = "0";
    });
    document.addEventListener("pointerenter", () => {
      cursor.style.opacity = "";
      ring.style.opacity = "";
      label.style.opacity = "";
    });

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ringX = damp(ringX, mouseX, 12, dt);
      ringY = damp(ringY, mouseY, 12, dt);
      cursor.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      label.style.transform = `translate3d(${labelX}px, ${labelY}px, 0)`;
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    reducedQuery.addEventListener?.("change", (event) => {
      if (event.matches) {
        cancelAnimationFrame(rafId);
        document.documentElement.classList.remove("has-cursor");
        cursor.remove();
        ring.remove();
        label.remove();
      }
    });
  }

  /* ------------------------------------------------------------
     Scroll reveals that don't fade every section
     ------------------------------------------------------------ */

  function initReveals() {
    const items = $$("[data-reveal], .rise, [data-rise-group]");
    if (!items.length) return;

    if (reduced()) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }

    const reveal = (el) => {
      if (el.classList.contains("is-in")) return;
      el.classList.add("is-in");
      if (el.hasAttribute("data-rise-group")) {
        $$(".rise", el).forEach((child, i) => {
          child.style.setProperty("--delay", `${i * 0.075}s`);
          child.classList.add("is-in");
        });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          reveal(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach((el) => observer.observe(el));

    // Elements already on the opening screen should not wait for a scroll
    // event to become visible. This also safely catches large media whose
    // clipped children can confuse an intersection ratio.
    requestAnimationFrame(() => {
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const inOpeningScreen =
          rect.top < window.innerHeight &&
          rect.bottom > 0 &&
          rect.left < window.innerWidth &&
          rect.right > 0;
        if (!inOpeningScreen) return;
        reveal(el);
        observer.unobserve(el);
      });
    });
  }

  /* ------------------------------------------------------------
     Small magnetic response on primary controls
     ------------------------------------------------------------ */

  function initMagnetic() {
    if (!finePointer.matches || reduced()) return;

    $$("[data-magnetic]").forEach((el) => {
      const target = $(".mag", el) || el;
      const strength = Number(el.dataset.magnetic) || 12;
      target.style.transition = "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)";

      el.addEventListener(
        "pointermove",
        (event) => {
          const rect = el.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width - 0.5) * strength * 2;
          const y = ((event.clientY - rect.top) / rect.height - 0.5) * strength;
          target.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        },
        { passive: true }
      );

      el.addEventListener("pointerleave", () => {
        target.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  /* ------------------------------------------------------------
     Scroll progress + UI state
     ------------------------------------------------------------ */

  function initScrollState() {
    let ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      document.documentElement.style.setProperty("--scroll-progress", ratio.toFixed(4));
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  /* ------------------------------------------------------------
     Live studio clocks
     ------------------------------------------------------------ */

  function initClocks() {
    const clocks = $$("[data-clock]");
    if (!clocks.length) return;

    const formatters = new Map();
    const render = () => {
      clocks.forEach((el) => {
        const tz = el.dataset.clock || "Asia/Shanghai";
        if (!formatters.has(tz)) {
          formatters.set(
            tz,
            new Intl.DateTimeFormat("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
              timeZone: tz,
            })
          );
        }
        el.textContent = formatters.get(tz).format(new Date());
      });
    };

    render();
    window.setInterval(render, 30000);
  }

  /* ------------------------------------------------------------
     Footer year
     ------------------------------------------------------------ */

  function initYears() {
    $$("[data-year]").forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------
     Menu state on load (in case of back/forward cache)
     ------------------------------------------------------------ */

  function initBfcache() {
    window.addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      document.documentElement.classList.remove("is-leaving", "menu-open");
      $$(".o-transition.is-active").forEach((el) => el.classList.remove("is-active"));
      if (menuOpen) closeMenu();
    });
  }

  function boot() {
    if (!document.body) return;
    initMenu();
    initTransitions();
    initQuickIndex();
    initCursor();
    initReveals();
    initMagnetic();
    initScrollState();
    initClocks();
    initYears();
    initBfcache();
  }

  const Oblique = {
    $,
    $$,
    base: BASE,
    chapter: CURRENT,
    isHome,
    reduced,
    chapters: CHAPTERS,
    clamp,
    lerp,
    damp,
    openMenu,
    closeMenu,
  };

  window.Oblique = Oblique;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
