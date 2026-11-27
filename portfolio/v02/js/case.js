/* Fullscreen case study with Feature Rail.
   - Opens with a wipe from the bottom (same ease as the slideshow) over the header.
   - Chapter names stay pinned on the left (sticky) while content scrolls on the right;
     a hairline indicator slides + resizes to the active chapter (scroll-spy).
   - Text reveals line by line; images open from their centre with corner arrows. */

(function () {
  const img = (src) => `../assets/img/${src}.jpg`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");

  const ARROW = `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 18h28M19 6l12 12-12 12" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
  const media = (cls, src, alt) => `
    <figure class="${cls} reveal" data-reveal>
      <div class="reveal__clip"><img src="${img(src)}" alt="${esc(alt)}" loading="lazy"></div>
      <span class="reveal__arrow is--tl">${ARROW}</span>
      <span class="reveal__arrow is--br">${ARROW}</span>
    </figure>`;

  function chaptersFor(p) {
    const ch = [{ id: "overview", label: "Overview" }];
    p.features.forEach((f, i) => ch.push({ id: `feature-${i}`, label: f.label }));
    if (p.gallery.length) ch.push({ id: "gallery", label: "Gallery" });
    return ch;
  }

  function render(p, next, total) {
    const chapters = chaptersFor(p);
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
      <article class="rail__chapter" data-rail-chapter="feature-${i}">
        <p class="cs-label" data-split>${pad(i + 2)} — ${esc(f.label)}</p>
        ${media("cs-figure is--feature", f.image.src, f.image.alt)}
        <div class="cs-feature">
          <h3 class="cs-feature__title" data-split>${esc(f.label)}</h3>
          <div>
            ${f.meta ? `<p class="cs-feature__meta" data-split>${esc(f.meta)}</p>` : ""}
            <p class="cs-feature__text" data-split>${esc(f.text)}</p>
          </div>
        </div>
      </article>`).join("");

    const gallery = p.gallery.length ? `
      <article class="rail__chapter" data-rail-chapter="gallery">
        <p class="cs-label" data-split>${pad(chapters.length)} — Gallery</p>
        <div class="cs-gallery">
          ${p.gallery.map((g) => media(`cs-figure is--${g.span}`, g.src, g.alt)).join("")}
        </div>
      </article>` : "";

    return `
      <section class="cs-hero">
        <div class="cs-hero__media"><img src="${img(p.hero.src)}" alt="${esc(p.hero.alt)}" data-case-hero></div>
        <div class="cs-hero__scrim" aria-hidden="true"></div>
        <div class="cs-hero__shade"></div>
        <div class="cs-hero__content">
          <p class="cs-hero__eyebrow" data-split>${p.index} — ${esc(p.client)}</p>
          <h2 class="cs-hero__title" id="case-title" data-split>${esc(p.title)}</h2>
          <div class="cs-hero__foot">
            <p class="cs-hero__lead" data-split>${esc(p.tagline)}</p>
            <dl class="cs-hero__facts">
              <div><dt data-split>Role</dt><dd data-split>${esc(p.role)}</dd></div>
              <div><dt data-split>Studio</dt><dd data-split>${esc(p.studio)}</dd></div>
              <div><dt data-split>Year</dt><dd data-split>${esc(p.year)}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section class="rail" data-rail>
        <aside class="rail__aside">
          <nav class="rail__nav" aria-label="Case study chapters">
            <span class="rail__track" aria-hidden="true"></span>
            <span class="rail__indicator" data-rail-indicator aria-hidden="true"></span>
            <ol class="rail__list">
              ${chapters.map((c, i) => `
                <li><button type="button" class="rail__link" data-rail-link="${c.id}">
                  <span class="rail__num">${pad(i + 1)}</span><span class="rail__name">${esc(c.label)}</span>
                </button></li>`).join("")}
            </ol>
          </nav>
        </aside>

        <div class="rail__content">
          <article class="rail__chapter" data-rail-chapter="overview">
            <p class="cs-label" data-split>01 — Overview</p>
            <div class="cs-intro">${p.intro.map((t) => `<p data-split>${esc(t)}</p>`).join("")}</div>
            <dl class="cs-meta">
              ${meta.map(([k, v]) => `<div class="cs-meta__row"><dt data-split>${k}</dt><dd data-split>${esc(v)}</dd></div>`).join("")}
            </dl>
          </article>
          ${features}
          ${gallery}
        </div>
      </section>

      <footer class="cs-next">
        <button type="button" class="cs-next__btn" data-case-next="${next.id}">
          <span class="cs-next__label">Next project — ${next.index} / ${pad(total)}</span>
          <span class="cs-next__title">${esc(next.client)} <em>${esc(next.title)}</em></span>
          <span class="cs-next__media"><img src="${img(next.hero.src)}" alt="" loading="lazy"></span>
        </button>
      </footer>`;
  }

  function initCase({ projects, onOpen, onClose }) {
    const root = document.querySelector("[data-case]");
    const scroller = root.querySelector("[data-case-scroll]");
    const content = root.querySelector("[data-case-content]");
    const count = root.querySelector("[data-case-count]");
    const bar = root.querySelector(".case__bar");
    const mobileMQ = window.matchMedia("(max-width: 767px)");

    let isOpen = false, busy = false, currentId = null, lastFocus = null;
    let splits = [], observer = null;
    let reveals = [], revealsActive = false;
    let rail = null;

    /* ---------- text reveals ---------- */
    function setupSplits() {
      content.querySelectorAll("[data-split]").forEach((el) => {
        const s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
        gsap.set(s.lines, { yPercent: 110 });
        el._split = s;
        splits.push(s);
      });
    }
    function observeSplits() {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          gsap.to(e.target._split.lines, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 });
          observer.unobserve(e.target);
        });
      }, { root: scroller, threshold: 0.1, rootMargin: "0px 0px -4% 0px" });
      content.querySelectorAll("[data-split]").forEach((el) => observer.observe(el));
    }

    /* ---------- image reveal: opens from the centre, scrubbed by scroll ---------- */
    const REVEAL_DIST = 0.6;
    function applyReveal(r) {
      const p = r.p;
      r.el.style.setProperty("--inset", ((1 - p) * 50).toFixed(3));
      const a = p < 0.002 ? 0 : p < 0.82 ? Math.min(1, p / 0.08) : Math.max(0, 1 - (p - 0.82) / 0.18);
      r.el.style.setProperty("--arrow", a.toFixed(3));
      r.img.style.transform = `scale(${(1.35 - 0.35 * p).toFixed(4)})`;
    }
    function setupReveals() {
      reveals = [...content.querySelectorAll("[data-reveal]")].map((el) => {
        const r = { el, img: el.querySelector("img"), p: 0, target: 0 };
        applyReveal(r);
        return r;
      });
    }
    function measureReveals() {
      if (!revealsActive) return;
      const h = scroller.clientHeight;
      for (const r of reveals) {
        const top = r.el.getBoundingClientRect().top;
        r.target = Math.min(1, Math.max(0, (h - top) / (h * REVEAL_DIST)));
      }
    }
    gsap.ticker.add(() => {
      for (const r of reveals) {
        if (Math.abs(r.target - r.p) < 0.0005) { if (r.p !== r.target) { r.p = r.target; applyReveal(r); } continue; }
        r.p += (r.target - r.p) * 0.09;
        applyReveal(r);
      }
    });

    /* ---------- feature rail: sticky chapters + scroll-spy hairline ---------- */
    function setupRail() {
      const nav = content.querySelector(".rail__nav");
      const indicator = content.querySelector("[data-rail-indicator]");
      const list = nav.querySelector(".rail__list");
      const links = [...content.querySelectorAll("[data-rail-link]")];
      const chapters = [...content.querySelectorAll("[data-rail-chapter]")];
      let active = -1;

      function moveIndicator(instant) {
        const l = links[active];
        if (!l) return;
        // desktop: vertical hairline next to the list · mobile: underline in the horizontal strip
        const vars = mobileMQ.matches
          ? { x: l.offsetLeft - list.scrollLeft, y: 0, width: l.offsetWidth, height: 1 }
          : { x: 0, y: l.offsetTop, width: 1, height: l.offsetHeight };
        if (instant) gsap.set(indicator, vars);
        else gsap.to(indicator, { ...vars, duration: 0.7, ease: "expo.out", overwrite: true });
        if (mobileMQ.matches && !instant) {
          list.scrollTo({ left: l.offsetLeft - 16, behavior: "smooth" });
        }
      }
      // keep the underline glued to its tab while the strip scrolls sideways
      list.addEventListener("scroll", () => { if (mobileMQ.matches) moveIndicator(true); }, { passive: true });

      function setActive(i, instant) {
        if (i === active) return;
        active = i;
        links.forEach((l, k) => {
          l.classList.toggle("is--active", k === i);
          l.classList.toggle("is--past", k < i);
          if (k === i) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
        });
        moveIndicator(instant);
      }

      function spy() {
        const line = scroller.clientHeight * 0.4;
        let i = 0;
        chapters.forEach((c, k) => { if (c.getBoundingClientRect().top <= line) i = k; });
        // last chapter wins once the bottom of the content is reached
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
          const last = chapters[chapters.length - 1];
          if (last.getBoundingClientRect().top < scroller.clientHeight) i = chapters.length - 1;
        }
        setActive(i);
      }

      links.forEach((l, k) => l.addEventListener("click", () => {
        const offset = mobileMQ.matches ? 120 : 110;
        const top = chapters[k].getBoundingClientRect().top + scroller.scrollTop - offset;
        scroller.scrollTo({ top, behavior: "smooth" });
      }));

      setActive(0, true);
      return {
        spy,
        relayout() { moveIndicator(true); },
        reveal() {
          gsap.fromTo(links, { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 });
        }
      };
    }

    function updateBar() {
      const hero = content.querySelector(".cs-hero");
      const past = !!hero && scroller.scrollTop > hero.offsetHeight - bar.offsetHeight;
      root.classList.toggle("is--past-hero", past);
    }
    scroller.addEventListener("scroll", () => { measureReveals(); rail && rail.spy(); updateBar(); }, { passive: true });
    window.addEventListener("resize", () => { measureReveals(); rail && rail.relayout(); });

    /* ---------- lifecycle ---------- */
    function cleanup() {
      observer && observer.disconnect();
      observer = null;
      splits.forEach((s) => s.revert());
      splits = [];
      reveals = [];
      revealsActive = false;
      rail = null;
    }

    function build(p) {
      cleanup();
      const i = projects.indexOf(p);
      const next = projects[(i + 1) % projects.length];
      content.innerHTML = render(p, next, projects.length);
      count.textContent = `${p.index} / ${pad(projects.length)}`;
      scroller.scrollTop = 0;
      root.classList.remove("is--past-hero");
      currentId = p.id;
      setupSplits();
      setupReveals();
      rail = setupRail();
    }

    function activate() {
      observeSplits();
      revealsActive = true;
      measureReveals();
      rail && rail.reveal();
    }

    function wipeIn() {
      const hero = content.querySelector("[data-case-hero]");
      return gsap.timeline()
        .fromTo(root, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "slideshow-wipe" }, 0)
        .fromTo(hero, { yPercent: 18, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 1.6, ease: "slideshow-wipe" }, 0)
        .fromTo(bar.children, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.75)
        .add(activate, 0.7);
    }

    function wipeOut() {
      return gsap.timeline()
        .to(root, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "slideshow-wipe" }, 0)
        .to(content, { yPercent: -12, duration: 1.1, ease: "slideshow-wipe" }, 0)
        .set(content, { yPercent: 0 });
    }

    /* ---------- seamless hand-over from the home slide ----------
       The case hero starts exactly where the slide is (fullscreen, same image, same scrim),
       then the frame closes up to 80vh while the case copy and bar come in. */
    const heroParts = () => {
      const hero = content.querySelector(".cs-hero");
      return {
        hero,
        scrim: hero.querySelector(".cs-hero__scrim"),
        shade: hero.querySelector(".cs-hero__shade"),
        copy: hero.querySelector(".cs-hero__content")
      };
    };

    function heroIn() {
      const { hero, scrim, shade } = heroParts();
      const target = hero.offsetHeight; // 80vh from CSS
      gsap.set(root, { clipPath: "inset(0% 0% 0% 0%)" });
      return gsap.timeline({ onComplete: () => gsap.set(hero, { clearProps: "height" }) })
        .fromTo(hero, { height: window.innerHeight }, { height: target, duration: 1.4, ease: "slideshow-wipe" }, 0.15)
        .fromTo(scrim, { opacity: 1 }, { opacity: 0, duration: 1.1, ease: "power1.inOut" }, 0.1)
        .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: "power1.inOut" }, 0.1)
        .fromTo(bar.children, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.35)
        .add(activate, 0.3);
    }

    function heroOut() {
      const { hero, scrim, shade, copy } = heroParts();
      const tl = gsap.timeline();
      const st = scroller.scrollTop;
      if (st > 0) tl.to(scroller, { scrollTop: 0, duration: Math.min(1.4, 0.6 + st / 4000), ease: "power3.inOut" });
      const t = tl.duration();
      return tl
        .to([copy, ...bar.children], { opacity: 0, duration: 0.4, ease: "power1.in" }, t)
        .to(hero, { height: window.innerHeight, duration: 1.2, ease: "slideshow-wipe" }, t + 0.1)
        .to(shade, { opacity: 0, duration: 0.9, ease: "power1.inOut" }, t + 0.1)
        .to(scrim, { opacity: 1, duration: 0.9, ease: "power1.inOut" }, t + 0.1);
    }

    const decoded = (im) => Promise.race([
      im && im.decode ? im.decode().catch(() => {}) : Promise.resolve(),
      new Promise((r) => setTimeout(r, 800))
    ]);

    let fromHeroId = null; // set while the open case is the one handed over from the home slide

    function open(id, trigger, opts = {}) {
      const p = projects.find((x) => x.id === id);
      if (!p || busy) return false;
      if (isOpen) { if (id !== currentId) swap(p); return true; }
      busy = true;
      isOpen = true;
      lastFocus = trigger || document.activeElement;
      build(p);
      fromHeroId = opts.fromHero ? p.id : null;
      onOpen && onOpen(p);
      const show = () => {
        root.classList.add("is--open");
        root.setAttribute("aria-hidden", "false");
        document.documentElement.classList.add("is--case-open");
        (opts.fromHero ? heroIn() : wipeIn()).eventCallback("onComplete", () => { busy = false; });
        scroller.focus({ preventScroll: true });
      };
      if (opts.fromHero) decoded(content.querySelector("[data-case-hero]")).then(show);
      else show();
      return true;
    }

    function swap(p) {
      busy = true;
      fromHeroId = null;
      wipeOut().eventCallback("onComplete", () => {
        build(p);
        onOpen && onOpen(p);
        wipeIn().eventCallback("onComplete", () => { busy = false; });
      });
    }

    function close() {
      if (!isOpen || busy) return;
      busy = true;
      const closedId = currentId;
      const toHero = fromHeroId === closedId;
      fromHeroId = null;
      (toHero ? heroOut() : wipeOut()).eventCallback("onComplete", () => {
        gsap.set(root, { clipPath: "inset(100% 0% 0% 0%)" });
        root.classList.remove("is--open");
        root.setAttribute("aria-hidden", "true");
        document.documentElement.classList.remove("is--case-open");
        cleanup();
        content.innerHTML = "";
        currentId = null;
        isOpen = false;
        busy = false;
        onClose && onClose(closedId, { toHero });
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      });
    }

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-case-close]")) close();
      const nextBtn = e.target.closest("[data-case-next]");
      if (nextBtn) open(nextBtn.dataset.caseNext);
    });
    document.addEventListener("keydown", (e) => {
      if (isOpen && e.key === "Escape") close();
    });

    gsap.set(root, { clipPath: "inset(100% 0% 0% 0%)" });

    return { open, close, get isOpen() { return isOpen; } };
  }

  window.initCase = initCase;
})();
