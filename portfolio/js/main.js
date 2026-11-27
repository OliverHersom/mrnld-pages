/* Orchestration: loader → mesh field → drawer */

(function () {
  const projects = window.PROJECTS;
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  function waitForThree() {
    return new Promise((resolve) => {
      if (window.THREE) return resolve(window.THREE);
      window.addEventListener("three:ready", () => resolve(window.THREE), { once: true });
    });
  }

  function preloadImages(imgs, timeout = 5000) {
    const loads = [...imgs].map((im) => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}));
    return Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, timeout))]);
  }

  // Keep the loader's image box centred when the two halves of the wordmark differ in length
  function equaliseLoaderHalves() {
    const header = document.querySelector(".willem-header");
    const start = header.querySelector(".willem__h1-start");
    const end = header.querySelector(".willem__h1-end");
    // the header is display:none until the timeline starts — measure it invisibly
    header.style.visibility = "hidden";
    header.classList.remove("is--hidden");
    const fs = parseFloat(getComputedStyle(start.parentElement).fontSize);
    const w = (el) => [...el.children].reduce((s, c) => s + c.getBoundingClientRect().width, 0);
    const em = Math.max(w(start), w(end)) / fs + 0.02;
    start.style.width = end.style.width = em + "em";
    header.classList.add("is--hidden");
    header.style.visibility = "";
  }

  // Hero image drifts down at a fraction of the scroll speed once the loader has finished
  function initHeroParallax(header) {
    const wrap = header.querySelector(".willem__growing-image-wrap");
    if (!wrap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const setY = gsap.quickTo(wrap, "y", { duration: 0.6, ease: "power3.out" });
    const update = () => {
      const h = header.offsetHeight;
      const y = Math.min(window.scrollY, h);
      setY(y * 0.15);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function buildIndex(drawer) {
    const list = document.querySelector("[data-work-index]");
    list.innerHTML = projects.map((p) => `
      <li><button type="button" class="work__index-item" data-project="${p.id}">
        <span class="work__index-num">${p.index}</span>
        <span class="work__index-client">${p.client}</span>
        <span class="work__index-title">${p.title}</span>
        <span class="work__index-year">${p.year}</span>
      </button></li>`).join("");
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-project]");
      if (b) drawer.open(b.dataset.project, b);
    });
    return list;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    gsap.registerPlugin(SplitText);
    window.scrollTo(0, 0);

    const stage = document.querySelector("[data-mesh-stage]");
    const page = document.querySelector("[data-page]");
    const section = document.querySelector("[data-work]");
    const header = document.querySelector(".willem-header");
    const label = document.querySelector("[data-cursor-label]");
    const labelIndex = label.querySelector("[data-cursor-index]");
    const labelTitle = label.querySelector("[data-cursor-title]");

    let field = null;

    const drawer = window.initDrawer({
      projects,
      pushTargets: () => [stage, page],
      onOpen: (p) => { field && field.setEnabled(false); field && field.focusProject(p.id); },
      onClose: () => { field && field.setEnabled(true); field && field.focusProject(null); }
    });
    const indexList = buildIndex(drawer);

    // cursor label follows the pointer
    const lx = gsap.quickTo(label, "x", { duration: 0.45, ease: "power3.out" });
    const ly = gsap.quickTo(label, "y", { duration: 0.45, ease: "power3.out" });
    window.addEventListener("pointermove", (e) => { lx(e.clientX); ly(e.clientY); }, { passive: true });

    function onHover(tile) {
      label.classList.toggle("is--visible", !!tile);
      indexList.querySelectorAll("[data-project]").forEach((b) => b.classList.toggle("is--active", !!tile && b.dataset.project === tile.project));
      if (tile) {
        const p = byId[tile.project];
        labelIndex.textContent = p.index;
        labelTitle.textContent = `${p.client} — ${p.title}`;
      }
    }

    // ---- loader ----
    await Promise.all([document.fonts.ready, preloadImages(header.querySelectorAll("img"))]);
    equaliseLoaderHalves();

    const tl = initWillemLoadingAnimation();
    tl.from(".hero-meta__line span", { yPercent: 100, duration: 1.25, ease: "expo.out", stagger: 0.08 }, "<0.1");
    tl.add(() => {
      initHeroParallax(header);
      header.classList.remove("is--loading");
      document.documentElement.classList.add("is--loaded");
      if (field) { field.relayout(); field.show(); }
    });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) tl.timeScale(3);

    // ---- mesh field ----
    const tiles = projects.flatMap((p) => p.tiles.map((t) => ({
      project: p.id,
      tex: `assets/img/${t.src.split("/")[0]}/tex/${t.src.split("/")[1]}.jpg`,
      aspect: t.aspect
    })));
    // interleave projects so neighbours differ
    const interleaved = [];
    const groups = projects.map((p) => tiles.filter((t) => t.project === p.id));
    for (let i = 0; groups.some((g) => g.length); i++) {
      const g = groups[i % groups.length];
      if (g.length) interleaved.push(g.shift());
    }

    await waitForThree();
    field = window.initMeshField({
      mount: stage,
      section,
      tiles: interleaved,
      onSelect: (id) => drawer.open(id),
      onHover
    });
    if (document.documentElement.classList.contains("is--loaded")) { field.relayout(); field.show(); }
  });
})();
