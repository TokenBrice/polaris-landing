/* ═══════════════════════════════════════════════════════════════
   POLARIS — landing behaviour

   One idea runs through every animation on this page: everything
   moves except the centre. The core never rotates, never drifts,
   never dims. That is the whole argument, made in motion.
   ═══════════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reducedMq.matches;
  reducedMq.addEventListener('change', (e) => {
    reduced = e.matches;
    // a mid-session switch to reduced must land everything immediately
    if (reduced) document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  });

  /* Compositor scroll timelines: where the browser has them, CSS drives the
     progress rail, hero recede and simple reveals, and the JS paths stand down. */
  const SDA = typeof CSS !== 'undefined' && !!CSS.supports && CSS.supports('animation-timeline: view()');

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const STAR = '242, 235, 219';

  /* ── The Polaris mark itself: four quadrants forming a diamond around a
        four-pointed star of negative space. Same geometry as the SVG in the
        page, drawn as a path so the core can glow and breathe on canvas. ── */
  const EMBLEM = [
    'M1.47723 14.5265C5.20639 14.5265 7.07101 14.5264 8.54182 15.1356C10.5029 15.948 12.061 17.5061 12.8733 19.4672C13.4825 20.938 13.4825 22.8026 13.4825 26.5317V27.0399C13.4825 27.478 13.4825 27.697 13.4092 27.8067C13.3115 27.9529 13.1352 28.0259 12.9627 27.9916C12.8333 27.9659 12.6784 27.811 12.3687 27.5013L0.507713 15.6403C0.197997 15.3306 0.0431393 15.1757 0.0173975 15.0463C-0.0169249 14.8738 0.0560741 14.6975 0.202355 14.5998C0.312066 14.5265 0.531068 14.5265 0.969074 14.5265H1.47723Z',
    'M15.6403 27.4923C15.3306 27.802 15.1757 27.9569 15.0463 27.9826C14.8738 28.0169 14.6975 27.9439 14.5998 27.7976C14.5265 27.6879 14.5265 27.4689 14.5265 27.0309V26.5318C14.5265 22.8027 14.5264 20.938 15.1356 19.4672C15.9479 17.5061 17.506 15.948 19.4671 15.1356C20.9379 14.5264 22.8025 14.5265 26.5317 14.5265H27.0309C27.4689 14.5265 27.6879 14.5265 27.7976 14.5998C27.9439 14.6975 28.0169 14.8738 27.9826 15.0463C27.9569 15.1757 27.802 15.3306 27.4923 15.6403L15.6403 27.4923Z',
    'M27.5013 12.3687C27.811 12.6784 27.9659 12.8333 27.9916 12.9627C28.0259 13.1352 27.9529 13.3115 27.8067 13.4092C27.697 13.4825 27.478 13.4825 27.0399 13.4825H26.5317C22.8025 13.4825 20.9379 13.4825 19.4671 12.8733C17.506 12.061 15.9479 10.5029 15.1356 8.54182C14.5264 7.07101 14.5265 5.2064 14.5265 1.47723V0.969074C14.5265 0.531068 14.5265 0.312066 14.5998 0.202355C14.6975 0.0560741 14.8738 -0.0169249 15.0463 0.0173975C15.1757 0.0431393 15.3306 0.197998 15.6403 0.507714L27.5013 12.3687Z',
    'M13.4825 1.47723C13.4825 5.20639 13.4825 7.07101 12.8733 8.54182C12.061 10.5029 10.5029 12.061 8.54182 12.8733C7.07101 13.4825 5.2064 13.4825 1.47723 13.4825H0.960053C0.522048 13.4825 0.303045 13.4825 0.193335 13.4092C0.0470538 13.3115 -0.0259451 13.1352 0.00837721 12.9627C0.034119 12.8333 0.188977 12.6784 0.498694 12.3687L12.3687 0.498694C12.6784 0.188977 12.8333 0.034119 12.9627 0.00837721C13.1352 -0.0259451 13.3115 0.0470538 13.4092 0.193335C13.4825 0.303045 13.4825 0.522048 13.4825 0.960053V1.47723Z',
  ];

  /* Bakes the scale into the path so shadowBlur stays in screen pixels.
     `r` is the half-width, i.e. centre to a diamond point. */
  function emblemPath(r) {
    const s = r / 14;
    const m = new DOMMatrix().scale(s, s).translate(-14, -14);
    const p = new Path2D();
    for (const d of EMBLEM) p.addPath(new Path2D(d), m);
    return p;
  }

  const CANVAS_AREA_BUDGET = 3000000;
  const dprWatchers = new Set();

  /* A browser can move between monitors without changing a canvas's CSS box,
     so ResizeObserver alone cannot keep its backing store honest. Resolution
     media queries do fire at that boundary; re-arm after every crossing
     because the old query describes the monitor we just left. */
  function armDprWatch() {
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener('change', () => {
      armDprWatch();
      for (const redraw of dprWatchers) redraw();
    }, { once: true });
  }
  armDprWatch();
  const onDprChange = (redraw) => dprWatchers.add(redraw);

  /* Sizes a canvas to its box in device pixels; returns CSS-pixel dims.
     Narrow screens cap density before large full-viewport canvases exhaust
     mobile tile memory; larger surfaces also observe an area budget. The
     backing store changes only when its device dimensions do, avoiding a
     clear-and-reallocate cycle on no-op ResizeObserver deliveries. */
  function fitCanvas(canvas) {
    const { width, height } = canvas.getBoundingClientRect();
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const mobileCap = Math.min(innerWidth, w) < 760 ? 1.25 : 2;
    const areaCap = Math.sqrt(CANVAS_AREA_BUDGET / (w * h));
    const dpr = Math.min(window.devicePixelRatio || 1, mobileCap, areaCap);
    const dw = Math.max(1, Math.round(w * dpr));
    const dh = Math.max(1, Math.round(h * dpr));
    const changed = canvas.width !== dw || canvas.height !== dh;
    if (changed) { canvas.width = dw; canvas.height = dh; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    return { ctx, w, h, dpr: canvas.width / w, changed };
  }

  /* Runs a draw loop only while its stage is visible and the page is active.
     Animated canvases use rAF; a cadence asks the same scheduler for sparse
     frames instead of scheduling 60 callbacks to discover that eleven out of
     twelve paints are identical. Time pauses offscreen in either mode. */
  function loop(canvas, draw, fps = 0) {
    let raf = 0, timer = 0, visible = false, pageVisible = !document.hidden;
    let last = 0, elapsed = 0, next = 0;
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
      raf = timer = 0;
      last = 0;
    };
    const schedule = () => {
      if (raf || timer || !visible || !pageVisible || reduced) return;
      if (!fps) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const delay = Math.max(0, next - performance.now());
      timer = setTimeout(() => {
        timer = 0;
        if (visible && pageVisible && !reduced) raf = requestAnimationFrame(frame);
      }, delay);
    };
    const frame = (now) => {
      raf = 0;
      if (last) elapsed += Math.min((now - last) / 1000, fps ? 1.5 / fps : 0.05);
      last = now;
      draw(elapsed);
      if (fps) next = now + 1000 / fps;
      schedule();
    };
    const start = () => {
      if (!visible || !pageVisible || reduced) return;
      schedule();
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
        else stop();
      }, { rootMargin: '120px' });
      io.observe(canvas);
    } else {
      // no observer, no gating — better an always-on loop than a blank scene
      visible = true;
      start();
    }
    document.addEventListener('visibilitychange', () => {
      pageVisible = !document.hidden;
      if (pageVisible) start();
      else stop();
    });
    /* a mid-session preference switch must actually stop the loop, not just
       flip a flag the next frame ignores — and restart it when switched back.
       The shared `reduced` is updated by the first-registered listener. */
    reducedMq.addEventListener('change', () => {
      if (reduced) {
        stop();
        requestAnimationFrame(() => draw(elapsed));   // settle on one still
      } else if (visible) {
        start();
      }
    });
    // deferred one frame: the hero's static still may create a GL context,
    // which has no business on the parse path
    if (reduced) requestAnimationFrame(() => draw(0));
    return start;
  }

  /* ═══════════════════════ HERO ═══════════════════════
     The sky wheels around the celestial pole and Polaris alone holds
     station. That is the headline, drawn literally: every star traces a
     circle about the mark, which never moves.

     Trails come from never clearing a persistent sky layer — each frame lays
     a near-transparent wash of the background over it, so old positions decay
     into arcs the way a long exposure records them. Temporary sky light and
     foreground bodies live on layers that ARE cleared, so they can resolve
     cleanly while the ambient long exposure keeps accumulating.        */
  function initHero() {
    let sky = document.getElementById('heroSky');
    const fore = document.getElementById('heroFore');
    if (!sky || !fore) return;

    const actions = document.querySelector('.hero__actions');
    let sctx, tctx, ectx, fctx, W, H, cx, cy, R, maxR, mark, corridor, spread;
    const trailLayer = document.createElement('canvas');
    const exposureLayer = document.createElement('canvas');
    let gsky = null, glTried = false;   // the WebGL2 sky, once granted
    const CAT = window.PolarisSky || null;   // the real star catalogue
    const stars = [];
    const exposureStars = [];  // bright subset used by the short long-exposure beat
    const falls = [];
    const rings = [];            // absorption ripples in the orbital plane
    let washTick = 0;
    let boot = 0;                // pre-roll steps still to consume
    let quality = 1;             // sheds stars under thermal or frame-time pressure
    let pressureQuality = 1, frameQuality = 1;
    let frameMean = 1 / 60, slowFor = 0, fastFor = 0;

    const SPIN = 0.038;          // rad/s — a full turn of the sky every ~2.8 min
    const TURN_START = 0.8;      // s — begin while the opening ignition is still settling
    const TURN_GROW = 3.0;       // s — the completed turn lands inside a short visit
    const TURN_HOLD = 0.7;
    const TURN_RELEASE = 1.4;
    /* The wash lands every few frames rather than diluted per frame: an 8-bit
       surface stalls once a pass moves a pixel less than half an LSB, so a
       sub-1% per-frame wash would leave permanent smear. Same ghost floor as
       the old 0.042 wash, but the trails run ~8× longer (~24° of arc). */
    const WASH = 0.036;
    const WASH_EVERY = 8;
    const BOOT_STEPS = 660;      // pre-roll: one full trail-length of history
    const ABYSS = '8, 9, 12';

    /* The constellation IS the hero. Every body carries its own mark, and the
       whole reserve wheels around a centre that never moves — the page's single
       idea, made literal. pETH rides the innermost orbit and runs largest: it is
       the reserve everything else is struck from. Images are optional; a body
       whose mark fails to load falls back to a coloured point. */
    const ORBITS = [
      { k: 1.12, tilt: -0.22, spd: 0.060, col: '197, 64, 181', src: 'peth',  scale: 1.3 },
      { k: 1.40, tilt: 0.19, spd: -0.044, col: '219, 201, 154', src: 'usdp'  },
      { k: 1.76, tilt: -0.15, spd: 0.032, col: '212, 169, 78',  src: 'goldp' },
      { k: 2.12, tilt: 0.12, spd: -0.024, col: '240, 208, 80',  src: 'polar' },
      { k: 2.48, tilt: -0.10, spd: 0.018, col: '45, 196, 192',  src: 'fpeth' },
      { k: 2.84, tilt: 0.07, spd: -0.014, col: '226, 104, 48',  src: 'vpeth' },
    ];
    ORBITS.forEach((o, i) => { o.phase = (i / ORBITS.length) * TAU + 0.5; });
    function refresh() { if (reduced) draw(0); else kick(); }
    for (const o of ORBITS) {
      if (!o.src) continue;
      const img = new Image();
      img.decoding = 'async';
      img.addEventListener('load', () => { o.img = img; refresh(); });
      img.src = `assets/tokens/${o.src}.webp`;
    }

    function build() {
      /* The sky's surface is NOT touched here: a canvas is bound to the
         first context type it grants, so claiming '2d' at build time would
         close the WebGL2 door forever. ensureSky() decides the renderer;
         build() only computes layout and star data for whichever is live. */
      const b = fitCanvas(fore);
      fctx = b.ctx; W = b.w; H = b.h;

      cx = W / 2;

      /* Measure the corridor BEFORE placing the pole. Bodies occupy the live
         band between the CTA row and the foot of the hero, and both edges come
         from the rendered document — guessing the lower edge is what let the
         POLAR orb land on the text. */
      const foreTop = fore.getBoundingClientRect().top;
      const upper = actions
        ? actions.getBoundingClientRect().bottom - foreTop + 28
        : H * 0.56;
      const lower = H * 0.92;
      corridor = { top: upper, bottom: Math.max(upper + 1, lower) };

      /* The pole sits at the CENTRE of that band, not at a fixed fraction of the
         canvas. The plane is seen edge-on, so it needs room on both sides of the
         pole; anchoring the pole to 0.69H left only ~88px above it against a
         ~178px mark exclusion, which collapsed every orbit onto one radius and
         faded the whole constellation except the two bodies nearest the
         horizontal extremes. The band's midpoint maximises symmetric room. */
      cy = (corridor.top + corridor.bottom) / 2;

      /* The constellation is the hero subject now, not a garnish under a row of
         chips, so the mark takes the room the facts row used to occupy. Narrow
         screens still get a larger share of the width, or the mark shrinks to a
         speck in the band left below the CTA. */
      const narrow = W < 760;
      R = Math.min(W * (narrow ? 0.145 : 0.082), H * 0.115, 108);
      spread = narrow ? 1.6 : 2.05;   // keeps the outer orbits near the edges
      mark = emblemPath(R);

      // far corner sets the disc the sky has to fill to stay full while turning
      maxR = Math.max(
        Math.hypot(cx, cy), Math.hypot(W - cx, cy),
        Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)
      );

      stars.length = 0;
      if (CAT) {
        /* Every star is a real one: the HYG catalogue within 55° of the
           pole, at its true orientation for this very moment — the page
           can be checked against the sky outside. */
        stars.push(...CAT.buildSky(maxR, 0));
        // the 2D fallback sheds the faintest stars under thermal pressure;
        // the GL path does its own shedding internally
        if (!gsky && quality < 1) {
          stars.sort((p, q) => q.b - p.b);
          stars.length = Math.round(stars.length * quality);
        }
        for (const st of stars) {
          // colour resolved once — building rgba strings per frame was
          // the hero's single largest cost
          st.col = `rgba(${CAT.colorRGB(st.temp).join(', ')}, ${(0.06 + st.b * 0.74).toFixed(3)})`;
        }
      } else {
        /* Procedural fallback if the catalogue failed to load. Fewer,
           brighter stars: discrete arcs with visible heads read as a
           rotation at a glance where a dense faint field reads as moiré. */
        const n = Math.round(clamp(maxR * maxR * 0.001, 300, 950) * (gsky ? 1 : quality));
        for (let i = 0; i < n; i++) {
          const b = Math.pow(Math.random(), 3.4);   // a handful bright, the rest barely there
          // colour temperature: most stars near cream, the tails toward
          // blue-white and amber — the scatter a long exposure actually records
          const tp = (Math.random() + Math.random() - 1) * 0.55;
          const wt = Math.abs(tp) * (0.4 + b * 0.6);
          const col = tp < 0
            ? [242 - 52 * wt, 235 - 20 * wt, 219 + 36 * wt]
            : [242 + 13 * wt, 235 - 30 * wt, 219 - 69 * wt];
          stars.push({
            // sqrt keeps the disc evenly covered rather than crowding the pole
            r: maxR * Math.sqrt(Math.random()),
            a: Math.random() * TAU,
            s: 0.7 + b * 1.6,    // the brightest decile carries ~2px heads
            b,
            temp: clamp((tp * (0.4 + b * 0.6)) / 0.55, -1, 1),
            col: `rgba(${col.map(Math.round).join(', ')}, ${(0.06 + b * 0.74).toFixed(3)})`,
          });
        }
      }

      exposureStars.length = 0;
      exposureStars.push(...stars.slice().sort((a, b) => b.b - a.b).slice(0, 32));

      if (gsky) {
        if (gsky.resize(W, H, window.devicePixelRatio || 1) === false) {   // capped at 2 inside
          /* framebuffer allocation failed — the GL sky is dead but no
             contextlost event will ever fire, so swap renderers here */
          gsky = null;
          startCanvas2D();
          return;
        }
        gsky.setPole(cx, cy);
        gsky.setStars(stars);
        // analytic arcs: the exposure is whole on the very next frame,
        // so there is nothing to prime and nothing to pre-roll
      } else if (sctx) {
        // build() sizes only `fore`; the sky owns its own backing store and
        // must be refit here or a resize leaves it stale and smeared
        sctx = fitCanvas(sky).ctx;
        fitFallbackLayer(trailLayer);
        fitFallbackLayer(exposureLayer);
        // prime the sky so the first frames decay from black, not transparency
        tctx.fillStyle = `rgb(${ABYSS})`;
        tctx.fillRect(0, 0, W, H);
        ectx.clearRect(0, 0, W, H);
        /* Pre-roll one trail-length of rotation so the long exposure exists
           from the very first paint — the sky was turning before you arrived.
           The walk runs from the past (larger phase) down into now, and a
           rebuild mid-boot only tops the span back up. Reduced motion takes
           it synchronously: its static frame IS the long-exposure photograph.
           Live, draw() spreads it over ~25 frames, a fast-forward that
           decelerates into real time. */
        skyPhase += (BOOT_STEPS - boot) * (SPIN / 60);
        boot = BOOT_STEPS;
        if (reduced) {
          while (boot > 0) { skyPhase -= SPIN / 60; drawSky(skyPhase); boot--; }
        }
      }
    }

    /* The visible fallback canvas is only a compositor. Ambient trails own
       one persistent offscreen surface; the compressed turn owns another
       that is cleared on every frame. Keeping their backing stores identical
       to the display avoids a second resample at high device densities. */
    function fitFallbackLayer(layer) {
      if (layer.width !== sky.width) layer.width = sky.width;
      if (layer.height !== sky.height) layer.height = sky.height;
      const ctx = layer.getContext('2d');
      ctx.setTransform(sky.width / W, 0, 0, sky.height / H, 0, 0);
      if (layer === trailLayer) tctx = ctx;
      else ectx = ctx;
    }

    function compositeSky() {
      if (!sctx || !tctx || !ectx) return;
      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, sky.width, sky.height);
      sctx.drawImage(trailLayer, 0, 0);
      sctx.drawImage(exposureLayer, 0, 0);
      sctx.restore();
    }

    /* The sky claims its renderer lazily, on first visibility — WebGL2
       where the machine grants it, the WASH path otherwise — which keeps
       shader compilation off the LCP path. */
    function ensureSky() {
      if (glTried) return;
      glTried = true;
      /* create() catches its own getContext failure, but shader compilation
         and first build can still throw — a broken GL path must land on
         Canvas2D, never on a permanently blank sky */
      try {
        gsky = window.PolarisGLSky ? window.PolarisGLSky.create(sky) : null;
      } catch (err) {
        gsky = null;
      }
      if (gsky) {
        try {
          gsky.onContextLost(() => { gsky = null; startCanvas2D(); });
          if (quality < 1) gsky.setQuality(0.5);
          build();
        } catch (err) {
          try { gsky.destroy(); } catch (_) { /* context already gone */ }
          gsky = null;
          startCanvas2D();
        }
      } else {
        startCanvas2D();
      }
    }

    function startCanvas2D() {
      if (sky.getContext('2d') === null) {
        // a WebGL-bound canvas never grants a 2D context again — swap it
        const fresh = sky.cloneNode(false);
        sky.replaceWith(fresh);
        sky = fresh;
      }
      sctx = fitCanvas(sky).ctx;
      build();
    }

    function drawSky(spin) {
      if (++washTick >= WASH_EVERY) {
        washTick = 0;
        tctx.fillStyle = `rgba(${ABYSS}, ${WASH})`;
        tctx.fillRect(0, 0, W, H);
      }

      for (const st of stars) {
        const th = st.a + spin;
        const x = cx + Math.cos(th) * st.r;
        const y = cy + Math.sin(th) * st.r;
        if (x < -2 || x > W + 2 || y < -2 || y > H + 2) continue;
        tctx.fillStyle = st.col;
        tctx.fillRect(x, y, st.s, st.s);
      }
    }

    /* Canvas2D cannot ask a shader for a second analytic arc, so its brightest
       stars draw the same growing exposure on a transient surface. It is
       rebuilt at the current gain every frame, which makes release an actual
       fade instead of baking progressively dimmer circles into the trails. */
    function drawCompressedExposure(spin, arc, gain) {
      if (!ectx) return;
      ectx.clearRect(0, 0, W, H);
      if (arc <= 0 || gain <= 0) return;
      ectx.save();
      ectx.lineCap = 'round';
      for (const st of exposureStars) {
        const th = st.a + spin;
        ectx.beginPath();
        ectx.arc(cx, cy, st.r, th, th + arc);
        ectx.strokeStyle = `rgba(${STAR}, ${(gain * (0.08 + st.b * 0.34)).toFixed(3)})`;
        ectx.lineWidth = Math.max(0.8, st.s * 0.62);
        ectx.stroke();
      }
      ectx.restore();
    }

    function spawnFall() {
      falls.push({
        a: Math.random() * TAU,
        rad: R * (3.6 + Math.random() * 1.8),
        vr: 0.5 + Math.random() * 0.7,
        len: 0.6 + Math.random() * 1.3,
      });
    }

    function drawFore(t, dt, ox, oy) {
      fctx.clearRect(0, 0, W, H);
      /* the orbital plane breathes with the pointer; the mark does not —
         the page's one idea, testable by the visitor's own hand */
      fctx.save();
      fctx.translate(cx + ox, cy + oy);

      /* ── the orbital plane: assets circling the reserve, seen edge-on ──
         Positions are solved first so the bodies can be painted in depth
         order: far side, then the mark, then near side. Without the split
         everything hides behind the mark and the plane reads flat.

         `rx` carries the ladder — successive tracks step outward, so the bodies
         stay horizontally separated and the outermost ones reach the edges.
         `ry` is deliberately SHALLOW and sized to the corridor: this is an
         edge-on plane, not a set of concentric circles. Making ry large enough
         to clear the mark vertically is what turned the plane into near-circles
         and pushed every body outside the fade band. Occlusion at the top and
         bottom of each track is handled where it belongs — depth ordering puts
         far bodies behind the mark, and `glare` melts near ones into its light. */
      const N_ORB = ORBITS.length;
      const vRoom = Math.max(
        24,
        Math.min(cy + oy - corridor.top, corridor.bottom - (cy + oy))
      );
      const bodies = ORBITS.map((o, i) => {
        const bodyExtent = R * 0.72 * (o.scale || 1) * Math.SQRT1_2;
        const depth = N_ORB > 1 ? i / (N_ORB - 1) : 0;
        // shallowest track nearest the reserve, opening out toward the rim
        const ry = Math.max(10, (vRoom - bodyExtent - 4) * (0.34 + 0.66 * depth));
        /* The plane carries a live pointer offset, so its extent is folded into
           the horizontal clearance: without it, interaction erodes the exclusion
           the mark is supposed to keep. `ry` is deliberately shallow, so this is
           the axis on which clearance can actually be guaranteed — the vertical
           approach is handled by `glare`, which now covers both sides. */
        const rx = Math.max(
          R * o.k * spread,
          R + bodyExtent + R * 0.28 + Math.hypot(ox, oy)
        );
        const th = t * o.spd * TAU + o.phase;
        const c = Math.cos(o.tilt), s = Math.sin(o.tilt);
        const ex = Math.cos(th) * rx, ey = Math.sin(th) * ry;
        return {
          o, rx, ry,
          x: ex * c - ey * s,                   // rotate the orbit's tilt in
          y: ex * s + ey * c,
          front: Math.sin(th) > 0,              // near side, toward the viewer
        };
      });

      for (const b of bodies) {
        fctx.save();
        fctx.rotate(b.o.tilt);
        fctx.beginPath();
        fctx.ellipse(0, 0, b.rx, b.ry, 0, 0, TAU);
        fctx.strokeStyle = `rgba(${STAR}, 0.07)`;
        fctx.lineWidth = 1;
        fctx.stroke();
        fctx.restore();
      }

      const body = (b) => {
        const imageSize = b.o.img
          ? R * (b.front ? 0.72 : 0.5) * (b.o.scale || 1)
          : 0;
        const pointRadius = b.front ? 2.6 : 1.9;
        const extent = (imageSize ? imageSize / 2 : pointRadius) + 1;
        const bodyY = cy + oy + b.y;
        /* The ramp is proportional to the band, not a fixed 80px: in a short
           corridor a fixed ramp consumes the whole thing and fades every body. */
        const ramp = clamp((corridor.bottom - corridor.top) * 0.16, 14, 80);
        const upperHaze = clamp((bodyY - extent - corridor.top) / ramp, 0, 1);
        const lowerHaze = clamp((corridor.bottom - bodyY - extent) / ramp, 0, 1);
        const haze = Math.min(upperHaze, lowerHaze);
        if (haze <= 0) return;
        /* Nothing may sit on the fixed point. With a shallow `ry` a body at a
           near-vertical phase passes close to the pole on EITHER side, so the
           suppression applies to both: near-side passes melt into the mark's
           glare, far-side ones are eclipsed by it. Scaled by the body's own
           footprint so a large mark starts fading sooner than a point.

           Distance is measured to the MARK, which never moves, not in the
           plane's local frame. Bodies are painted at (cx+ox+b.x, cy+oy+b.y)
           while the mark stays at (cx, cy), so omitting the offset let pointer
           parallax push a body inside the exclusion radius while it stayed lit —
           and `rx` padding cannot catch that at a phase where the horizontal
           component is zero. */
        const clearance = R + (b.o.img ? R * 0.36 * (b.o.scale || 1) : 3);
        const glare = clamp(
          (Math.hypot(b.x + ox, b.y + oy) - clearance) / (R * 0.7),
          0,
          1
        );
        if (glare <= 0) return;
        fctx.save();
        fctx.translate(b.x, b.y);
        if (b.o.img) {
          /* Marks carry their own glow, so no shadow on top. The far side stays
             dimmer than the near side to keep the depth read, but not so dim
             that the system empties out for half of every cycle — the
             constellation is the hero subject and has to hold continuously. */
          fctx.globalAlpha = (b.front ? 0.88 : 0.44) * haze * glare;
          fctx.drawImage(b.o.img, -imageSize / 2, -imageSize / 2, imageSize, imageSize);
        } else {
          fctx.beginPath();
          fctx.arc(0, 0, pointRadius, 0, TAU);
          fctx.fillStyle = `rgba(${b.o.col}, ${(b.front ? 0.92 : 0.5) * haze * glare})`;
          fctx.fill();
        }
        fctx.restore();
      };

      bodies.filter((b) => !b.front).forEach(body);   // far side, behind the mark

      /* ── matter falling into the reserve, and never coming back out ──
         rare and bright enough to be seen: roughly one fall every few
         seconds, each absorption answered by a ripple in the plane */
      if (falls.length < 3 && Math.random() < 0.006) spawnFall();
      for (let i = falls.length - 1; i >= 0; i--) {
        const p = falls[i];
        p.rad -= p.vr * R * dt;
        if (p.rad <= R * 1.1) {
          falls.splice(i, 1);
          // the same ring language as the burns landing on the chart below
          rings.push({ t0: t });
          continue;
        }
        const c = Math.cos(p.a), s = Math.sin(p.a);
        const x = c * p.rad, y = s * p.rad * 0.4;
        const tail = p.rad + R * p.len;
        const x2 = c * tail, y2 = s * tail * 0.4;
        const near = clamp(1 - (p.rad - R) / (R * 3.4), 0, 1);
        const g = fctx.createLinearGradient(x, y, x2, y2);
        g.addColorStop(0, `rgba(${STAR}, ${0.85 * near})`);
        g.addColorStop(1, `rgba(${STAR}, 0)`);
        fctx.beginPath();
        fctx.moveTo(x, y);
        fctx.lineTo(x2, y2);
        fctx.strokeStyle = g;
        fctx.lineWidth = 1.5;
        fctx.stroke();
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const q = (t - rings[i].t0) / 0.9;
        if (q >= 1) { rings.splice(i, 1); continue; }
        const rr = R * (1.15 + q * 1.6);
        fctx.beginPath();
        fctx.ellipse(0, 0, rr, rr * 0.4, 0, 0, TAU);
        fctx.strokeStyle = `rgba(${STAR}, ${(0.32 * (1 - q)).toFixed(3)})`;
        fctx.lineWidth = 1.2;
        fctx.stroke();
      }

      fctx.restore();

      /* ── the fixed point — anchored to the true centre, always ── */
      fctx.save();
      fctx.translate(cx, cy);

      /* held tight — a wide halo floods the innermost arcs, the only
         evidence the rotation has a centre; the mark must not erase
         the geometry that makes its fixed position legible. Its luminance,
         like its geometry, is invariant while the surrounding sky moves. */
      const halo = fctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 3);
      halo.addColorStop(0, `rgba(${STAR}, 0.081)`);
      halo.addColorStop(0.3, `rgba(${STAR}, 0.0252)`);
      halo.addColorStop(1, `rgba(${STAR}, 0)`);
      fctx.beginPath();
      fctx.arc(0, 0, R * 3, 0, TAU);
      fctx.fillStyle = halo;
      fctx.fill();

      fctx.fillStyle = 'rgba(250, 246, 238, 0.97)';
      fctx.shadowColor = `rgba(${STAR}, 0.36)`;
      fctx.shadowBlur = R * 0.5;
      fctx.fill(mark);
      // second pass tightens the bloom the way the brand's shiny mark reads
      fctx.shadowBlur = R * 0.18;
      fctx.fill(mark);
      fctx.shadowBlur = 0;
      fctx.restore();

      fctx.save();
      fctx.translate(cx + ox, cy + oy);
      bodies.filter((b) => b.front).forEach(body);    // near side, over the mark
      fctx.restore();
    }

    /* input state: pointer parallax (lerped) and scroll velocity feeding the
       sky's spin — flinging the page visibly churns the star trails while
       Polaris holds station */
    let prev = 0;
    /* The sky opens at its TRUE orientation — GMST for this instant — then
       time-lapses forward. Phase only ever decreases: facing north, the
       sky turns counterclockwise, and GMST only ever grows. */
    let skyPhase = CAT ? CAT.currentPhase(new Date(), 0) : 0;
    let spinBoost = 0, turnShown = false;
    let turnEpoch = performance.now();
    let mx = 0, my = 0, txp = 0, typ = 0;
    reducedMq.addEventListener('change', () => {
      /* A reduced-from-load visit has no running exposure to resume. If motion
         is enabled later, give that newly animated visit the complete beat
         instead of inheriting an already-expired wall-clock window. */
      if (!reduced && !turnShown) turnEpoch = performance.now();
    });

    /* Input is installed even for a reduced-from-load visit. Its effects are
       gated at event time, so turning the preference off later immediately
       restores the same pointer and scroll response as a motion-first load. */
    const finePointer = matchMedia('(pointer: fine)');
    const heroEl = sky.closest('.hero') || document.body;
    heroEl.addEventListener('pointermove', (e) => {
      if (reduced || !finePointer.matches) return;
      txp = (e.clientX / innerWidth - 0.5) * -16;
      typ = (e.clientY / innerHeight - 0.5) * -10;
    });
    heroEl.addEventListener('pointerleave', () => { txp = 0; typ = 0; });
    let lastSY = window.scrollY;
    addEventListener('scroll', () => {
      const sy = window.scrollY;
      if (!reduced) spinBoost = Math.min(14, spinBoost + Math.abs(sy - lastSY) * 0.012);
      lastSY = sy;
    }, { passive: true });

    function applyHeroQuality() {
      const q = Math.min(pressureQuality, frameQuality);
      if (q === quality) return;
      quality = q;
      if (gsky) gsky.setQuality(q < 1 ? 0.5 : 1);
      else build();
    }

    /* PressureObserver is not universal, so the observed rAF interval keeps
       a rolling, hysteretic fallback. It sheds detail after sustained missed
       frames and restores it only after several genuinely calm seconds. */
    function sampleFrameTime(dt) {
      if (!dt) return;
      frameMean += (dt - frameMean) * 0.06;
      if (frameMean > 0.024) {
        slowFor += dt; fastFor = 0;
        if (slowFor > 1.1 && frameQuality === 1) {
          frameQuality = 0.6;
          applyHeroQuality();
        }
      } else if (frameMean < 0.019) {
        fastFor += dt; slowFor = 0;
        if (fastFor > 6 && frameQuality < 1) {
          frameQuality = 1;
          applyHeroQuality();
        }
      } else {
        slowFor = fastFor = 0;
      }
    }

    function draw(t) {
      ensureSky();
      const dt = reduced ? 0 : clamp(t - prev, 0, 0.05);
      prev = t;
      if (!gsky && sctx) {
        // consume the pre-roll a chunk per frame: the sky spins up like a
        // time-lapse and settles into real time inside half a second
        for (let k = Math.min(boot, 26); k > 0; k--) {
          skyPhase -= SPIN / 60;
          drawSky(skyPhase);
          boot--;
        }
      }
      const speed = SPIN * (1 + spinBoost);
      skyPhase -= speed * dt;
      spinBoost = Math.max(0, spinBoost * (1 - dt * 2.4));
      mx += (txp - mx) * Math.min(1, dt * 5);
      my += (typ - my) * Math.min(1, dt * 5);
      if (!reduced) {
        sky.style.transform = `translate(${mx.toFixed(2)}px, ${my.toFixed(2)}px) scale(1.03)`;
      }

      /* The sky itself keeps resting at sidereal pace. Only a small bright
         subset grows a complete analytic exposure; after the completed turn
         holds long enough to read, it fades back into the ambient trails. */
      const turnAge = (performance.now() - turnEpoch) / 1000 - TURN_START;
      const turnArc = reduced ? 0 : TAU * clamp(turnAge / TURN_GROW, 0, 1);
      const releaseAge = turnAge - TURN_GROW - TURN_HOLD;
      const turnGain = turnAge < 0 || reduced ? 0
        : releaseAge <= 0 ? 1
          : clamp(1 - releaseAge / TURN_RELEASE, 0, 1);
      if (gsky) {
        // trail length eases toward the current speed, so a fling stretches
        // the arcs and they relax after — the churn payoff, in the shader
        if (reduced) gsky.still(skyPhase);
        else gsky.frame(skyPhase, speed, turnArc, turnGain);
      } else if (sctx) {
        drawSky(skyPhase);
        drawCompressedExposure(skyPhase, turnArc, turnGain);
        compositeSky();
      }
      if (!turnShown && turnAge >= TURN_GROW) turnShown = true;
      drawFore(t, dt, mx * 0.4, my * 0.4);
      if (!reduced) sampleFrameTime(dt);
    }

    /* Visibility and size are observed on the stage, not the canvas: a
       context loss swaps the canvas element out, and observers bound to
       the replaced node would silently stop the loop forever. */
    const stage = sky.closest('.hero__stage') || sky;
    const kick = loop(stage, draw);
    const ro = new ResizeObserver(() => { build(); kick(); if (reduced) draw(0); });
    ro.observe(stage);
    onDprChange(() => { build(); kick(); if (reduced) draw(0); });

    /* Thermal headroom: when the CPU reports sustained pressure the sky
       sheds work rather than cooking the phone. Experimental API —
       where absent, nothing changes. */
    if ('PressureObserver' in window) {
      try {
        new PressureObserver((recs) => {
          const s = recs[recs.length - 1].state;
          pressureQuality = s === 'critical' ? 0.35 : s === 'serious' ? 0.6 : 1;
          applyHeroQuality();
        }).observe('cpu', { sampleInterval: 2000 });
      } catch (err) { /* permission policy or vanished API — ignore */ }
    }
  }

  /* ═══════════════════════ THE FLOOR SERIES ═══════════════════════
     Built once. The chart draws it as a ratchet over time.
     Deterministic: identical on every load.                          */
  const FLOOR = (() => {
    const N = 340;
    const BASE = 0.06;
    /* Only what actually burns into the floor (docs: Fee Router, Conversions,
       Reserve Loans). pAsset interest is yield — it never touches the floor. */
    const SOURCES = ['swap', 'conv', 'swap', 'loan', 'swap', 'conv', 'loan', 'swap'];

    const floorY = new Float32Array(N);
    const marketY = new Float32Array(N);
    const burns = [];

    let f = BASE;
    let s = 1;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let nextBurn = 22;
    for (let i = 0; i < N; i++) {
      if (i === nextBurn && burns.length < SOURCES.length) {
        // wide spread: burns differ in size, so both the ratchet's risers
        // and the sediment's bands have visible character
        const step = 0.018 + rnd() * 0.095;
        f += step;
        burns.push({ i, type: SOURCES[burns.length], step });
        nextBurn = i + 26 + Math.floor(rnd() * 26);
      }
      floorY[i] = f;
      // Premium above the floor: wanders, sometimes contacts the floor,
      // and by construction never goes under it.
      const wave =
        Math.sin(i * 0.075) * 0.055 +
        Math.sin(i * 0.021 + 1.3) * 0.075 +
        Math.sin(i * 0.184 + 0.4) * 0.022 +
        (rnd() - 0.5) * 0.018;
      marketY[i] = f + Math.max(0.004, 0.085 + wave);
    }

    /* Mechanism checks: episodes where the market comes down to the floor
       before rebounding. The constructed series cannot breach its floor, so
       these are mechanism illustrations rather than observed evidence. */
    const checks = [];
    let touching = false;
    for (let i = 0; i < N; i++) {
      const g = marketY[i] - floorY[i];
      if (g <= 0.0045) {
        if (!touching) { checks.push({ i, len: 1 }); touching = true; }
        else checks[checks.length - 1].len++;
      } else if (g > 0.006) {
        touching = false;
      }
    }
    return { N, BASE, floorY, marketY, burns, checks };
  })();

  /* ═══════════════════════ 01 · THE RATCHET ═══════════════════════
     Scroll scrubs time. The market wanders; the floor only steps up.
     No axis values — this is a diagram of a mechanism, not data.     */
  function initFloor() {
    const canvas = document.getElementById('floorCanvas');
    const frame = document.querySelector('.chart__frame');
    const events = document.getElementById('chartEvents');
    if (!canvas || !frame) return;
    const chartDesc = document.getElementById('chartDesc');
    canvas.setAttribute('aria-label',
      'Mechanism schematic, not historical, simulated, or forecast data. The market price moves above the pETH floor, contacts it, and rebounds while the floor only steps upward. Each step follows a Fee Router burn funded by Bonding curve swap fees, pETH→POLAR conversion, or Reserve Loan fees. pETH opens the series; USDp, GOLDp, and CHFp — the pAssets the risen reserve collateralizes — close it.');
    canvas.setAttribute('aria-describedby', 'chartDesc');
    const baseChartDesc = chartDesc ? chartDesc.textContent.trim() : '';
    if (chartDesc) {
      chartDesc.setAttribute('aria-live', 'polite');
      chartDesc.setAttribute('aria-atomic', 'true');
    }
    const evItems = new Map(
      events ? [...events.querySelectorAll('[data-ev]')].map((el) => [el.dataset.ev, el]) : []
    );

    const { N, floorY, marketY, burns, checks } = FLOOR;

    let ctx, W, H, chartDpr = 1;
    const PAD = { t: 46, b: 44 };
    /* Fixed scale across the whole scrub, sized so the market's highest
       excursion still clears the frame — the floor must visibly climb. */
    let TOP = 0;
    for (let i = 0; i < N; i++) if (marketY[i] > TOP) TOP = marketY[i];
    TOP *= 1.06;

    const X = (i) => (i / (N - 1)) * W;
    const Y = (v) => H - PAD.b - (v / TOP) * (H - PAD.t - PAD.b);

    /* Scroll sets a target; a frame-rate-independent exponential approach
       carries the drawn progress toward it, so the ratchet lands with weight
       instead of printing. Fresh landings ring outward for a beat. */
    let target = reduced ? 1 : 0;
    let progress = target;
    let lastEnd = -1;
    let raf = 0;
    const pops = [];    // { kind: 'burn'|'check', i, type?, t0 }
    let hot = -1;       // burn under the pointer, if any
    let pinned = '';    // mechanism pinned from the legend buttons
    let legendHot = ''; // mechanism under a legend pointer or keyboard focus
    let evSig = '';     // last legend state, to avoid DOM churn per frame

    /* Each mechanism keeps the hue of the asset it involves — the same vars
       the constellation nodes use — so colour carries meaning, not decoration. */
    const rootCss = getComputedStyle(document.documentElement);
    const EV_COLOR = {
      swap: (rootCss.getPropertyValue('--peth') || '#c540b5').trim(),
      conv: (rootCss.getPropertyValue('--polar') || '#f0d050').trim(),
      loan: (rootCss.getPropertyValue('--fpeth') || '#2dc4c0').trim(),
    };
    const EV_NAME = {
      swap: 'Bonding curve swap fees',
      conv: 'pETH→POLAR conversion',
      loan: 'Reserve Loan fees',
    };
    const hexA = (hex, a) => {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
    };

    /* The series' cast: pETH opens the chart and the pAssets its risen
       reserve collateralizes close it. Same orb treatment as the burns. */
    const CAST = ['usdp', 'goldp', 'chfp'];
    const CAST_NAME = { peth: 'pETH', usdp: 'USDp', goldp: 'GOLDp', chfp: 'CHFp' };
    EV_COLOR.peth = EV_COLOR.swap;
    EV_COLOR.usdp = (rootCss.getPropertyValue('--usdp') || '#dbc99a').trim();
    EV_COLOR.goldp = (rootCss.getPropertyValue('--goldp') || '#d4a94e').trim();
    EV_COLOR.chfp = (rootCss.getPropertyValue('--chfp') || '#d5453c').trim();

    /* Each burn wears the orb of the token behind it — the same artwork the
       constellation uses — seated on the line in its token-coloured glow. */
    const EV_IMG = {};
    for (const [t, src] of [
      ['swap', 'assets/tokens/peth.webp'],
      ['conv', 'assets/tokens/polar.webp'],
      ['loan', 'assets/tokens/fpeth.webp'],
      ['peth', 'assets/tokens/peth.webp'],
      ['usdp', 'assets/tokens/usdp.webp'],
      ['goldp', 'assets/tokens/goldp.webp'],
      ['chfp', 'assets/tokens/chfp.webp'],
    ]) {
      const img = new Image();
      img.src = src;
      img.onload = () => { buildSprites(); draw(); };
      EV_IMG[t] = img;
    }

    /* Orbs pre-render once per resize with glow baked in, so a scrub frame
       costs one drawImage per burn instead of five shadow passes. */
    let sprites = null;
    function orbInto(g, type, ox, oy, r) {
      const c = EV_COLOR[type];
      g.shadowColor = c;
      g.shadowBlur = 12;
      g.beginPath();
      g.arc(ox, oy, r, 0, TAU);
      g.fillStyle = '#08090c';   // a dark disc breaks the line under the orb
      g.fill();
      g.shadowBlur = 0;
      const img = EV_IMG[type];
      if (img.complete && img.naturalWidth) {
        // the token art is a full-bleed square — clip it round
        g.save();
        g.beginPath();
        g.arc(ox, oy, r, 0, TAU);
        g.clip();
        g.drawImage(img, ox - r, oy - r, r * 2, r * 2);
        g.restore();
      } else {
        g.beginPath();
        g.arc(ox, oy, r * 0.45, 0, TAU);
        g.fillStyle = c;
        g.fill();
      }
    }
    function buildSprites() {
      if (!W) return;
      const dpr = chartDpr;
      // full size needs a full-width chart; on narrow frames the burns sit
      // close together and the orbs would touch
      const r = 10.5 * (W < 640 ? 0.62 : 1);
      sprites = {};
      for (const type of ['swap', 'conv', 'loan', 'peth', 'usdp', 'goldp', 'chfp']) {
        const rr = type === 'peth' ? r * 1.35 : r;   // the featured opener runs larger
        const size = rr * 2 + 44;   // room for the baked glow
        const c = document.createElement('canvas');
        c.width = c.height = Math.ceil(size * dpr);
        const g = c.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        orbInto(g, type, size / 2, size / 2, rr);
        sprites[type] = { c, size, r: rr };
      }
    }

    /* Full-series geometry built once per resize; each frame clips it to the
       scrub head instead of rebuilding two 340-point paths. */
    let fillPath, marketPath, floorPath, fillGrad;
    function buildPaths() {
      fillPath = new Path2D();
      fillPath.moveTo(0, H - PAD.b);
      for (let i = 0; i < N; i++) fillPath.lineTo(X(i), Y(floorY[i]));
      fillPath.lineTo(X(N - 1), H - PAD.b);
      fillPath.closePath();
      marketPath = new Path2D();
      floorPath = new Path2D();
      for (let i = 0; i < N; i++) {
        const x = X(i);
        if (i) { marketPath.lineTo(x, Y(marketY[i])); floorPath.lineTo(x, Y(floorY[i])); }
        else { marketPath.moveTo(x, Y(marketY[i])); floorPath.moveTo(x, Y(floorY[i])); }
      }
      fillGrad = ctx.createLinearGradient(0, PAD.t, 0, H - PAD.b);
      fillGrad.addColorStop(0, `rgba(${STAR}, 0.13)`);
      fillGrad.addColorStop(1, `rgba(${STAR}, 0.005)`);
    }

    function microType() {
      ctx.font = '500 10px Inter, system-ui, sans-serif';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0.12em';
    }
    function microTypeEnd() {
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0em';
    }
    function caption(text, x, y, alpha) {
      microType();
      const wdt = ctx.measureText(text).width;
      const tx = clamp(x, wdt / 2 + 8, W - wdt / 2 - 8);
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8, 9, 12, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, tx, y);
      ctx.fillStyle = `rgba(${STAR}, ${alpha})`;
      ctx.fillText(text, tx, y);
      ctx.textAlign = 'left';
      microTypeEnd();
    }

    function draw() {
      if (!ctx || !sprites) return;
      const now = performance.now();
      ctx.clearRect(0, 0, W, H);
      const end = Math.max(2, Math.round(progress * (N - 1)));

      /* anything the scrub head just crossed becomes a landing pulse */
      if (!reduced && lastEnd >= 0 && end > lastEnd) {
        for (const b of burns) if (b.i > lastEnd && b.i <= end) pops.push({ kind: 'burn', i: b.i, type: b.type, t0: now });
        for (const k of checks) if (k.i > lastEnd && k.i <= end) pops.push({ kind: 'check', i: k.i, t0: now });
      }
      lastEnd = end;

      /* baseline */
      ctx.beginPath();
      ctx.moveTo(0, H - PAD.b);
      ctx.lineTo(W, H - PAD.b);
      ctx.strokeStyle = `rgba(${STAR}, 0.07)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      /* series up to the scrub head, clipped from the cached geometry */
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, X(end) + 0.75, H);
      ctx.clip();
      ctx.fillStyle = fillGrad;
      ctx.fill(fillPath);
      ctx.strokeStyle = `rgba(${STAR}, 0.42)`;
      ctx.lineWidth = 1.15;
      ctx.stroke(marketPath);
      ctx.strokeStyle = 'rgba(250, 246, 238, 0.95)';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.shadowColor = `rgba(${STAR}, 0.35)`;
      ctx.shadowBlur = 10;
      ctx.stroke(floorPath);
      ctx.shadowBlur = 0;
      ctx.restore();

      /* Persistent mechanism checks hold the whole causal sequence at a
         glance. Both strokes follow the constructed series itself: a broad
         approach establishes the descent, then the heavier outgoing stroke
         makes the rebound unmistakable without inventing another trajectory. */
      for (let ki = 0; ki < checks.length; ki++) {
        const k = checks[ki];
        if (k.i > end) break;
        const x = X(k.i), y = Y(floorY[k.i]);
        const approachStart = Math.max(0, k.i - 16);
        const reboundStart = k.i + k.len - 1;
        const reboundEnd = Math.min(end, reboundStart + 22);
        ctx.beginPath();
        for (let i = approachStart; i <= reboundEnd; i++) {
          if (i === approachStart) ctx.moveTo(X(i), Y(marketY[i]));
          else ctx.lineTo(X(i), Y(marketY[i]));
        }
        ctx.strokeStyle = `rgba(${STAR}, 0.72)`;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.stroke();

        if (reboundEnd > reboundStart) {
          ctx.save();
          ctx.beginPath();
          for (let i = reboundStart; i <= reboundEnd; i++) {
            if (i === reboundStart) ctx.moveTo(X(i), Y(marketY[i]));
            else ctx.lineTo(X(i), Y(marketY[i]));
          }
          ctx.strokeStyle = `rgba(${STAR}, 0.98)`;
          ctx.lineWidth = 3.4;
          ctx.shadowColor = `rgba(${STAR}, 0.48)`;
          ctx.shadowBlur = 7;
          ctx.stroke();
          ctx.restore();
        }

        /* The contact itself is a settled point on the floor — the emphasized
           approach and rebound strokes above carry the rest. The bracket that
           used to frame it read as a stray vertical shape, not a marker. */
        ctx.beginPath();
        ctx.arc(x, y - 3, 3.2, 0, TAU);
        ctx.fillStyle = 'rgba(250, 246, 238, 1)';
        ctx.fill();

        /* A crossing lands briefly in the running scrub. The completed
           reduced-motion frame keeps the same account without animation. */
        const captionY = y - 33 - (ki % 2) * 16;
        if (reduced) {
          caption('floor checked — held', x, captionY, 0.8);
        } else {
          const landing = pops.find((p) => p.kind === 'check' && p.i === k.i);
          if (landing) {
            const q = clamp((now - landing.t0) / 620, 0, 1);
            if (q < 1) caption('floor checked — held', x, captionY, 0.8 * (1 - q));
          }
        }
      }

      /* burn markers: the token orb at the base of the nudge it caused,
         a settled cream point where the floor came to rest */
      let lastB = null;
      for (let bi = 0; bi < burns.length; bi++) {
        const b = burns[bi];
        if (b.i > end) break;
        lastB = b;
        const em = bi === hot || (pinned !== '' && b.type === pinned);
        const x = X(b.i);
        const y0 = Y(floorY[b.i - 1]);   // where the nudge begins
        const y1 = Y(floorY[b.i]);       // where it comes to rest
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, H - PAD.b);
        ctx.strokeStyle = `rgba(${STAR}, ${em ? 0.32 : 0.10})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // a just-landed orb arrives oversized and settles
        let k = em ? 1.22 : 1;
        for (const p of pops) {
          if (p.kind !== 'burn' || p.i !== b.i) continue;
          const q = clamp((now - p.t0) / 480, 0, 1);
          k *= 1 + 0.38 * (1 - q) * (1 - q);
        }
        const sp = sprites[b.type];
        const sz = sp.size * k;
        ctx.drawImage(sp.c, x - sz / 2, y0 - sz / 2, sz, sz);
        if (em) {
          ctx.beginPath();
          ctx.arc(x, y0, sp.r * k + 2, 0, TAU);
          ctx.strokeStyle = EV_COLOR[b.type];
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (bi === hot) caption(EV_NAME[b.type].toUpperCase(), x, y0 - sp.r - 14, 0.8);

        ctx.beginPath();
        ctx.arc(x, y1, 2.7, 0, TAU);
        ctx.fillStyle = 'rgba(250, 246, 238, 1)';
        ctx.fill();
      }

      /* Landing rings, expanding and fading. Gated to the scrub head: a ring
         lives ~620ms, so rewinding past its burn within that window would
         otherwise leave a causal flourish sitting ahead of the head after the
         marker that caused it has gone — the one way this chart could still
         contradict its own bidirectional history. */
      for (const p of pops) {
        const q = clamp((now - p.t0) / 620, 0, 1);
        if (q >= 1 || p.i > end) continue;
        const x = X(p.i);
        const y = p.kind === 'burn' ? Y(floorY[p.i - 1]) : Y(floorY[p.i]);
        ctx.beginPath();
        ctx.arc(x, y, 8 + q * 26, 0, TAU);
        ctx.strokeStyle = p.kind === 'burn'
          ? hexA(EV_COLOR[p.type], 0.5 * (1 - q))
          : `rgba(${STAR}, ${0.5 * (1 - q)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      /* leading edge */
      const lx = X(end), ly = Y(floorY[end]);
      ctx.beginPath();
      ctx.arc(lx, ly, 3.4, 0, TAU);
      ctx.fillStyle = 'rgba(250, 246, 238, 1)';
      ctx.shadowColor = `rgba(${STAR}, 0.8)`;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      /* pETH opens the series, seated on the market line's first point */
      {
        const sp = sprites.peth;
        const sx = Math.max(sp.r + 6, X(0));
        const sy = Y(marketY[0]);
        ctx.drawImage(sp.c, sx - sp.size / 2, sy - sp.size / 2, sp.size, sp.size);
        caption(CAST_NAME.peth, sx, sy - sp.r - 12, 0.8);
      }

      /* …and the pAssets the risen reserve collateralizes close it, fading
         in along the right edge as the scrub head arrives */
      const castQ = reduced ? 1 : clamp((progress - 0.93) / 0.06, 0, 1);
      if (castQ > 0) {
        const r0 = sprites.usdp.r;
        const gap = r0 * 2.6;
        const cx = W - r0 - 8;
        const mid = (Y(marketY[N - 1]) + Y(floorY[N - 1])) / 2;
        const cy0 = clamp(mid, PAD.t + gap + r0, H - PAD.b - gap - r0);
        ctx.save();
        ctx.globalAlpha = castQ;
        CAST.forEach((t, i) => {
          const sp = sprites[t];
          const y = cy0 + (i - 1) * gap;
          const sz = sp.size * (1 + 0.3 * (1 - castQ) * (1 - castQ));
          ctx.drawImage(sp.c, cx - sz / 2, y - sz / 2, sz, sz);
          microType();
          ctx.textAlign = 'right';
          ctx.strokeStyle = 'rgba(8, 9, 12, 0.85)';
          ctx.lineWidth = 4;
          ctx.lineJoin = 'round';
          ctx.strokeText(CAST_NAME[t], cx - sp.r - 10, y + 3);
          ctx.fillStyle = `rgba(${STAR}, 0.8)`;
          ctx.fillText(CAST_NAME[t], cx - sp.r - 10, y + 3);
          ctx.textAlign = 'left';
          microTypeEnd();
        });
        ctx.restore();
      }

      /* legend sync: a mechanism lights once its first burn lands; hover,
         then pin, then the latest burn carries the accent */
      const litTypes = new Set();
      for (const b of burns) { if (b.i > end) break; litTypes.add(b.type); }
      const hotB = hot >= 0 && burns[hot].i <= end ? burns[hot] : null;
      const active = hotB ? hotB.type : (legendHot || pinned || (lastB ? lastB.type : ''));
      const sig = [...litTypes].join() + '|' + active + '|' + pinned;
      if (sig !== evSig) {
        evSig = sig;
        for (const [t, el] of evItems) {
          el.classList.toggle('is-lit', litTypes.has(t));
          el.classList.toggle('is-on', t === active);
        }
      }
    }

    /* The approach runs only while converging or while landing pulses live. */
    let animLast = 0;
    function tickAnim(now) {
      raf = 0;
      const dt = animLast ? Math.min((now - animLast) / 1000, 0.05) : 1 / 60;
      animLast = now;
      const d = target - progress;
      if (Math.abs(d) > 0.0004) progress += d * (1 - Math.exp(-dt * 24));
      else progress = target;
      for (let i = pops.length - 1; i >= 0; i--) if (now - pops[i].t0 > 680) pops.splice(i, 1);
      draw();
      if (progress !== target || pops.length) raf = requestAnimationFrame(tickAnim);
    }
    const kickAnim = () => {
      if (raf) return;
      animLast = 0;
      raf = requestAnimationFrame(tickAnim);
    };

    /* switching to reduced motion mid-session lands the chart on its
       completed frame — the same still a reduced-from-load visit gets —
       and switching back resumes the scrub from the live scroll position */
    reducedMq.addEventListener('change', () => {
      if (reduced) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        pops.length = 0;
        target = 1;
        progress = 1;
        draw();
      } else {
        onScroll();
      }
    });

    function resize() {
      const m = fitCanvas(canvas);
      ctx = m.ctx; W = m.w; H = m.h; chartDpr = m.dpr;
      buildSprites();
      buildPaths();
      draw();
    }

    /* A short prelude and a held interval at every burn give each ratchet
       landing its own scroll distance. The remaining travel stays linear in
       series time, so the shape and order of the schematic are unchanged. */
    const PACE_LEAD = 0.08;
    const PACE_HOLD = 0.022;
    const PACE_TRAVEL = 1 - PACE_LEAD - burns.length * PACE_HOLD;
    function pacedProgress(raw) {
      if (raw <= PACE_LEAD) return 0;
      let scrollAt = PACE_LEAD;
      let dataAt = 0;
      for (const burn of burns) {
        const burnAt = burn.i / (N - 1);
        const travel = (burnAt - dataAt) * PACE_TRAVEL;
        if (raw < scrollAt + travel) return dataAt + (raw - scrollAt) / PACE_TRAVEL;
        scrollAt += travel;
        if (raw < scrollAt + PACE_HOLD) return burnAt;
        scrollAt += PACE_HOLD;
        dataAt = burnAt;
      }
      return clamp(dataAt + (raw - scrollAt) / PACE_TRAVEL, 0, 1);
    }

    function onScroll() {
      if (reduced) return;   // reduced holds the completed frame, scroll or not
      const r = frame.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = clamp((vh * 0.84 - r.top) / (vh * 0.82), 0, 1);
      const p = pacedProgress(raw);
      if (Math.abs(p - target) < 0.001) return;
      target = p;
      kickAnim();
    }

    /* hover: the nearest landed burn brightens, and its legend item with it */
    frame.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left;
      const end = Math.round(progress * (N - 1));
      let best = -1, bd = 28;
      for (let bi = 0; bi < burns.length; bi++) {
        if (burns[bi].i > end) break;
        const d = Math.abs(X(burns[bi].i) - px);
        if (d < bd) { bd = d; best = bi; }
      }
      if (best !== hot) { hot = best; draw(); }
    });
    frame.addEventListener('pointerleave', () => {
      if (hot !== -1) { hot = -1; draw(); }
    });

    /* the legend is a control surface: tap a mechanism to pin every one of
       its burns lit; tap again to release. Keyboard gets the same path. */
    for (const [t, li] of evItems) {
      const btn = li.querySelector('button');
      if (!btn) continue;
      btn.addEventListener('click', () => {
        pinned = pinned === t ? '' : t;
        for (const [t2, li2] of evItems) {
          li2.classList.toggle('is-pinned', pinned === t2);
          const b2 = li2.querySelector('button');
          if (b2) b2.setAttribute('aria-pressed', String(pinned === t2));
        }
        if (chartDesc) {
          chartDesc.textContent = pinned
            ? `${baseChartDesc} Mechanism emphasis changed to ${EV_NAME[pinned]}. Matching Fee Router burns are emphasized; the other mechanisms remain visible.`
            : `${baseChartDesc} Mechanism emphasis cleared. All three floor-raising mechanisms are shown without a pinned emphasis.`;
        }
        evSig = '';
        draw();
      });
      btn.addEventListener('pointerenter', () => {
        legendHot = t;
        evSig = '';
        draw();
      });
      btn.addEventListener('pointerleave', () => {
        if (legendHot !== t) return;
        legendHot = '';
        evSig = '';
        draw();
      });
      btn.addEventListener('focus', () => {
        legendHot = t;
        evSig = '';
        draw();
      });
      btn.addEventListener('blur', () => {
        if (legendHot !== t) return;
        legendHot = '';
        evSig = '';
        draw();
      });
    }

    resize();
    new ResizeObserver(resize).observe(frame);
    onDprChange(resize);
    /* the listener is unconditional: a visit that loads reduced and later
       switches the preference off must still gain scrubbing */
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { onScroll(); ticking = false; });
    }, { passive: true });
    onScroll();
  }

  /* ═══════════════════════ 02 · CONSTELLATION ═══════════════════════ */
  function initConstellation() {
    const root = document.getElementById('constel');
    if (!root) return;
    const svg = root.querySelector('.constel__lines');
    const lines = new Map(
      [...root.querySelectorAll('[data-link]')].map((l) => [l.dataset.link, l])
    );

    /* Each thread runs from the reserve mark to an outer mark. Labels remain
       a legend beneath each asset instead of influencing the geometry. */
    const CORE_GAP = 6;
    const NODE_GAP = 6;

    /* Slab test: where a ray from (cx,cy) along (ux,uy) meets a padded rect. */
    function slab(cx, cy, ux, uy, r, pad) {
      const x0 = r.x - pad, x1 = r.x + r.w + pad;
      const y0 = r.y - pad, y1 = r.y + r.h + pad;
      let tmin = -Infinity, tmax = Infinity;
      if (ux !== 0) {
        const a = (x0 - cx) / ux, b = (x1 - cx) / ux;
        tmin = Math.max(tmin, Math.min(a, b));
        tmax = Math.min(tmax, Math.max(a, b));
      } else if (cx < x0 || cx > x1) return null;
      if (uy !== 0) {
        const a = (y0 - cy) / uy, b = (y1 - cy) / uy;
        tmin = Math.max(tmin, Math.min(a, b));
        tmax = Math.min(tmax, Math.max(a, b));
      } else if (cy < y0 || cy > y1) return null;
      return tmin <= tmax ? { tmin, tmax } : null;
    }

    function layout() {
      if (getComputedStyle(svg).display === 'none') return;  // stacked layout
      const box = root.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      const local = (el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left - box.left, y: b.top - box.top, w: b.width, h: b.height };
      };
      /* Rays originate at the orb's centre but exit the whole core anchor
         (orb + name + descriptor), so the downward thread clears the label
         instead of striking through it. */
      const orb = local(root.querySelector('.constel__orb'));
      const core = local(root.querySelector('.constel__core > a'));
      const cx = orb.x + orb.w / 2;
      const cy = orb.y + orb.h / 2;

      for (const [key, line] of lines) {
        const nodeEl = root.querySelector(`[data-node="${key}"]`);
        if (!nodeEl) continue;
        const markEl = nodeEl.querySelector('.node__orb, .node__slot');
        if (!markEl) continue;
        const n = local(markEl);
        const vx = n.x + n.w / 2 - cx, vy = n.y + n.h / 2 - cy;
        const len = Math.hypot(vx, vy) || 1;
        const ux = vx / len, uy = vy / len;

        const out = slab(cx, cy, ux, uy, core, CORE_GAP);
        if (!out) { line.removeAttribute('x2'); continue; }

        const hit = slab(cx, cy, ux, uy, n, NODE_GAP);
        if (!hit || hit.tmin <= out.tmax) { line.removeAttribute('x2'); continue; }

        line.setAttribute('x1', cx + ux * out.tmax);
        line.setAttribute('y1', cy + uy * out.tmax);
        line.setAttribute('x2', cx + ux * hit.tmin);
        line.setAttribute('y2', cy + uy * hit.tmin);
      }
    }

    layout();
    new ResizeObserver(layout).observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    /* Reveal motion changes visual bounds without triggering ResizeObserver.
       Re-measure when each mark settles so threads stay attached to the art. */
    root.addEventListener('transitionend', (event) => {
      if (event.propertyName === 'translate') layout();
    });
    /* Purely decorative: lighting a node's thread reveals no information
       that isn't already on screen, so there's nothing to expose to AT. */
    const nodes = [...root.querySelectorAll('[data-node]')];
    let pointerNode = null;
    let focusNode = null;
    function emphasize(node) {
      root.classList.toggle('is-focused', Boolean(node));
      for (const candidate of nodes) {
        const active = candidate === node;
        candidate.classList.toggle('is-active', active);
        lines.get(candidate.dataset.node)?.classList.toggle('is-lit', active);
      }
    }
    for (const node of nodes) {
      node.addEventListener('pointerenter', () => {
        pointerNode = node;
        emphasize(node);
      });
      node.addEventListener('pointerleave', () => {
        if (pointerNode === node) pointerNode = null;
        emphasize(focusNode?.contains(document.activeElement) ? focusNode : null);
      });
      node.addEventListener('focusin', () => {
        focusNode = node;
        emphasize(node);
      });
      node.addEventListener('focusout', (event) => {
        if (node.contains(event.relatedTarget)) return;
        if (focusNode === node) focusNode = null;
        emphasize(pointerNode?.matches(':hover') ? pointerNode : null);
      });
    }

  }

  /* ═══════════════════════ CLOSING MARK ═══════════════════════
     Only the ghost mark lives here — stars come from the shared field. */
  function initClosing() {
    const canvas = document.getElementById('closingCanvas');
    if (!canvas) return;
    let ctx, W, H;

    function build() {
      const m = fitCanvas(canvas);
      ctx = m.ctx; W = m.w; H = m.h;
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);

      // the same mark, held far back behind the words
      ctx.save();
      ctx.translate(W / 2, H / 2);
      const R = Math.min(W, H) * 0.30;
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
      halo.addColorStop(0, `rgba(${STAR}, 0.05)`);
      halo.addColorStop(1, `rgba(${STAR}, 0)`);
      ctx.beginPath();
      ctx.arc(0, 0, R * 2.6, 0, TAU);
      ctx.fillStyle = halo;
      ctx.fill();
      ctx.fillStyle = `rgba(${STAR}, 0.022)`;
      ctx.fill(emblemPath(R));
      ctx.restore();

    }

    /* the scene is static — render once per size, not a 60fps loop
       repainting an identical frame */
    build();
    draw(0);
    new ResizeObserver(() => { build(); draw(0); }).observe(canvas);
    onDprChange(() => { build(); draw(0); });
  }

  /* ═══════════════════════ SHARED FIELD ═══════════════════════
     One sky behind the entire document. Sections are transparent over it,
     so the page reads as a single continuous space instead of a stack of
     differently-shaded slabs. Depth comes from scroll parallax: nearer
     stars drift faster than far ones as the page moves.                */
  function initField() {
    const canvas = document.getElementById('field');
    if (!canvas) return;

    let ctx, W, H;
    const stars = [];

    function build() {
      const m = fitCanvas(canvas);
      ctx = m.ctx; W = m.w; H = m.h;
      stars.length = 0;
      const n = Math.round(clamp((W * H) / 5200, 90, 460));
      for (let i = 0; i < n; i++) {
        const z = Math.random();               // 0 far … 1 near
        stars.push({
          x: Math.random(),
          y: Math.random(),
          z,
          r: 0.35 + Math.random() * 0.95,
          ph: Math.random() * TAU,
          // twinkle quantised to 8 steps, colours resolved once — not one
          // rgba template per star per frame
          cols: Array.from({ length: 8 }, (_, k) =>
            `rgba(${STAR}, ${((0.05 + 0.19 * z) * (0.1 + 0.9 * (k / 7))).toFixed(3)})`),
        });
      }
      // a rebuild cleared the canvas; the cadence scheduler repaints next
    }

    function draw(t) {
      /* The twinkle is quantised to 8 steps at 0.55 rad/s, so a true 12fps
         cadence is visually equivalent to probing it on every display frame.
         Scroll invalidations join that same cadence and cannot multiply it. */
      const scroll = window.scrollY;
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        const depth = 0.18 + s.z * 0.82;
        // wrap so the field never runs out as the document scrolls
        const y = (((s.y * H - scroll * depth * 0.12) % H) + H) % H;
        // tw in [0.1, 1] → nearest of the 8 pre-resolved steps
        const tw = 0.55 + 0.45 * Math.sin(t * 0.55 + s.ph);
        ctx.beginPath();
        ctx.arc(s.x * W, y, s.r * depth, 0, TAU);
        // kept faint: text sits directly on this
        ctx.fillStyle = s.cols[Math.round(((tw - 0.1) / 0.9) * 7)];
        ctx.fill();
      }
    }

    build();
    const kick = loop(canvas, draw, 12);
    new ResizeObserver(() => { build(); kick(); if (reduced) draw(0); }).observe(canvas);
    onDprChange(() => { build(); kick(); if (reduced) draw(0); });
    addEventListener('scroll', kick, { passive: true });
  }

  /* ═══════════════════════ REVEALS + NAV ═══════════════════════ */
  function initReveals() {
    /* The simple reveals in the body sections are CSS-scrubbed where the
       browser supports it (reversible, off-main-thread); JS keeps the hero
       intro, split-line titles and everything with is-in dependents. */
    const SCRUBBED = '.section .eyebrow[data-reveal], .section__cap[data-reveal], ' +
                     '.chart__cap[data-reveal], .closing [data-reveal]:not([data-reveal="lines"])';
    const items = [...document.querySelectorAll('[data-reveal]')]
      .filter((el) => !SDA || !el.matches(SCRUBBED));
    if (reduced) { items.forEach((el) => el.classList.add('is-in')); return; }

    const show = (el) => {
      el.style.setProperty('--d', el.dataset.revealDelay || 0);
      el.classList.add('is-in');
    };

    if (!('IntersectionObserver' in window)) {
      // without the observer every reveal shows immediately — hidden-forever
      // content is the one failure this page must never have
      items.forEach(show);
      return;
    }

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        show(e.target);
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

    /* Anything already on screen at load animates in straight away — the
       observer's bottom inset would otherwise strand it invisible. */
    requestAnimationFrame(() => {
      for (const el of items) {
        if (el.getBoundingClientRect().top < window.innerHeight) show(el);
        else io.observe(el);
      }
    });
  }

  function initNav() {
    const nav = document.getElementById('nav');
    const stage = document.getElementById('heroStage');
    const hero = document.querySelector('.hero');
    const rail = document.getElementById('navProgress');
    const slab = document.querySelector('.slab');
    if (!nav && !stage) return;

    let navH = nav ? nav.offsetHeight : 72;
    if (nav) new ResizeObserver(() => { navH = nav.offsetHeight; }).observe(nav);

    let ticking = false;
    const sync = () => {
      const y = window.scrollY;
      if (nav) {
        nav.classList.toggle('is-stuck', y > 24);
        // over the cream slab the nav turns to paper
        if (slab) {
          const r = slab.getBoundingClientRect();
          nav.classList.toggle('nav--paper', r.top < navH && r.bottom > navH);
        }
      }

      // the sky recedes and dims as the hero is left behind — CSS scroll
      // timelines own this where available; the var also fades the cue
      if (stage && !reduced && !SDA) {
        // hold the stage through the first ~12% of the leave — a fling's
        // spin churn deserves to be seen before the sky dims
        const p = clamp((y - window.innerHeight * 0.12) / (window.innerHeight * 0.73), 0, 1);
        const host = hero || stage;
        host.style.setProperty('--stage-o', String(1 - p * 0.9));
        host.style.setProperty('--stage-s', String(1 + p * 0.12));
      }

      if (rail && !SDA) {
        const span = document.documentElement.scrollHeight - window.innerHeight;
        rail.style.setProperty('--read', span > 0 ? String(clamp(y / span, 0, 1)) : '0');
        rail.style.setProperty('--read-o', y > 24 ? '1' : '0');
      }
      ticking = false;
    };
    sync();
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sync);
    }, { passive: true });
  }

  /* Each scene stands alone: one throwing must never blank the page —
     initReveals is what undoes [data-reveal]{opacity:0}. */
  for (const init of [initNav, initReveals, initField, initHero,
                      initFloor, initConstellation, initClosing]) {
    try { init(); } catch (err) { console.error('[polaris]', err); }
  }
})();
