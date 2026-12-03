/* Card Transition (Annnimate) — v04 page changes. Load in <head> as a classic script (not
   defer/async), after css/card-transition.css, so an arriving page is covered before its
   first paint. The engine below is the resource's script unchanged; the v04 addition is at
   the very end (links to the page you are on do nothing instead of reloading it). */
(function () {
  'use strict';

  const COVER_TYPE = 'crdtr-cover';
  const REVEAL_TYPE = 'crdtr-reveal';
  const COVERED_ATTR = 'data-anm-crdtr-covered';
  const COVERED_KEY = 'anm-crdtr-covered';
  const RUNNING_ATTR = 'data-anm-crdtr-running';
  const EVENT_NAME = 'anm:page-transition';
  const PSEUDO = /^::view-transition-(old|new)\(([^)]+)\)$/;

  const root = document.documentElement;

  function announce(phase) {
    document.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { phase: phase } }));
  }

  // Titles rise only when GSAP and SplitText are on the page (CustomEase is optional); without them they just show.
  function titleTools() {
    const gsap = window.gsap;
    return gsap && window.SplitText ? { gsap: gsap, SplitText: window.SplitText, CustomEase: window.CustomEase } : null;
  }

  const ENTER_AT = 0.4;
  const TITLE_ATTR = 'data-anm-crdtr-title';
  const TITLE_WORD_CLASS = 'crdtr_title_word';
  const TITLE_RISE = 0.8;
  const TITLE_STAGGER = 0.02;
  let titles = null;
  let titleEase = null;

  // SplitText splits copies: it rewrites the text nodes it splits, and React and
  // Vue keep writing to the nodes they own, so the originals sit out the rise
  // untouched and go back in afterwards.
  function clearTitles() {
    if (!titles) return;
    if (titles.tween) titles.tween.kill();
    titles.splits.forEach((entry) => {
      entry.split.revert();
      entry.title.replaceChildren(...entry.nodes);
    });
    titles = null;
  }

  // Splits the titles on the incoming page and parks every char below its word.
  function prepareTitles() {
    clearTitles();
    const tools = titleTools();
    if (!tools) return;
    const splits = [];
    document.querySelectorAll('[' + TITLE_ATTR + ']').forEach((title) => {
      if (title.closest('[hidden]')) return;
      const nodes = Array.from(title.childNodes);
      title.replaceChildren(...nodes.map((node) => node.cloneNode(true)));
      splits.push({ title: title, nodes: nodes, split: tools.SplitText.create(title, { type: 'words,chars', mask: 'words', wordsClass: TITLE_WORD_CLASS }) });
    });
    if (!splits.length) return;
    const chars = splits.flatMap((entry) => entry.split.chars);
    // A rise only needs the vertical clip; the horizontal one cuts glyphs at negative tracking.
    tools.gsap.set(splits.flatMap((entry) => entry.split.masks), { overflowX: 'visible', overflowY: 'clip' });
    tools.gsap.set(chars, { yPercent: 110, y: 0, force3D: true });
    titles = { splits: splits, chars: chars, tween: null };
  }

  function riseTitles() {
    const tools = titleTools();
    if (!tools || !titles || titles.tween) return;
    if (!titleEase) titleEase = tools.CustomEase ? tools.CustomEase.create('annnimate', 'M0,0 C0.3,0.9 0.1,1 1,1') : 'expo.out';
    const current = titles;
    current.tween = tools.gsap.to(current.chars, {
      yPercent: 0,
      y: 0,
      duration: TITLE_RISE,
      ease: titleEase,
      stagger: TITLE_STAGGER,
      onComplete: () => {
        if (titles === current) clearTitles();
      },
    });
  }

  // A page swapped in from hidden has images the browser has not decoded yet;
  // revealed before they are, it shows without them for a few frames and they
  // pop in. Waits for the ones on screen, at most DECODE_WAIT_MS.
  const DECODE_WAIT_MS = 500;

  function imagesReady() {
    const decoding = Array.from(document.images).filter((img) => {
      if (img.closest('[hidden]')) return false;
      const rect = img.getBoundingClientRect();
      return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    }).map((img) => img.decode().catch(() => {}));
    if (!decoding.length) return Promise.resolve();
    return Promise.race([Promise.all(decoding), new Promise((done) => setTimeout(done, DECODE_WAIT_MS))]);
  }

  // The part of the transition that runs longest, so a style's own delays count.
  function longestPart() {
    let longest = null;
    let end = 0;
    document.getAnimations().forEach((animation) => {
      const pseudo = animation.effect && animation.effect.pseudoElement;
      if (!pseudo || !PSEUDO.test(pseudo)) return;
      const timing = animation.effect.getComputedTiming();
      if (Number.isFinite(timing.endTime) && timing.endTime > end) {
        end = timing.endTime;
        longest = animation;
      }
    });
    return longest ? { animation: longest, end: end } : null;
  }

  // Runs the enter phase once enterAt of the transition has played, or when it
  // ends, whichever comes first.
  function scheduleEnter(transition, enterAt) {
    let entered = false;
    function enter() {
      if (entered) return;
      entered = true;
      riseTitles();
      announce('enter');
    }
    transition.finished.catch(() => {}).then(enter);
    transition.ready.then(() => {
      const part = longestPart();
      if (!part) return enter();
      const at = part.end * Math.max(0, Math.min(1, enterAt));
      (function wait() {
        if (entered) return;
        if ((part.animation.currentTime || 0) >= at) enter();
        else requestAnimationFrame(wait);
      })();
    }, enter);
  }

  // options.enterAt is read at every reveal, so a framework prop can change it.
  function createEngine(options) {
    const settings = options || {};
    let phase = 'idle';
    let active = null;
    // Set while release() waits for images, so a second call does not reveal twice.
    let releasing = false;
    let target = null;
    let waiters = [];
    // The page on screen, or the one being revealed.
    let shown = null;
    let queued = false;
    function html() {
      return document.documentElement;
    }

    function enabled() {
      return !!document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function begin() {
      if (html().hasAttribute(RUNNING_ATTR)) return;
      html().setAttribute(RUNNING_ATTR, '');
      announce('start');
    }

    function end() {
      phase = 'idle';
      active = null;
      html().removeAttribute(RUNNING_ATTR);
      html().removeAttribute(COVERED_ATTR);
      announce('end');
    }

    function run(types, update, onDone) {
      const transition = document.startViewTransition(update);
      if (transition.types) types.forEach((type) => transition.types.add(type));
      active = transition;
      transition.ready.catch(() => {});
      transition.finished.catch(() => {}).then(() => {
        if (active === transition) onDone();
      });
      return transition;
    }

    function enterAt() {
      return Number.isFinite(settings.enterAt) ? settings.enterAt : ENTER_AT;
    }

    function resolveWaiters() {
      const list = waiters;
      waiters = [];
      list.forEach((resolve) => resolve(target));
    }

    function covered() {
      phase = 'covered';
      active = null;
      resolveWaiters();
    }

    function cover() {
      phase = 'covering';
      begin();
      run([COVER_TYPE], () => {
        html().setAttribute(COVERED_ATTR, '');
      }, covered);
    }

    // The reveal plays out; a request that arrived during it covers next.
    function revealed() {
      end();
      if (!queued) return;
      queued = false;
      cover();
    }

    function request(next) {
      if (!enabled()) return Promise.resolve(next);
      // Back to the page being revealed: drop whatever was waiting, nothing to cover.
      if (phase === 'revealing' && next === shown) {
        target = next;
        queued = false;
        resolveWaiters();
        return Promise.resolve(next);
      }
      const promise = new Promise((resolve) => waiters.push(resolve));
      target = next;
      if (phase === 'idle') cover();
      else if (phase === 'covered') resolveWaiters();
      else if (phase === 'revealing') queued = true;
      return promise;
    }

    function release() {
      if (phase !== 'covered' || releasing) return;
      releasing = true;
      imagesReady().then(() => {
        releasing = false;
        if (phase !== 'covered') return;
        phase = 'revealing';
        shown = target;
        prepareTitles();
        announce('swap');
        const transition = run([REVEAL_TYPE], () => {
          html().removeAttribute(COVERED_ATTR);
        }, revealed);
        scheduleEnter(transition, enterAt());
      });
    }

    // A page that arrived covered (multi-page sites) only needs its reveal.
    function resume() {
      if (!enabled()) {
        html().removeAttribute(COVERED_ATTR);
        return;
      }
      begin();
      phase = 'covered';
      release();
    }

    // Decoding the hidden pages' images once the page is idle takes that off the first transition.
    if (typeof window !== 'undefined') {
      (window.requestIdleCallback || setTimeout)(() => {
        document.querySelectorAll('[hidden] img').forEach((img) => img.decode().catch(() => {}));
      });
    }

    return {
      request: request,
      release: release,
      resume: resume,
      isIdle: () => phase === 'idle',
    };
  }

  // Multi-page sites: a same-site link covers this page, the browser loads the
  // next one with the cover already up, and the script there reveals it. The
  // script must load in <head> as a classic script, so the cover is up before
  // the first paint.
  function isPlainNavigation(event, link) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (!link || !link.href || link.target && link.target !== '_self' || link.hasAttribute('download')) return false;
    if (link.hasAttribute('data-anm-crdtr-skip')) return false;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return false;
    return !(url.pathname === location.pathname && url.search === location.search);
  }

  try {
    if (sessionStorage.getItem(COVERED_KEY)) {
      root.setAttribute(COVERED_ATTR, '');
    }
    sessionStorage.removeItem(COVERED_KEY);
  } catch (error) {}

  function initMultiPage(enterAt) {
    const engine = createEngine({ enterAt: enterAt });
    let leaving = null;

    document.addEventListener('click', (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!isPlainNavigation(event, link)) return;
      // No transition to run: let the browser navigate as usual.
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();
      engine.request(link.href, false).then((url) => {
        if (url === leaving) return;
        leaving = url;
        try {
          sessionStorage.setItem(COVERED_KEY, '1');
        } catch (error) {}
        location.assign(url);
      });
    });

    if (root.hasAttribute(COVERED_ATTR)) engine.resume();
    // Back to a page that was left covered: the browser restores it as it was, so uncover it.
    window.addEventListener('pageshow', (event) => {
      if (event.persisted && root.hasAttribute(COVERED_ATTR)) {
        leaving = null;
        engine.resume();
      }
    });
    return engine;
  }

  function initCardTransition(container) {
    // --- 1. Selectors ---
    const pages = Array.from(container.querySelectorAll('[data-anm-crdtr-page]'));
    const links = container.querySelectorAll('[data-anm-crdtr-link]');
    const cover = container.querySelector('[data-anm-crdtr-cover]');

    if (!cover) return null;

    // --- 2. Config ---
    const duration = parseFloat(container.dataset.anmDuration || '0.7');
    const color = container.dataset.anmColor || '';
    const enterAt = parseFloat(container.dataset.anmEnterAt || String(ENTER_AT));

    // --- 4. State ---
    // currentIndex is the page last asked for; shownIndex the page in the DOM.
    let currentIndex = Math.max(0, pages.findIndex((page) => !page.hidden));
    let shownIndex = currentIndex;
    let engine = null;

    // --- 5. Helpers ---
    function resolveIndex(target) {
      if (typeof target === 'number') return (target + pages.length) % pages.length;
      const name = String(target).replace(/^#/, '');
      return pages.findIndex((page) => page.dataset.anmCrdtrPage === name);
    }

    // The bar answers the click at once; the page follows under the transition.
    function markLinks(index) {
      links.forEach((link) => {
        const isCurrent = resolveIndex(link.getAttribute('href') || '') === index;
        if (isCurrent) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    }

    function showPage(index) {
      pages.forEach((page, i) => { page.hidden = i !== index; });
      markLinks(index);
      shownIndex = index;
      window.scrollTo(0, 0);
      if (document.hasFocus() && container.contains(document.activeElement) && document.activeElement.tagName === 'A') {
        pages[index].focus({ preventScroll: true });
      }
    }

    // --- 6. Animation routines ---
    function go(target) {
      const index = resolveIndex(target);
      if (index < 0 || !engine) return;
      if (engine.isIdle() && index === shownIndex) return;
      // Claimed now, so a second press counts from the page this one is heading to.
      currentIndex = index;
      markLinks(index);
      engine.request(index).then((next) => {
        if (next !== shownIndex) showPage(next);
        engine.release();
      });
    }

    function onLinkClick(event) {
      event.preventDefault();
      go(event.currentTarget.getAttribute('href') || '');
    }

    // --- 7. Event listeners ---
    links.forEach((link) => link.addEventListener('click', onLinkClick));

    // --- 8. Initial DOM state ---
    root.style.setProperty('--crdtr-duration', duration + 's');
    if (color) root.style.setProperty('--crdtr-cover', color);
    // Several pages in one document is a single-page site; otherwise links load real pages.
    engine = pages.length > 1 ? createEngine({ enterAt: enterAt }) : initMultiPage(enterAt);

    // --- 10. Public API ---
    return {
      go: go,
      next: () => go(currentIndex + 1),
      prev: () => go(currentIndex - 1),
    };
  }

  function boot() {
    const instances = [];
    document.querySelectorAll('[data-anm-card-transition]').forEach((el) => {
      const api = initCardTransition(el);
      if (api) instances.push(api);
    });
    window.Anm = window.Anm || {};
    window.Anm.CardTransition = {
      go: (target) => instances.forEach((i) => i.go(target)),
      next: () => instances.forEach((i) => i.next()),
      prev: () => instances.forEach((i) => i.prev()),
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // v04: a nav link to the page you are already on does nothing (no reload, no transition).
  // Registered in the capture phase, so it runs before the transition's own click handler.
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[aria-current="page"]') : null;
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname) event.preventDefault();
  }, true);
})();
