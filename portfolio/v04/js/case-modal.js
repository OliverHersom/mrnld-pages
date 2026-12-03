/* Case study — the v02 case study (hero, feature rail, chapters, gallery, next project),
   full screen over the home slider, with the v02 transitions.
   - From the slider: the slide's picture becomes the hero (hand-over), then closes up to 80%.
   - Text reveals line by line (SplitText), images open from their centre,
     scrubbed by the case's own scroll (v02 reveal).
   - Chapter names stay pinned on the left; a hairline follows the active chapter.
   - "Next project" wipes the case away and the next one wipes in.
   - Fires "case:closing" / "case:closed" on window ({id, toHero}) so the home can follow. */

(function () {
  gsap.registerPlugin(SplitText, CustomEase);
  CustomEase.create("slideshow-wipe", "0.625, 0.05, 0, 1");

  const projects = window.PROJECTS || [];
  const img = (src) => `../assets/img/${src}.jpg`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");

  const media = (cls, src, alt) => `
    <figure class="${cls} reveal" data-reveal>
      <div class="reveal__clip"><img src="${img(src)}" alt="${esc(alt)}" loading="lazy"></div>
    </figure>`;

  // case video: muted (so browsers allow autoplay), plays once when it is well in view, then
  // rests on its last frame; opens with the same centre reveal as the images
  const videoMedia = (v) => `
    <figure class="cs-figure cs-video reveal" data-reveal style="aspect-ratio: ${esc(v.aspect || "16 / 9")}">
      <div class="reveal__clip"><video src="../assets/video/${esc(v.src)}.mp4" muted playsinline preload="metadata" aria-label="${esc(v.alt || "")}" data-play-once></video></div>
    </figure>`;

  /* every case follows the same three chapters */
  const CHAPTERS = [
    { id: "challenge", label: "Challenge" },
    { id: "solution", label: "Solution" },
    { id: "result", label: "Result" }
  ];
  const paras = (list) => `<div class="cs-intro">${list.map((t) => `<p data-split>${esc(t)}</p>`).join("")}</div>`;

  function render(p, hero, next) {
    const chapters = CHAPTERS;
    const story = p.story || { challenge: p.intro, solution: [], result: [] };
    const meta = [
      ["Client", p.client2 || p.client],
      p.client2 ? ["Brand", p.client] : null,
      ["Role", p.role, true],       // true: also in the hero; CSS shows it in one place only
      ["Studio", p.studio, true],
      ["Year", p.year, true],
      ["Scope", p.scope.join(", ")],
      p.awards.length ? ["Recognition", p.awards.join(" · ")] : null
    ].filter(Boolean);

    const features = p.features.map((f) => `
      <div class="cs-step">
        ${media("cs-figure is--feature", f.image.src, f.image.alt)}
        <div class="cs-feature">
          <h3 class="cs-feature__title" data-split>${esc(f.label)}</h3>
          <div>
            ${f.meta ? `<p class="cs-feature__meta" data-split>${esc(f.meta)}</p>` : ""}
            <p class="cs-feature__text" data-split>${esc(f.text)}</p>
          </div>
        </div>
      </div>`).join("");

    const gallery = p.gallery.length ? `
        <div class="cs-gallery">
          ${p.gallery.map((g) => media(`cs-figure is--${g.span}`, g.src, g.alt)).join("")}
        </div>` : "";

    return `
      <section class="cs-hero">
        <div class="cs-hero__media"><img src="${esc(hero.src)}" alt="${esc(hero.alt)}" data-case-hero></div>
        <div class="cs-hero__scrim" aria-hidden="true"></div>
        <div class="cs-hero__shade"></div>
        <div class="cs-hero__content">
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
          <article class="rail__chapter" data-rail-chapter="challenge">
            <p class="cs-label" data-split>Challenge</p>
            ${paras(story.challenge)}
            <dl class="cs-meta">
              ${meta.map(([k, v, inHero]) => `<div class="cs-meta__row${inHero ? " cs-meta__row--hero" : ""}"><dt data-split>${k}</dt><dd data-split>${esc(v)}</dd></div>`).join("")}
            </dl>
          </article>
          <article class="rail__chapter" data-rail-chapter="solution">
            <p class="cs-label" data-split>Solution</p>
            ${story.solution.length ? paras(story.solution) : ""}
            ${features}
          </article>
          <article class="rail__chapter" data-rail-chapter="result">
            <p class="cs-label" data-split>Result</p>
            ${story.result.length ? paras(story.result) : ""}
            ${p.video ? videoMedia(p.video) : ""}
            ${gallery}
          </article>
        </div>
      </section>

      <footer class="cs-next">
        <button type="button" class="cs-next__btn" data-case-next="${next.id}">
          <span class="cs-next__title">${esc(next.client)} <em>${esc(next.title)}</em></span>
          <span class="cs-next__media"><img src="${img(next.hero.src)}" alt="" loading="lazy"></span>
        </button>
      </footer>`;
  }

  function initCaseModal() {
    const root = document.querySelector("[data-case-modal]");
    if (!root) return;

    const panel = root.querySelector(".case-modal__panel");
    const scroller = root.querySelector("[data-case-scroll]");
    const content = root.querySelector("[data-case-content]");
    const bar = root.querySelector(".case__bar");
    const closeBtn = root.querySelector(".case__close");
    const chrome = () => [...bar.children, closeBtn].filter(Boolean);   // name (top) + close (bottom): come in / go out together
    const narrow = () => panel.clientWidth <= 700; // same breakpoint as the container query

    let isOpen = false, busy = false, lastFocus = null, tl = null;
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
    let videoObserver = null;
    function observeVideos() {
      videoObserver = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const v = e.target;
          const p = v.play();
          p && p.catch(() => {});           // autoplay refused (e.g. data saver): stays on the first frame
          videoObserver.unobserve(v);       // once only
        });
      }, { root: scroller, threshold: 0.6 });
      content.querySelectorAll("video[data-play-once]").forEach((v) => videoObserver.observe(v));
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
      r.img.style.transform = `scale(${(1.35 - 0.35 * p).toFixed(4)})`;
    }
    function setupReveals() {
      reveals = [...content.querySelectorAll("[data-reveal]")].map((el) => {
        const r = { el, img: el.querySelector("img, video"), p: 0, target: 0 };
        applyReveal(r);
        return r;
      });
    }
    function measureReveals() {
      if (!revealsActive) return;
      const box = scroller.getBoundingClientRect();
      const h = scroller.clientHeight;
      for (const r of reveals) {
        const top = r.el.getBoundingClientRect().top - box.top; // relative to the modal, not the window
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
        const vars = narrow()
          ? { x: l.offsetLeft - list.scrollLeft, y: 0, width: l.offsetWidth, height: 1 }
          : { x: 0, y: l.offsetTop, width: 1, height: l.offsetHeight };
        if (instant) gsap.set(indicator, vars);
        else gsap.to(indicator, { ...vars, duration: 0.7, ease: "expo.out", overwrite: true });
        if (narrow() && !instant) list.scrollTo({ left: l.offsetLeft - 16, behavior: "smooth" });
      }
      list.addEventListener("scroll", () => { if (narrow()) moveIndicator(true); }, { passive: true });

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
        const boxTop = scroller.getBoundingClientRect().top;
        const line = scroller.clientHeight * 0.4;
        let i = 0;
        chapters.forEach((c, k) => { if (c.getBoundingClientRect().top - boxTop <= line) i = k; });
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
          const last = chapters[chapters.length - 1];
          if (last.getBoundingClientRect().top - boxTop < scroller.clientHeight) i = chapters.length - 1;
        }
        setActive(i);
      }

      links.forEach((l, k) => l.addEventListener("click", () => {
        const offset = narrow() ? 120 : 110;
        const top = chapters[k].getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - offset;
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
      videoObserver && videoObserver.disconnect();
      videoObserver = null;
      splits.forEach((s) => s.revert());
      splits = [];
      reveals = [];
      revealsActive = false;
      rail = null;
    }

    function build(p, hero) {
      cleanup();
      const next = projects[(projects.indexOf(p) + 1) % projects.length];
      content.innerHTML = render(p, hero || { src: img(p.hero.src), alt: p.hero.alt }, next);
      scroller.scrollTop = 0;
      root.classList.remove("is--past-hero");
      setupSplits();
      setupReveals();
      rail = setupRail();
    }

    function activate() {
      observeSplits();
      observeVideos();
      revealsActive = true;
      measureReveals();
      rail && rail.reveal();
    }

    /* ---------- v02 transitions ----------
       wipeIn / wipeOut: the full-screen case wipes up from the bottom (and away to the top).
       heroIn / heroOut: seamless hand-over from the home slide — the case hero starts exactly
       where the slide is (full screen, same picture, same darkening), then closes up to 80%
       of the screen while the case copy and bar come in; closing reverses it. */
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentId = null;
    let fromHeroId = null; // set while the open case is the one handed over from the home slide

    function wipeIn() {
      const hero = content.querySelector("[data-case-hero]");
      gsap.set(content.querySelector(".cs-hero__scrim"), { opacity: 0 });
      return gsap.timeline()
        .fromTo(panel, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "slideshow-wipe" }, 0)
        .fromTo(hero, { yPercent: 18, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 1.6, ease: "slideshow-wipe" }, 0)
        .fromTo(chrome(), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.75)
        .add(activate, 0.7);
    }

    function wipeOut() {
      return gsap.timeline()
        .to(panel, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "slideshow-wipe" }, 0)
        .to(content, { yPercent: -12, duration: 1.1, ease: "slideshow-wipe" }, 0)
        .set(content, { yPercent: 0 });
    }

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
      const target = hero.offsetHeight; // 80% of the screen, from the CSS
      gsap.set(panel, { clipPath: "inset(0% 0% 0% 0%)" });
      return gsap.timeline({ onComplete: () => gsap.set(hero, { clearProps: "height" }) })
        .fromTo(hero, { height: window.innerHeight }, { height: target, duration: 1.4, ease: "slideshow-wipe" }, 0.15)
        .fromTo(scrim, { opacity: 1 }, { opacity: 0, duration: 1.1, ease: "power1.inOut" }, 0.1)
        .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: "power1.inOut" }, 0.1)
        .fromTo(chrome(), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.35)
        .add(activate, 0.3);
    }

    function heroOut() {
      const { hero, scrim, shade, copy } = heroParts();
      const tl = gsap.timeline();
      const st = scroller.scrollTop;
      if (st > 0) tl.to(scroller, { scrollTop: 0, duration: Math.min(1.4, 0.6 + st / 4000), ease: "power3.inOut" });
      const t = tl.duration();
      return tl
        .to([copy, ...chrome()], { opacity: 0, duration: 0.4, ease: "power1.in" }, t)
        .to(hero, { height: window.innerHeight, duration: 1.2, ease: "slideshow-wipe" }, t + 0.1)
        .to(shade, { opacity: 0, duration: 0.9, ease: "power1.inOut" }, t + 0.1)
        .to(scrim, { opacity: 1, duration: 0.9, ease: "power1.inOut" }, t + 0.1);
    }

    const decoded = (im) => Promise.race([
      im && im.decode ? im.decode().catch(() => {}) : Promise.resolve(),
      new Promise((r) => setTimeout(r, 800))
    ]);

    function open(p, hero, opts = {}) {
      if (busy || isOpen) return false;
      busy = true;
      isOpen = true;
      lastFocus = document.activeElement;
      build(p, hero);
      currentId = p.id;
      const fromHero = !!opts.fromHero && !reduced();
      fromHeroId = fromHero ? p.id : null;

      const show = () => {
        root.setAttribute("data-case-modal-status", "open");
        root.setAttribute("aria-hidden", "false");
        document.documentElement.classList.add("is--case-open");
        if (tl) tl.kill();
        tl = (fromHero ? heroIn() : wipeIn()).eventCallback("onComplete", () => { busy = false; });
        scroller.focus({ preventScroll: true });
      };
      if (fromHero) decoded(content.querySelector("[data-case-hero]")).then(show);
      else show();
      return true;
    }

    // Next project: the case wipes away to the top and the next one wipes in (v02 swap)
    function swap(p) {
      if (busy) return;
      busy = true;
      fromHeroId = null;
      if (tl) tl.kill();
      tl = wipeOut().eventCallback("onComplete", () => {
        build(p);
        currentId = p.id;
        tl = wipeIn().eventCallback("onComplete", () => { busy = false; });
      });
    }

    function close() {
      if (!isOpen || busy) return;
      busy = true;
      if (tl) tl.kill();
      const closedId = currentId;
      const toHero = fromHeroId === closedId;
      fromHeroId = null;
      window.dispatchEvent(new CustomEvent("case:closing", { detail: { id: closedId, toHero } }));

      tl = (toHero ? heroOut() : wipeOut()).eventCallback("onComplete", () => {
        root.setAttribute("data-case-modal-status", "closed");
        root.setAttribute("aria-hidden", "true");
        document.documentElement.classList.remove("is--case-open");
        gsap.set(panel, { clipPath: "inset(100% 0% 0% 0%)" });
        cleanup();
        content.innerHTML = "";
        currentId = null;
        isOpen = false;
        busy = false;
        window.dispatchEvent(new CustomEvent("case:closed", { detail: { id: closedId, toHero } }));
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      });
    }

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-case-modal-close]")) close();
      const nextBtn = e.target.closest("[data-case-next]");
      if (nextBtn) {
        const p = projects.find((x) => x.id === nextBtn.dataset.caseNext);
        if (p) swap(p);
      }
    });
    document.addEventListener("keydown", (e) => { if (isOpen && e.key === "Escape") close(); });

    gsap.set(panel, { clipPath: "inset(100% 0% 0% 0%)" });

    window.caseModal = {
      // plain wipe up from the bottom
      openProject(id) {
        const p = projects.find((x) => x.id === id);
        return p ? open(p, null) : false;
      },
      // v04 slider: the case takes over the slide's full-screen picture (v02 hand-over)
      openFromImage(id, img) {
        const p = projects.find((x) => x.id === id);
        if (!p) return false;
        if (!img) return open(p, null);
        return open(p, { src: img.currentSrc || img.src, alt: img.alt }, { fromHero: true });
      },
      get isOpen() { return isOpen; },
      get isBusy() { return busy; }
    };
  }

  document.addEventListener("DOMContentLoaded", initCaseModal);
})();
