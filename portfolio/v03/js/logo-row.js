/* Experience row (About): one hairline row of figures that turns over by itself.
   Based on Annnimate's "Logo Shuffle", cut down to a single row with no buttons and
   no scroll runway: every few seconds the whole row steps to a new set, cell by cell
   in a random order. The outgoing mark drifts off along the axis, the new one comes
   in from the other side. It pauses while the row is off screen or the tab is hidden. */
(function () {
  "use strict";

  const TRAVEL = 7;            // % of the mark's own size it drifts
  const OUT_FRACTION = 0.6;    // outgoing mark leaves faster than the new one arrives
  const IN_OFFSET = 0.15;      // new mark starts a little after the old one
  const AXIS = { left: ["xPercent", -1], right: ["xPercent", 1], up: ["yPercent", -1], down: ["yPercent", 1] };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function init(root) {
    const allCells = [...root.querySelectorAll('[data-anm-logo-shuffle="cell"]')];
    const pool = [...root.querySelectorAll('[data-anm-logo-shuffle="logo"]')];
    if (!allCells.length || !pool.length) return;

    const ds = root.dataset;
    const direction = ds.anmLogoShuffleDirection || "up";
    const duration = parseFloat(ds.anmLogoShuffleDuration || "0.7");
    const blur = parseFloat(ds.anmLogoShuffleBlur || "0");
    const stagger = parseFloat(ds.anmLogoShuffleStagger || "0.035");
    const interval = parseFloat(ds.anmLogoShuffleInterval || "3") * 1000;
    const [prop, sign] = AXIS[direction] || AXIS.up;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const usage = new Map();
    let cells = [];
    let ids = [];
    let passTl = null;
    let timer = null;
    let inView = false;

    const visibleCells = () => allCells.filter((c) => getComputedStyle(c).display !== "none");

    // Least-used mark that is not on the row right now and not already in the new set;
    // falls back to anything not in the new set when the pool is too small.
    function pick(taken, avoid) {
      let candidates = pool.map((_, i) => i).filter((i) => !taken.has(i) && !avoid.has(i));
      if (!candidates.length) candidates = pool.map((_, i) => i).filter((i) => !taken.has(i));
      if (!candidates.length) candidates = pool.map((_, i) => i);
      const min = Math.min(...candidates.map((i) => usage.get(i) || 0));
      const tied = candidates.filter((i) => (usage.get(i) || 0) === min);
      const id = tied[Math.floor(Math.random() * tied.length)];
      usage.set(id, (usage.get(id) || 0) + 1);
      taken.add(id);
      return id;
    }

    function newSet() {
      const taken = new Set();
      const avoid = new Set(ids);
      return cells.map(() => pick(taken, avoid));
    }

    function buildMark(id) {
      const mark = document.createElement("div");
      mark.className = "ls_cell_mark";
      mark.innerHTML = pool[id].innerHTML;
      return mark;
    }

    function place() {
      cells.forEach((cell, i) => { cell.innerHTML = ""; cell.appendChild(buildMark(ids[i])); });
    }

    function turnCell(cell, id) {
      cell.querySelectorAll(".ls_cell_mark.is-outgoing").forEach((el) => el.remove());
      const outgoing = cell.querySelector(".ls_cell_mark");
      const incoming = buildMark(id);
      cell.insertBefore(incoming, cell.firstChild);

      const dur = reduced.matches ? 0 : duration;
      const b = reduced.matches ? 0 : blur;
      gsap.set(incoming, { opacity: 0, filter: `blur(${b}px)`, [prop]: -sign * TRAVEL });

      const tl = gsap.timeline({
        onComplete() {
          if (outgoing) outgoing.remove();
          gsap.set(incoming, { clearProps: "filter,transform,opacity" });
        },
      });
      if (outgoing) {
        outgoing.classList.add("is-outgoing");
        tl.to(outgoing, { opacity: 0, filter: `blur(${b}px)`, [prop]: sign * TRAVEL, duration: dur * OUT_FRACTION, ease: "lsInOut" }, 0);
      }
      tl.to(incoming, { opacity: 1, filter: "blur(0px)", [prop]: 0, duration: dur, ease: "lsInOut" }, dur * IN_OFFSET);
      return tl;
    }

    function step() {
      if (passTl) return;
      const next = newSet();
      passTl = gsap.timeline({ onComplete() { passTl = null; } });
      shuffle(cells.map((_, i) => i)).forEach((slot, n) => {
        passTl.add(turnCell(cells[slot], next[slot]), n * stagger);
      });
      ids = next;
    }

    function start() { if (!timer && inView && !document.hidden) timer = setInterval(step, interval); }
    function stop() { clearInterval(timer); timer = null; }

    // first set
    cells = visibleCells();
    ids = newSet();
    place();

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? start() : stop();
    }).observe(root);

    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    // crossing the phone breakpoint changes how many cells show: rebuild in place, no motion
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const next = visibleCells();
        if (next.length === cells.length) return;
        if (passTl) { passTl.progress(1); passTl = null; }
        cells = next;
        const taken = new Set();
        ids = ids.slice(0, cells.length);
        ids.forEach((id) => taken.add(id));
        while (ids.length < cells.length) ids.push(pick(taken, new Set()));
        place();
      }, 150);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (typeof gsap === "undefined") return;
    if (window.CustomEase) {
      gsap.registerPlugin(CustomEase);
      CustomEase.create("lsInOut", "M0,0 C0.7,0 0.16,1 1,1");
    } else {
      gsap.registerEase("lsInOut", gsap.parseEase("power3.inOut"));
    }
    document.querySelectorAll('[data-anm-logo-shuffle=""]').forEach(init);
  });
})();
