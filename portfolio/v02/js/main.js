/* v02 orchestration: Crisp loader → fullscreen project slideshow → fullscreen case study */

(function () {
  const projects = window.PROJECTS;
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  function preload(imgs, timeout = 6000) {
    const all = [...imgs].map((im) => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}));
    return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, timeout))]);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    window.scrollTo(0, 0);
    const header = document.querySelector(".crisp-header");
    const title = header.querySelector("[data-hero-title]");
    const eyebrow = header.querySelector("[data-hero-eyebrow]");
    const meta = header.querySelector("[data-hero-meta]");
    const cta = header.querySelector("[data-open-current]");
    const scrim = header.querySelector(".crisp-header__scrim");
    const thumbs = [...header.querySelectorAll('[data-slideshow="thumb"]')];

    const metaText = (p) => `${p.studio} · ${p.year}`;
    const eyebrowText = (p) => `${p.index} — ${p.client}`;

    /* ---------- autoplay timer: fills over 5s, then moves to the next project ---------- */
    const AUTOPLAY = 5;
    const timerFill = header.querySelector("[data-timer-fill]");
    const timerIndex = header.querySelector("[data-timer-index]");
    const holds = new Set(["loading"]); // anything in here pauses the timer
    const timer = gsap.fromTo(timerFill, { scaleX: 0 }, {
      scaleX: 1, duration: AUTOPLAY, ease: "none", paused: true,
      onComplete() {
        const s = header.slideshow;
        if (s && !s.busy) s.next(); else restartTimer();
      }
    });
    const syncTimer = () => (holds.size ? timer.pause() : timer.play());
    const hold = (r) => { holds.add(r); syncTimer(); };
    const release = (r) => { holds.delete(r); syncTimer(); };
    function restartTimer() { timer.pause(0); syncTimer(); }
    // only run while the slideshow is actually on screen and the tab is visible
    new IntersectionObserver(([e]) => (e.intersectionRatio >= 0.5 ? release("offscreen") : hold("offscreen")), { threshold: [0, 0.5, 1] }).observe(header);
    document.addEventListener("visibilitychange", () => (document.hidden ? hold("hidden") : release("hidden")));

    /* ---------- case study ---------- */
    const heroUI = header.querySelectorAll(".crisp-header__top, .crisp-header__center, .crisp-header__bottom");
    const showHeroUI = () => gsap.to(heroUI, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.05, overwrite: true });
    const caseStudy = window.initCase({
      projects,
      onOpen() { hold("case"); },
      onClose(id, { toHero } = {}) {
        if (toHero) showHeroUI();
        else {
          // land back on the slide of the project you were just reading
          const i = projects.findIndex((p) => p.id === id);
          if (header.slideshow && i > -1) header.slideshow.goTo(i);
        }
        release("case");
      }
    });
    const currentProject = () => projects[header.slideshow ? header.slideshow.current : 0];

    // From the home slide: the image stays put, the slide's copy fades, the case takes over the same frame.
    // Mid slide-change it waits for the slide to settle first; scrolled down the page it uses the regular wipe.
    let handingOver = false;
    const slideSettled = () => new Promise((resolve) => {
      const check = () => { if (!header.slideshow.busy) { gsap.ticker.remove(check); resolve(); } };
      gsap.ticker.add(check);
      check();
    });
    async function openCurrent() {
      if (caseStudy.isOpen || handingOver || header.classList.contains("is--loading")) return;
      if (!header.slideshow || window.scrollY > 10) return caseStudy.open(currentProject().id, cta);
      handingOver = true;
      hold("case");
      gsap.to(heroUI, { opacity: 0, y: -14, duration: 0.45, ease: "power2.in", stagger: 0.04, overwrite: true });
      await Promise.all([slideSettled(), new Promise((r) => gsap.delayedCall(0.35, r))]);
      handingOver = false;
      if (!caseStudy.open(currentProject().id, cta, { fromHero: true })) { showHeroUI(); release("case"); }
    }
    cta.addEventListener("click", openCurrent);
    title.addEventListener("click", openCurrent);

    /* ---------- click + drag to change project ---------- */
    const dragArea = header.querySelector(".crisp-header__content");
    const sliderList = header.querySelector(".crisp-header__slider-list");
    let drag = null, suppressClick = false;
    dragArea.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || caseStudy.isOpen || handingOver || header.classList.contains("is--loading")) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, active: false };
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // vertical: let the page scroll
        drag.active = true;
        header.classList.add("is--dragging");
        hold("drag");
      }
      drag.dx = dx;
      gsap.set(sliderList, { x: dx * 0.25 }); // the image follows the hand a little
    });
    function endDrag() {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.active) return;
      header.classList.remove("is--dragging");
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      gsap.to(sliderList, { x: 0, duration: 1.2, ease: "expo.out" });
      const s = header.slideshow;
      if (s && Math.abs(d.dx) > Math.min(80, window.innerWidth * 0.12)) (d.dx < 0 ? s.next() : s.prev());
      release("drag");
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    // a drag that ends over the title / CTA / a thumb shouldn't also click it
    dragArea.addEventListener("click", (e) => {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* ---------- hero copy follows the slideshow ---------- */
    let titleSplit = null;
    header.addEventListener("slideshow:change", (e) => {
      timerIndex.textContent = String(e.detail.index + 1).padStart(2, "0");
      restartTimer();
      const p = projects[e.detail.index];
      const dir = e.detail.direction || 1;
      gsap.timeline()
        .to(title, { yPercent: -25 * dir, opacity: 0, duration: 0.45, ease: "power2.in" }, 0)
        .to([eyebrow, meta], { opacity: 0, duration: 0.3, ease: "power1.in" }, 0)
        .add(() => {
          titleSplit && titleSplit.revert();
          title.textContent = p.title;
          eyebrow.textContent = eyebrowText(p);
          meta.textContent = metaText(p);
          titleSplit = SplitText.create(title, { type: "words", mask: "words" });
          gsap.set(title, { yPercent: 0, opacity: 1 });
          gsap.fromTo(titleSplit.words, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.06 });
          gsap.to([eyebrow, meta], { opacity: 1, duration: 0.6, ease: "power1.out", delay: 0.2 });
        });
    });

    // thumbs are divs in the resource — make them keyboard friendly too
    thumbs.forEach((t) => t.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t.click(); }
    }));
    // arrow keys move between projects while the header is on screen
    document.addEventListener("keydown", (e) => {
      if (caseStudy.isOpen || handingOver || !header.slideshow || header.classList.contains("is--loading")) return;
      if (header.getBoundingClientRect().bottom < window.innerHeight * 0.5) return;
      if (e.key === "ArrowRight") header.slideshow.next();
      if (e.key === "ArrowLeft") header.slideshow.prev();
    });

    /* ---------- index list ---------- */
    const list = document.querySelector("[data-index-list]");
    list.innerHTML = projects.map((p) => `
      <li><button type="button" class="index__row" data-open="${p.id}">
        <span class="index__num">${p.index}</span>
        <span class="index__client">${p.client}</span>
        <span class="index__name">${p.title}</span>
        <span class="index__year">${p.year}</span>
        <span class="index__thumb"><img src="../assets/img/${p.hero.src.split("/")[0]}/tex/${p.hero.src.split("/")[1]}.jpg" alt="" loading="lazy"></span>
      </button></li>`).join("");
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-open]");
      if (b) caseStudy.open(b.dataset.open, b);
    });

    /* ---------- loader ---------- */
    const first = projects[0];
    eyebrow.textContent = eyebrowText(first);
    meta.textContent = metaText(first);

    await Promise.all([document.fonts.ready, preload(header.querySelectorAll(".crisp-loader img"))]);
    const tl = initCrispLoadingAnimation();

    // extras layered onto the Crisp timeline: darken the image for legibility, bring in eyebrow + CTA
    const end = tl.duration();
    tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power1.inOut" }, end - 2.2);
    tl.from([eyebrow, cta], { yPercent: 100, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, end - 0.8);
    tl.call(() => release("loading"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) tl.timeScale(3);
  });
})();
