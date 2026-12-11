/* Text pages: blocks rise in on load; images open like the case-study images. */
document.addEventListener("DOMContentLoaded", () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Image reveal (same as case-modal.js): clip opens from the centre while the image
  // settles from 1.35 to 1, driven by how far the image has come into the window,
  // eased towards that target every frame.
  const REVEAL_DIST = 0.6;
  const reveals = [...document.querySelectorAll("[data-reveal]")].map((el) => ({ el, img: el.querySelector("img"), p: 0, target: 0 }));
  if (reveals.length) {
    const apply = (r) => {
      r.el.style.setProperty("--inset", ((1 - r.p) * 50).toFixed(3));
      r.img.style.transform = `scale(${(1.35 - 0.35 * r.p).toFixed(4)})`;
    };
    const measure = () => {
      const h = window.innerHeight;
      for (const r of reveals) {
        const top = r.el.getBoundingClientRect().top;
        r.target = Math.min(1, Math.max(0, (h - top) / (h * REVEAL_DIST)));
      }
    };
    reveals.forEach(apply);
    setTimeout(() => {               // let the text start first, then open
      measure();
      window.addEventListener("scroll", measure, { passive: true });
      window.addEventListener("resize", measure);
    }, 250);
    gsap.ticker.add(() => {
      for (const r of reveals) {
        if (Math.abs(r.target - r.p) < 0.0005) { if (r.p !== r.target) { r.p = r.target; apply(r); } continue; }
        r.p += (r.target - r.p) * 0.09;
        apply(r);
      }
    });
  }
  gsap.from("[data-in]", { y: 40, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, delay: 0.1 });

  // Headline (About): same line reveal as the top of a case study — every line rises out of
  // its own mask (yPercent 110 → 0, 1.1s expo.out, 0.06s stagger).
  // The name starts bold and slanted, then slides along the variable weight axis and
  // straightens until it matches the rest of the headline.
  const headline = document.querySelector("[data-split-in]");
  if (headline && window.SplitText) {
    gsap.registerPlugin(SplitText);
    gsap.set(headline, { autoAlpha: 0 });
    document.fonts.ready.then(() => {
      const name = headline.querySelector("[data-name]");
      const endWeight = name ? getComputedStyle(name).fontWeight : null;   // same as the surrounding text
      // Split with the FINAL (regular) name, so the lines match the layout the text falls back to
      // when the split is reverted. Splitting with the wider bold name broke the lines differently,
      // and the text jumped to a new line break at the end of the animation.
      const split = SplitText.create(headline, { type: "lines", mask: "lines", linesClass: "split-line" });
      // the bold start state may be a little wider than its line: let it overhang sideways, clip only top/bottom
      headline.querySelectorAll(".split-line").forEach((l) => { if (l.parentElement !== headline) l.parentElement.style.overflow = "visible clip"; });
      gsap.set(headline, { autoAlpha: 1 });

      const tl = gsap.timeline({
        delay: 0.1,
        // hand the text back to normal layout so it reflows on resize
        onComplete() { split.revert(); const n = headline.querySelector("[data-name]"); n && gsap.set(n, { clearProps: "all" }); }
      });
      tl.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 }, 0);
      const liveName = headline.querySelector("[data-name]");
      if (liveName) tl.fromTo(liveName, { fontWeight: 800, skewX: -10 }, { fontWeight: endWeight, skewX: 0, duration: 1.6, ease: "expo.inOut" }, 0.6);
    });
  }
});
