/* Case modal — the v02 case study (hero, feature rail, chapters, gallery, next project)
   rendered inside an 80vw modal that slides up over the grid.
   - Opens on a click (not a drag) on a grid card; the clicked image becomes the hero.
   - Text reveals line by line (SplitText), images open from their centre with corner
     arrows, scrubbed by the modal's own scroll (v02 reveal).
   - Chapter names stay pinned on the left; a hairline follows the active chapter.
   - "Next project" swaps the content inside the open modal. */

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
    const grid = document.querySelector("[data-infinite-grid-init]");
    const root = document.querySelector("[data-case-modal]");
    if (!grid || !root) return;

    const panel = root.querySelector(".case-modal__panel");
    const backdrop = root.querySelector(".case-modal__backdrop");
    const scroller = root.querySelector("[data-case-scroll]");
    const content = root.querySelector("[data-case-content]");
    const bar = root.querySelector(".case__bar");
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

    /* ---------- card ⇄ hero flight ---------- */
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let flown = null; // { media, card } while the open case came from a grid card

    const rectOf = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    };
    // Where the card's image really sits inside its frame (grid parallax zoom/shift and
    // hover zoom included), in % of the frame — so the flyer matches the card exactly.
    const FULL = { left: "0%", top: "0%", width: "100%", height: "100%" };
    function framingOf(media) {
      const img = media && media.querySelector("img");
      if (!img) return FULL;
      const b = media.getBoundingClientRect();
      const r = img.getBoundingClientRect();
      if (!b.width || !b.height) return FULL;
      return {
        left: `${((r.left - b.left) / b.width) * 100}%`,
        top: `${((r.top - b.top) / b.height) * 100}%`,
        width: `${(r.width / b.width) * 100}%`,
        height: `${(r.height / b.height) * 100}%`
      };
    }
    // a clipping frame with the image inside; returns the frame (flyer.img is the image)
    function makeFlyer(src, rect, framing = FULL) {
      const f = document.createElement("div");
      f.className = "case-flyer";
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      f.appendChild(img);
      gsap.set(f, rect);
      gsap.set(img, framing);
      f.img = img;
      document.body.appendChild(f);
      return f;
    }
    // clip-path that shows only the hero strip of the panel (or nothing at all)
    const clipToHero = () => `inset(0px 0px ${panel.clientHeight - content.querySelector(".cs-hero").offsetHeight}px 0px)`;
    const clipNone = () => `inset(0px 0px ${panel.clientHeight}px 0px)`;

    function open(p, hero, source) {
      if (busy || isOpen) return;
      busy = true;
      isOpen = true;
      lastFocus = document.activeElement;
      build(p, hero);

      root.setAttribute("data-case-modal-status", "open");
      root.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("is--case-open");

      const heroSec = content.querySelector(".cs-hero");
      const heroImg = content.querySelector("[data-case-hero]");
      const shade = heroSec.querySelector(".cs-hero__shade");

      if (tl) tl.kill();

      if (source && !reduced()) {
        // 1 — a copy of the card image flies from the grid to the hero's spot
        gsap.set(panel, { yPercent: 0, clipPath: clipNone() });
        gsap.set(bar.children, { yPercent: 120, opacity: 0 });
        const card = source.closest("[data-infinite-grid-card]");
        flown = { media: source, card };
        const flyer = makeFlyer(hero.src, rectOf(source), framingOf(source));
        gsap.set(card, { opacity: 0 });

        tl = gsap.timeline({ onComplete: () => { busy = false; } })
          .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power2.out" }, 0)
          .to(flyer, { ...rectOf(heroSec), duration: 1.2, ease: "slideshow-wipe" }, 0)
          .to(flyer.img, { ...FULL, duration: 1.2, ease: "slideshow-wipe" }, 0)   // card framing → plain hero framing
          // 2 — it lands exactly on the hero: swap it for the real hero image
          .add(() => { gsap.set(panel, { clipPath: clipToHero() }); flyer.remove(); }, 1.2)
          // 3 — the rest of the case unfolds below the hero
          .to(panel, { clipPath: "inset(0px 0px 0px 0px)", duration: 1.1, ease: "slideshow-wipe" }, 1.2)
          .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power1.inOut" }, 1.2)
          .to(bar.children, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 1.35)
          .add(activate, 1.25)
          .set(panel, { clearProps: "clipPath" });
      } else {
        flown = null;
        tl = gsap.timeline({ onComplete: () => { busy = false; } })
          .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.out" }, 0)
          .fromTo(panel, { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: "slideshow-wipe" }, 0)
          .fromTo(heroImg, { yPercent: 18, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 1.6, ease: "slideshow-wipe" }, 0)
          .fromTo(bar.children, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.75)
          .add(activate, 0.7);
      }

      scroller.focus({ preventScroll: true });
    }

    // Next project: the panel wipes its content up and the new case comes in (v02 swap)
    function swap(p) {
      if (busy) return;
      busy = true;
      if (flown) { gsap.set(flown.card, { opacity: 1 }); flown = null; } // no card to fly back to any more
      gsap.timeline()
        .to(content, { yPercent: -6, opacity: 0, duration: 0.6, ease: "power2.in" })
        .add(() => {
          build(p);
          gsap.set(content, { yPercent: 0, opacity: 1 });
          gsap.timeline({ onComplete: () => { busy = false; } })
            .fromTo(content.querySelector(".cs-hero"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "slideshow-wipe" }, 0)
            .fromTo(content.querySelector("[data-case-hero]"), { yPercent: 18, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 1.6, ease: "slideshow-wipe" }, 0)
            .add(activate, 0.5);
        });
    }

    function close() {
      if (!isOpen || busy) return;
      busy = true;
      if (tl) tl.kill();

      // Fly home only while the hero is still (mostly) in view — no long scroll back up.
      // Scrolled down: a quick slide-down instead, and the card simply fades back in.
      const source = flown && document.contains(flown.media) ? flown : null;
      flown = null;
      const heroH = content.querySelector(".cs-hero").offsetHeight;
      const back = source && !reduced() && scroller.scrollTop < heroH * 0.35 ? source : null;

      tl = gsap.timeline({
        onComplete() {
          root.setAttribute("data-case-modal-status", "closed");
          root.setAttribute("aria-hidden", "true");
          document.documentElement.classList.remove("is--case-open");
          gsap.set(panel, { yPercent: 100, clearProps: "clipPath" });
          cleanup();
          content.innerHTML = "";
          isOpen = false;
          busy = false;
          if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        }
      });

      if (back) {
        // hero in view: fold the case into the hero, then it flies home to its card (~1.2s)
        const heroSec = content.querySelector(".cs-hero");
        const heroImg = content.querySelector("[data-case-hero]");
        const copy = heroSec.querySelector(".cs-hero__content");
        const shade = heroSec.querySelector(".cs-hero__shade");
        let flyer;

        tl.to([copy, ...bar.children], { opacity: 0, duration: 0.25, ease: "power1.in" }, 0)
          .to(shade, { opacity: 0, duration: 0.4, ease: "power1.inOut" }, 0)
          .fromTo(panel, { clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: clipToHero(), duration: 0.45, ease: "power3.inOut" }, 0)
          .add(() => {
            flyer = makeFlyer(heroImg.src, rectOf(heroSec));
            gsap.set(panel, { clipPath: clipNone() });
            gsap.to(flyer, { ...rectOf(back.media), duration: 0.75, ease: "expo.inOut" });
            // land on the card's own framing (parallax zoom/shift), so nothing snaps on hand-back
            gsap.to(flyer.img, { ...framingOf(back.media), duration: 0.75, ease: "expo.inOut" });
          }, 0.45)
          .to(backdrop, { opacity: 0, duration: 0.6, ease: "power2.inOut" }, 0.5)
          .add(() => { gsap.set(back.card, { opacity: 1 }); flyer && flyer.remove(); }, 1.2);
      } else {
        // scrolled down (or no card to return to): quick slide-down (~0.75s)
        tl.to(bar.children, { opacity: 0, duration: 0.2, ease: "power1.in" }, 0)
          .to(panel, { yPercent: 100, duration: 0.7, ease: "power3.inOut" }, 0)
          .to(backdrop, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, 0.2);
        if (source) tl.to(source.card, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0.3);
      }
    }

    /* ---------- open on click, not on drag ---------- */
    const clickTolerance = 6;
    let down = null;
    grid.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
    window.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > clickTolerance || isOpen || (window.__grid && window.__grid.isLocked())) return;

      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const card = hit && hit.closest("[data-infinite-grid-card]");
      const item = card && card.closest("[data-infinite-grid-item]");
      const p = item && projects.find((x) => x.id === item.dataset.project);
      if (!p) return;
      const im = item.querySelector("img");
      const mediaBox = card.querySelector(".infinite-grid__media"); // unscaled box (img may be hover-zoomed)
      open(p, im ? { src: im.src, alt: im.alt } : null, im && mediaBox);
    });

    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-case-modal-close]")) close();
      const nextBtn = e.target.closest("[data-case-next]");
      if (nextBtn) {
        const p = projects.find((x) => x.id === nextBtn.dataset.caseNext);
        if (p) swap(p);
      }
    });
    document.addEventListener("keydown", (e) => { if (isOpen && e.key === "Escape") close(); });

    gsap.set(panel, { yPercent: 100 });

    // used by the menu: open a project's case without a grid card (plain slide-up)
    window.caseModal = {
      openProject(id) {
        const p = projects.find((x) => x.id === id);
        if (p) open(p, null, null);
      },
      get isOpen() { return isOpen; }
    };
  }

  document.addEventListener("DOMContentLoaded", initCaseModal);
})();
