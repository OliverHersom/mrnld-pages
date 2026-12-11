/* Menu — bottom "Menu" pill that morphs into a dark preview panel.
   - Closed: a pill at the bottom centre with a rolling "Menu / Close" label and a
     dot-grid / × icon.   - Open: the pill itself (the surface) grows into the panel — its real width,
     height and radius animate; the panel inside is a fixed-size box it uncovers.
     The page dims, link letters cascade in.
   - Hover a link: its letters roll and it lights up.
   - Close: the links lift away, then the pill shrinks back.
   Built in vanilla JS + GSAP from the descriptions of annnimate's
   "Morphing Pill Menu" (button) and "Preview Menu" (open layout). */

(function () {
  // Site pages. `page` is the file the link goes to; the current page is marked.
  const LINKS = [
    { id: "work",    label: "Work",    page: "index.html" },
    { id: "about",   label: "About",   page: "about.html" },
    { id: "contact", label: "Contact", page: "contact.html" }
  ];
  const currentPage = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const isCurrent = (l) => l.page === currentPage || (l.page === "index.html" && currentPage === "");

  const chars = (s) => [...s].map((c) => c === " "
    ? `<span class="mnav__ch is--space" aria-hidden="true"></span>`
    : `<span class="mnav__ch" aria-hidden="true"><span class="mnav__ch-in" data-c="${c}">${c}</span></span>`).join("");

  function markup() {
    return `
      <div class="mnav__dim" data-mnav-dim></div>
      <div class="mnav__surface" data-mnav-surface>
        <div class="mnav__panel" id="mnav-panel" data-mnav-panel aria-hidden="true">
          <nav class="mnav__links" aria-label="Main">
            ${LINKS.map((l) => `
              <a href="${l.page}" class="mnav__link" data-mnav-link="${l.id}" aria-label="${l.label}"${isCurrent(l) ? ' aria-current="page"' : ""}>
                <span class="mnav__label">${chars(l.label)}</span>
              </a>`).join("")}
          </nav>

          <div class="mnav__foot" data-mnav-fade><!-- TODO: point to privacy.html / imprint.html once the legal texts exist --><a href="#">Privacy</a><a href="#">Imprint</a></div>
        </div>

        <button type="button" class="mnav__toggle" data-mnav-toggle aria-expanded="false" aria-controls="mnav-panel">
          <span class="mnav__roller"><span class="mnav__roller-in" data-mnav-roller><span>Menu</span><span>Close</span></span></span>
          <span class="mnav__icon"><span class="mnav__icon-in" data-mnav-icon>
            <span><span class="mnav__dots"><i></i><i></i><i></i><i></i></span></span>
            <span><svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.6"/></svg></span>
          </span></span>
        </button>
      </div>`;
  }

  function initMenu() {
    const root = document.createElement("div");
    root.className = "mnav";
    root.setAttribute("data-mnav", "");
    root.innerHTML = markup();
    document.body.appendChild(root);

    const $ = (s) => root.querySelector(s);
    const $$ = (s) => [...root.querySelectorAll(s)];
    const surface = $("[data-mnav-surface]");
    const panel = $("[data-mnav-panel]");
    const toggle = $("[data-mnav-toggle]");
    const dim = $("[data-mnav-dim]");
    const roller = $("[data-mnav-roller]");
    const icon = $("[data-mnav-icon]");
    const fades = $$("[data-mnav-fade]");
    const links = $$("[data-mnav-link]");
    const linkChars = links.map((l) => [...l.querySelectorAll(".mnav__ch-in")]);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let isOpen = false;
    let tl = null;
    let active = 0;
    const linkReady = links.map(() => false); // per-link hover gate (no global lock)

    /* ---------- sizes ---------- */
    const closed = () => ({ width: toggle.offsetWidth, height: toggle.offsetHeight, borderRadius: toggle.offsetHeight / 2 });
    function openSize() {
      const small = window.innerWidth <= 700;
      // a slim centred column: links above a row of Privacy · Close · Imprint
      const w = Math.min(360, window.innerWidth - (small ? 16 : 32));
      const bottom = parseFloat(getComputedStyle(surface).bottom) || 20;
      // height hugs the content, capped by the viewport
      panel.style.setProperty("--open-w", `${w}px`);
      panel.style.setProperty("--open-h", "auto");
      const natural = panel.offsetHeight;
      const h = Math.min(natural, window.innerHeight - bottom - (small ? 8 : 16));
      return { width: w, height: h, borderRadius: small ? 18 : 22 };
    }
    function applyPanelSize() {
      const s = openSize();
      panel.style.setProperty("--open-h", `${s.height}px`);
      return s;
    }
    function park() {
      applyPanelSize();
      gsap.set(surface, closed());
    }

    /* ---------- parked state ---------- */
    // GSAP owns the centring (a CSS translate would be read as fixed px and drift as the pill grows)
    gsap.set(surface, { x: 0, xPercent: -50 });
    park();
    linkChars.forEach((c) => gsap.set(c, { yPercent: 100 }));
    gsap.set(fades, { opacity: 0, y: 12 });

    /* ---------- pill appears once the intro is done ---------- */
    function showPill() {
      gsap.set(surface, { visibility: "visible" });
      gsap.fromTo(surface, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: "expo.out" });
    }
    // Arriving from another page of the site (page transition): the pill was already on
    // screen, so it is simply there — no fade or rise — and stays put through the transition.
    let fromSite = false;
    try { fromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
    if (fromSite) gsap.set(surface, { visibility: "visible", opacity: 1, y: 0 });
    else if (document.querySelector("[data-ma-loader]") && !document.documentElement.classList.contains("no-intro")) window.addEventListener("intro:done", showPill, { once: true });
    else showPill();

    /* ---------- pill slides away while the page footer is in view ---------- */
    // watch the columns, not the footer's top padding, and only once they reach the pill's height
    // (short pages like Contact show the footer edge right away — the pill should stay there)
    const footer = document.querySelector(".ft__cols") || document.querySelector(".ft");
    if (footer) {
      let hidden = false;
      const check = () => {
        if (isOpen) return;
        const hide = footer.getBoundingClientRect().top < window.innerHeight - 100;
        if (hide === hidden) return;
        hidden = hide;
        surface.style.pointerEvents = hide ? "none" : "";
        gsap.to(surface, hide
          ? { opacity: 0, y: 40, duration: 0.5, ease: "power2.in", overwrite: "auto" }
          : { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", overwrite: "auto" });
      };
      window.addEventListener("scroll", check, { passive: true });
      window.addEventListener("resize", check);
      check();
    }

    /* ---------- active link (lit up) ---------- */
    function setActive(i, instant) {
      if (i === active && !instant) return;
      active = i;
      links.forEach((l, k) => l.classList.toggle("is--active", k === i));
    }

    /* ---------- link hover: letter roll + highlight ---------- */
    function roll(i, up) {
      gsap.to(linkChars[i], { yPercent: up ? -100 : 0, duration: 0.55, ease: "power3.out", stagger: 0.014, overwrite: true });
    }
    links.forEach((l, i) => {
      l.addEventListener("mouseenter", () => { if (!linkReady[i]) return; roll(i, true); setActive(i); });
      l.addEventListener("mouseleave", () => { if (!linkReady[i]) return; roll(i, false); });
      l.addEventListener("focus", () => { if (isOpen) setActive(i); });
      l.addEventListener("click", (e) => {
        e.preventDefault();
        const link = LINKS[i];
        if (isCurrent(link)) { close(); return; }      // already here: just close
        close(() => { window.location.href = link.page; });
      });
    });

    /* ---------- open / close ---------- */
    function open() {
      if (isOpen) return;
      isOpen = true;
      root.classList.add("is--open");
      toggle.setAttribute("aria-expanded", "true");
      panel.setAttribute("aria-hidden", "false");
      setActive(0, true);
      const target = applyPanelSize();

      if (tl) tl.kill();
      tl = gsap.timeline();
      tl.set(dim, { visibility: "visible" }, 0)
        .to(dim, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0)
        .to(roller, { yPercent: -50, duration: 0.6, ease: "expo.out" }, 0)
        .to(icon, { yPercent: -50, duration: 0.6, ease: "expo.out" }, 0.04)
        .to(surface, { ...target, duration: 1.05, ease: "elastic.out(1, 0.9)" }, 0)
        .to(fades, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.04 }, 0.35);

      // letters cascade in; each link unlocks its hover when its own entrance lands
      links.forEach((l, i) => {
        linkReady[i] = false;
        tl.to(linkChars[i], {
          yPercent: 0, duration: 0.8, ease: "expo.out", stagger: 0.022,
          onComplete: () => { linkReady[i] = true; if (l.matches(":hover")) { roll(i, true); setActive(i); } }
        }, 0.32 + i * 0.07);
      });

      if (reduced) tl.progress(1);
      setTimeout(() => links[0].focus({ preventScroll: true }), reduced ? 0 : 400);
    }

    function close(after) {
      if (!isOpen) { after && after(); return; }
      isOpen = false;
      links.forEach((_, i) => { linkReady[i] = false; });
      toggle.setAttribute("aria-expanded", "false");
      panel.setAttribute("aria-hidden", "true");

      if (tl) tl.kill();
      tl = gsap.timeline({
        onComplete() {
          root.classList.remove("is--open");
          gsap.set(dim, { visibility: "hidden" });
          linkChars.forEach((c) => gsap.set(c, { yPercent: 100 }));
          after && after();
        }
      });
      // links lift away first, then the pill shrinks back
      tl.to(linkChars.flat(), { yPercent: -100, duration: 0.4, ease: "power2.in", stagger: 0.003 }, 0)
        .to(fades, { opacity: 0, y: -8, duration: 0.3, ease: "power2.in" }, 0)
        .to(roller, { yPercent: 0, duration: 0.6, ease: "expo.out" }, 0.1)
        .to(icon, { yPercent: 0, duration: 0.6, ease: "expo.out" }, 0.14)
        .to(surface, { ...closed(), duration: 0.75, ease: "expo.inOut" }, 0.2)
        .to(dim, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, 0.35);

      if (reduced) tl.progress(1);
      toggle.focus({ preventScroll: true });
    }

    toggle.addEventListener("click", () => (isOpen ? close() : open()));
    dim.addEventListener("click", () => close());

    document.addEventListener("keydown", (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") { // keep focus inside the menu
        const f = [...links, toggle];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    window.addEventListener("resize", () => {
      if (isOpen) gsap.set(surface, applyPanelSize());
      else park();
    });

    window.menu = { open, close, get isOpen() { return isOpen; } };
  }

  document.addEventListener("DOMContentLoaded", initMenu);
})();
