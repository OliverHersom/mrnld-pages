/* Scroll Mesh Bend — a field of photos on three depth layers.
   Each photo is a subdivided plane; scroll velocity bends it like fabric,
   near layers bend more and travel faster (real parallax from the perspective camera).
   When scrolling stops the velocity decays and the planes settle flat. */

(function () {
  const CAM_DIST = 10;
  const SEGMENTS = 24;
  const MAX_FIELD_W = 2000; // px — the photo field never gets wider than this
  const BEND_STRENGTH = 0.4; // how much photos bend with scroll speed (was 1.1)

  const VERT = /* glsl */ `
    uniform float uBend;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position;
      float sx = sin(uv.x * 3.14159265);
      float sy = sin(uv.y * 3.14159265);
      // middle of the photo leads, edges drag behind
      p.y += sx * uBend * 0.45;
      // the cloth billows along its height
      p.z += sx * sy * uBend * 0.8;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `;

  const FRAG = /* glsl */ `
    uniform sampler2D uTex;
    uniform vec2 uImg;
    uniform vec2 uPlane;
    uniform float uHover;
    uniform float uDim;
    uniform float uAlpha;
    uniform float uShift;
    varying vec2 vUv;
    void main() {
      float rp = uPlane.x / uPlane.y;
      float ri = uImg.x / uImg.y;
      vec2 sc = rp > ri ? vec2(1.0, ri / rp) : vec2(rp / ri, 1.0);
      vec2 uv = (vUv - 0.5) * sc * (1.0 - 0.07 * uHover) + 0.5;
      float s = uShift * 0.01;
      vec3 col;
      col.r = texture2D(uTex, uv + vec2(0.0, s)).r;
      col.g = texture2D(uTex, uv).g;
      col.b = texture2D(uTex, uv - vec2(0.0, s)).b;
      gl_FragColor = vec4(col * uDim, uAlpha);
    }
  `;

  // z, base width (fraction of viewport), brightness, bend strength
  const LAYERS = [
    { z: -3.2, w: 0.17, dim: 0.78, bend: 0.55 },
    { z: 0, w: 0.22, dim: 0.94, bend: 1.0 },
    { z: 2.4, w: 0.26, dim: 1.0, bend: 1.6 }
  ];
  const PATTERN = [1, 2, 0, 1, 0, 2, 0, 1, 2, 0, 1, 2];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initMeshField({ mount, section, tiles, onSelect, onHover }) {
    const THREE = window.THREE;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = CAM_DIST;

    const loader = new THREE.TextureLoader();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);

    const items = tiles.map((tile) => {
      const uniforms = {
        uTex: { value: null },
        uImg: { value: new THREE.Vector2(1, 1) },
        uPlane: { value: new THREE.Vector2(1, 1) },
        uBend: { value: 0 },
        uHover: { value: 0 },
        uDim: { value: 1 },
        uAlpha: { value: 0 },
        uShift: { value: 0 }
      };
      const material = new THREE.ShaderMaterial({
        uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, SEGMENTS, SEGMENTS), material);
      mesh.visible = false;
      scene.add(mesh);
      const item = { tile, mesh, uniforms, layer: LAYERS[1], hover: 0, focus: 1, loaded: false, hWorld: 1 };
      mesh.userData.item = item;
      loader.load(tile.tex, (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        uniforms.uTex.value = tex;
        uniforms.uImg.value.set(tex.image.width, tex.image.height);
        item.loaded = true;
        mesh.visible = true;
      });
      return item;
    });

    let W = 0, H = 0, worldPerPx = 0, sectionTop = 0;
    let current = 0, velocity = 0, camX = 0, mouseX = 0;
    let fieldAlpha = 0, enabled = true, pointerInside = false, hovered = null;
    const focusTarget = { id: null };

    function layout() {
      W = window.innerWidth;
      H = window.innerHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
      worldPerPx = (2 * CAM_DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H;

      const mobile = W < 768;
      const lanes = mobile ? [0.28, 0.72, 0.5, 0.3, 0.7] : [0.2, 0.62, 0.84, 0.38, 0.14, 0.7, 0.5];
      const rand = rng(11);
      // the field is at most MAX_FIELD_W wide and centred in the viewport
      const FW = Math.min(W, MAX_FIELD_W);
      const offX = (W - FW) / 2;
      const pad = FW * 0.04;
      const gap = mobile ? 12 : 24;
      let py = H * 0.7;
      const placed = [];

      // on-screen rect of a tile when the field coordinate `s` is at the viewport centre
      const rectAt = (t, s) => {
        const cy = H / 2 + (t.py - s) * t.f;
        return { l: t.cx - t.sw / 2, r: t.cx + t.sw / 2, t: cy - t.sh / 2, b: cy + t.sh / 2 };
      };
      const hits = (a, b) => a.l < b.r + gap && a.r + gap > b.l && a.t < b.b + gap && a.b + gap > b.t;
      const collides = (cand) => {
        for (let k = 0; k <= 8; k++) {
          const s = cand.py - H + (k / 8) * 2 * H; // sample the whole time both could be on screen
          const a = rectAt(cand, s);
          if (a.b < 0 || a.t > H) continue;
          for (const p of placed) {
            const b = rectAt(p, s);
            if (b.b < 0 || b.t > H) continue;
            if (hits(a, b)) return true;
          }
        }
        return false;
      };

      items.forEach((it, i) => {
        const L = LAYERS[PATTERN[i % PATTERN.length]];
        it.layer = L;
        const f = CAM_DIST / (CAM_DIST - L.z); // on-screen scale of this layer
        const aspect = clamp(it.tile.aspect || 1.4, 0.8, 1.8);
        const wpx = FW * (mobile ? L.w * 2.4 : L.w) * (0.9 + rand() * 0.3);
        const hpx = wpx / aspect;
        const sw = wpx * f;
        const sh = hpx * f;
        const jitter = (rand() - 0.5) * FW * 0.06;

        // try the preferred lane first, then the others; if none fits, move further down
        const laneOrder = lanes.map((_, k) => lanes[(i + k) % lanes.length]);
        let cx = 0, found = false;
        for (let tries = 0; tries < 60 && !found; tries++) {
          for (const lane of laneOrder) {
            cx = clamp(offX + lane * FW + jitter, offX + sw / 2 + pad, offX + FW - sw / 2 - pad);
            if (!collides({ cx, py, f, sw, sh })) { found = true; break; }
          }
          if (!found) py += H * 0.04;
        }
        placed.push({ cx, py, f, sw, sh });

        const wW = wpx * worldPerPx;
        const hW = hpx * worldPerPx;
        it.hWorld = hW;
        it.mesh.geometry.dispose();
        it.mesh.geometry = new THREE.PlaneGeometry(wW, hW, SEGMENTS, SEGMENTS);
        it.uniforms.uPlane.value.set(wW, hW);
        it.mesh.position.set(
          (cx - W / 2) * worldPerPx * (CAM_DIST - L.z) / CAM_DIST,
          -py * worldPerPx,
          L.z
        );
        it.py = py;
        py += hpx * f * 0.36 + H * (mobile ? 0.18 : 0.08);
      });

      // section height so the last photo can scroll to centre and out
      section.style.height = Math.round(py + H * 0.45) + "px";
      sectionTop = section.getBoundingClientRect().top + window.scrollY;
    }

    function targetScroll() {
      // field coordinate that sits at the vertical centre of the viewport
      return window.scrollY - sectionTop + H / 2;
    }

    function pickAt() {
      if (!enabled || !pointerInside || fieldAlpha < 0.3) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(items.filter((i) => i.loaded).map((i) => i.mesh), false);
      if (!hits.length) return null;
      // nearest layer wins
      hits.sort((a, b) => b.object.position.z - a.object.position.z || a.distance - b.distance);
      return hits[0].object.userData.item;
    }

    function onPointerMove(e) {
      pointer.x = (e.clientX / W) * 2 - 1;
      pointer.y = -(e.clientY / H) * 2 + 1;
      mouseX = pointer.x;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const r = section.getBoundingClientRect();
      pointerInside = !!el && e.clientY >= r.top && e.clientY <= r.bottom &&
        !el.closest("a, button, .willem-header, .site-footer, [data-drawer]");
    }

    function onClick(e) {
      if (!enabled) return;
      onPointerMove(e); // taps have no prior pointermove
      const hit = pickAt();
      if (hit && !e.target.closest("a, button, [data-drawer]")) onSelect(hit.tile.project, hit.tile);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("resize", () => { layout(); current = targetScroll(); });

    layout();
    current = targetScroll();

    function tick() {
      const target = targetScroll();
      current = reduceMotion ? target : lerp(current, target, 0.09);
      const lag = target - current;
      velocity = lerp(velocity, reduceMotion ? 0 : clamp(lag / H, -0.7, 0.7), 0.12);

      camX = lerp(camX, mouseX * 0.35, 0.05);
      camera.position.x = camX;
      camera.position.y = -current * worldPerPx;

      const nextHover = pickAt();
      if (nextHover !== hovered) {
        hovered = nextHover;
        document.body.classList.toggle("is--mesh-hover", !!hovered);
        onHover(hovered ? hovered.tile : null);
      }
      const focusId = hovered ? hovered.tile.project : focusTarget.id;

      for (const it of items) {
        const u = it.uniforms;
        it.hover = lerp(it.hover, hovered === it ? 1 : 0, 0.1);
        it.focus = lerp(it.focus, focusId && it.tile.project !== focusId ? 0.38 : 1, 0.08);
        u.uBend.value = velocity * it.layer.bend * it.hWorld * BEND_STRENGTH;
        u.uShift.value = velocity * it.layer.bend * 0.5;
        u.uHover.value = it.hover;
        u.uDim.value = it.layer.dim * it.focus * (1 + it.hover * 0.06);
        u.uAlpha.value = lerp(u.uAlpha.value, it.loaded ? fieldAlpha : 0, 0.08);
      }

      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    return {
      show(duration = 1.6) {
        if (window.gsap) gsap.to({ v: fieldAlpha }, { v: 1, duration, ease: "power2.out", onUpdate() { fieldAlpha = this.targets()[0].v; } });
        else fieldAlpha = 1;
      },
      setEnabled(v) {
        enabled = v;
        if (!v && hovered) { hovered = null; document.body.classList.remove("is--mesh-hover"); onHover(null); }
      },
      focusProject(id) { focusTarget.id = id; },
      relayout() { layout(); }
    };
  }

  window.initMeshField = initMeshField;
})();
