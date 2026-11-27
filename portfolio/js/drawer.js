/* Detail Drawer — click a project and a case-study panel slides in from the right
   while the page behind pushes back, scales up and darkens. Text reveals line by line,
   images reveal with a clip as they scroll into view. Closing runs the timeline in reverse. */

(function () {
  const img = (src) => `assets/img/${src}.jpg`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Image that opens from its centre while scrolling, with an arrow riding the
  // top-left corner (pointing in) and one riding the bottom-right corner.
  const ARROW = `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 18h28M19 6l12 12-12 12" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
  const media = (cls, src, alt, lazy = true) => `
      <figure class="${cls} reveal" data-reveal>
        <div class="reveal__clip"><img src="${img(src)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""}></div>
        <span class="reveal__arrow is--tl">${ARROW}</span>
        <span class="reveal__arrow is--br">${ARROW}</span>
      </figure>`;

  function renderCase(p, next, total) {
    const meta = [
      ["Client", p.client2 || p.client],
      p.client2 ? ["Brand", p.client] : null,
      ["Role", p.role],
      ["Studio", p.studio],
      ["Year", p.year],
      ["Scope", p.scope.join(", ")],
      p.awards.length ? ["Recognition", p.awards.join(" · ")] : null
    ].filter(Boolean);

    const features = p.features.map((f, i) => `
      <article class="feature${i % 2 ? " is--flip" : ""}">
        ${media("feature__media", f.image.src, f.image.alt)}
        <div class="feature__body">
          <span class="feature__num" data-split>${String(i + 1).padStart(2, "0")}</span>
          <h3 class="feature__title" data-split>${esc(f.label)}</h3>
          ${f.meta ? `<p class="feature__meta" data-split>${esc(f.meta)}</p>` : ""}
          <p class="feature__text" data-split>${esc(f.text)}</p>
        </div>
      </article>`).join("");

    const gallery = p.gallery.map((g) => media(`gallery__item is--${g.span}`, g.src, g.alt)).join("");

    return `
      <header class="case__head">
        <p class="case__eyebrow" data-split>${p.index} — ${esc(p.client)}</p>
        <h2 class="case__title" id="drawer-title" data-split>${esc(p.title)}</h2>
        <p class="case__lead" data-split>${esc(p.tagline)}</p>
      </header>

      ${media("case__hero", p.hero.src, p.hero.alt, false)}

      <section class="case__intro">
        <dl class="case__meta">
          ${meta.map(([k, v]) => `<div class="case__meta-row"><dt data-split>${k}</dt><dd data-split>${esc(v)}</dd></div>`).join("")}
        </dl>
        <div class="case__text">
          <p class="case__label" data-split>Overview</p>
          ${p.intro.map((t) => `<p data-split>${esc(t)}</p>`).join("")}
        </div>
      </section>

      <section class="case__features">
        <p class="case__label" data-split>Key aspects</p>
        ${features}
      </section>

      ${p.gallery.length ? `<section class="case__gallery"><p class="case__label" data-split>Gallery</p><div class="gallery">${gallery}</div></section>` : ""}

      <footer class="case__next">
        <button type="button" class="next" data-next="${next.id}">
          <span class="next__label">Next project — ${next.index} / ${String(total).padStart(2, "0")}</span>
          <span class="next__title">${esc(next.client)} <em>${esc(next.title)}</em></span>
          <span class="next__thumb"><img src="${img(next.hero.src)}" alt="" loading="lazy"></span>
        </button>
      </footer>`;
  }

  function initDrawer({ projects, pushTargets, onOpen, onClose }) {
    const root = document.querySelector("[data-drawer]");
    const panel = root.querySelector("[data-drawer-panel]");
    const shade = root.querySelector(".drawer__shade");
    const scroller = root.querySelector("[data-drawer-scroll]");
    const content = root.querySelector("[data-drawer-content]");
    const count = root.querySelector("[data-drawer-count]");
    const bar = root.querySelector(".drawer__bar");

    let tl = null, splits = [], observer = null, isOpen = false, lastFocus = null, currentId = null;

    gsap.set(panel, { xPercent: 100 });
    gsap.set(shade, { opacity: 0 });

    function cleanup() {
      observer && observer.disconnect();
      observer = null;
      splits.forEach((s) => s.revert());
      splits = [];
      revealItems = [];
      revealsActive = false;
    }

    function prepare(p) {
      cleanup();
      const i = projects.indexOf(p);
      const next = projects[(i + 1) % projects.length];
      content.innerHTML = renderCase(p, next, projects.length);
      count.textContent = `${p.index} / ${String(projects.length).padStart(2, "0")}`;
      scroller.scrollTop = 0;
      currentId = p.id;

      content.querySelectorAll("[data-split]").forEach((el) => {
        const s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
        gsap.set(s.lines, { yPercent: 110 });
        el._split = s;
        splits.push(s);
      });
      revealItems = [...content.querySelectorAll("[data-reveal]")].map((el) => {
        const r = { el, img: el.querySelector("img"), p: 0, target: 0 };
        applyReveal(r);
        return r;
      });
      revealsActive = false;
    }

    /* ---- image reveal: opens from the centre, scrubbed by the drawer's scroll ---- */
    let revealItems = [], revealsActive = false;
    const REVEAL_DIST = 0.6; // fraction of the drawer height an image scrolls through while opening

    function applyReveal(r) {
      const p = r.p;
      const inset = (1 - p) * 50; // % from each side → 50 = closed to a point in the middle
      r.el.style.setProperty("--inset", inset.toFixed(3));
      // arrows show while the image is opening, fade out as it completes
      const a = p < 0.002 ? 0 : p < 0.82 ? Math.min(1, p / 0.08) : Math.max(0, 1 - (p - 0.82) / 0.18);
      r.el.style.setProperty("--arrow", a.toFixed(3));
      r.img.style.transform = `scale(${(1.35 - 0.35 * p).toFixed(4)})`;
    }

    function measureReveals() {
      if (!revealsActive) return;
      const sr = scroller.getBoundingClientRect();
      for (const r of revealItems) {
        const top = r.el.getBoundingClientRect().top;
        const p = (sr.bottom - top) / (sr.height * REVEAL_DIST);
        r.target = Math.min(1, Math.max(0, p));
      }
    }

    function tickReveals() {
      for (const r of revealItems) {
        if (Math.abs(r.target - r.p) < 0.0005) { if (r.p !== r.target) { r.p = r.target; applyReveal(r); } continue; }
        r.p += (r.target - r.p) * 0.09;
        applyReveal(r);
      }
    }
    gsap.ticker.add(tickReveals);
    scroller.addEventListener("scroll", measureReveals, { passive: true });
    window.addEventListener("resize", measureReveals);

    function reveal(el) {
      if (el._revealed) return;
      el._revealed = true;
      gsap.to(el._split.lines, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 });
    }

    function observe() {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); observer.unobserve(e.target); } });
      }, { root: scroller, threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      content.querySelectorAll("[data-split]").forEach((el) => observer.observe(el));
      revealsActive = true;
      measureReveals();
    }

    function open(id, trigger) {
      const p = projects.find((x) => x.id === id);
      if (!p) return;
      if (isOpen) { if (id !== currentId) swap(p); return; }
      isOpen = true;
      lastFocus = trigger || document.activeElement;
      prepare(p);
      onOpen && onOpen(p);

      const panelW = panel.getBoundingClientRect().width;
      const targets = pushTargets();
      gsap.set(targets, { transformOrigin: `50% ${window.scrollY + window.innerHeight / 2}px` });
      gsap.set(targets[0], { transformOrigin: "50% 50%" });

      root.setAttribute("aria-hidden", "false");
      root.classList.add("is--open");
      document.documentElement.classList.add("is--drawer-open");

      tl = gsap.timeline({ defaults: { ease: "expo.inOut", duration: 1.2 } })
        .to(shade, { opacity: 1, duration: 1 }, 0)
        .to(panel, { xPercent: 0 }, 0)
        .to(targets, { x: -panelW * 0.28, scale: 1.08 }, 0)
        .fromTo(bar.children, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.6)
        .add(observe, 0.55);

      panel.focus({ preventScroll: true });
    }

    function close() {
      if (!isOpen || !tl) return;
      isOpen = false;
      observer && observer.disconnect();
      tl.eventCallback("onReverseComplete", () => {
        root.classList.remove("is--open");
        root.setAttribute("aria-hidden", "true");
        document.documentElement.classList.remove("is--drawer-open");
        gsap.set(pushTargets(), { clearProps: "transform" });
        cleanup();
        content.innerHTML = "";
        currentId = null;
        onClose && onClose();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      });
      tl.timeScale(1.35).reverse();
    }

    function swap(p) {
      gsap.to(content, {
        opacity: 0, y: -30, duration: 0.45, ease: "power2.in",
        onComplete() {
          prepare(p);
          gsap.set(content, { opacity: 1, y: 0 });
          onOpen && onOpen(p);
          observe();
        }
      });
    }

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-drawer-close]")) close();
      const nextBtn = e.target.closest("[data-next]");
      if (nextBtn) open(nextBtn.dataset.next);
    });

    document.addEventListener("keydown", (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const f = [...panel.querySelectorAll("button, a[href]")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    return { open, close, get isOpen() { return isOpen; } };
  }

  window.initDrawer = initDrawer;
})();
