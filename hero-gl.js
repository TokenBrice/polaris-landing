/* ═══════════════════════════════════════════════════════════════════════
   POLARIS — WebGL2 star-trail sky

   The sky wheels around a fixed pole. Every star is one instanced arc that
   sweeps from (phase − arc) to phase, so the exposure is ANALYTIC: it is
   whole on the first frame, survives a resize, is independent of frame rate,
   and collapses to an exact still for reduced motion. There is no
   accumulation buffer and therefore no decay constant to tune, no ghosting
   on resize, and no extension dependency.

   Pipeline (all core WebGL2, no extensions):
     budgeted scene FBO (SRGB8_ALPHA8, blending happens in linear)
       ├─ arcs   — instanced ribbons, exact box-filter coverage across width
       └─ heads  — instanced sprites, crisp AA core + tight shoulder
     bloom (quarter res, skipped at low quality)
       ├─ heads redrawn as pure gaussians, thresholded to the bright tail
       └─ separable 9-tap gaussian, H then V
     composite — scene + bloom + background, highlight rolloff, sRGB, dither

   Exposed as window.PolarisGLSky. create() returns null on any failure so
   the caller can stay on Canvas2D.
   ═══════════════════════════════════════════════════════════════════════ */

;(function (global) {
  'use strict';

  /* ── tuning ─────────────────────────────────────────────────────────
     REF_SPEED is the page's resting spin; the trail length the renderer
     settles at when nothing is scrolling is EXPOSURE seconds of it. */
  const REF_SPEED = 0.038;   // rad/s
  const EXPOSURE  = 6.5;     // s of sky motion recorded in one trail
  const MAX_ARC   = 0.85;    // rad — the fling ceiling
  const ATTACK    = 5.5;     // 1/s — trails stretch fast
  const RELEASE   = 1.05;    // 1/s — and relax slowly
  const SEGS_HI   = 28;
  const SEGS_LO   = 14;
  const TURN_SEGS_HI = 160;
  const TURN_SEGS_LO = 96;
  const BLOOM_DIV = 4;
  const BLOOM_K   = 0.28;
  const SCENE_AREA_BUDGET = 2200000;
  const GPU_AREA_BUDGET = 2500000;
  const ABYSS     = [8 / 255, 9 / 255, 12 / 255];   // #08090c, sRGB

  /* ── colour, in linear light ─────────────────────────────────────────
     The page's cream is the centre of the family; the ends are a blue-white
     and a warm amber, both luminance-matched to the cream so temperature
     reads as hue and not as brightness. */
  const GLSL_COLOUR = `
const vec3 C_MID  = vec3(0.8879, 0.8308, 0.7083);
const vec3 C_COOL = vec3(0.6784, 0.8448, 1.1890);
const vec3 C_WARM = vec3(1.1539, 0.7776, 0.4537);
vec3 starColour(float temp) {
  return temp < 0.0 ? mix(C_MID, C_COOL, -temp) : mix(C_MID, C_WARM, temp);
}`;

  /* ── the arc ────────────────────────────────────────────────────────
     One instance per star, drawn as a triangle strip whose vertices are
     derived from gl_VertexID alone — no base mesh buffer. t runs 0 at the
     tail to 1 at the head; side is which edge of the ribbon. */
  const VS_ARC = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aStar;   // r (css px), angle (rad), size (css px), brightness
layout(location = 1) in float aTemp;  // -1 cool .. +1 warm

uniform vec2  uPole;    // css px
uniform vec2  uRes;     // device px
uniform float uDpr;
uniform float uPhase;
uniform float uArc;
uniform float uSegs;
uniform float uGain;

flat out vec3  vCol;
flat out float vAmp;
flat out float vHalf;
out float vT;
out float vAcross;
${GLSL_COLOUR}

void main() {
  int id = gl_VertexID;
  float t = float(id >> 1) / uSegs;
  float side = float(id & 1) * 2.0 - 1.0;

  // the tail extends toward LARGER angle: the true sky's phase decreases
  // (facing north it turns counterclockwise), so where a star has been is
  // the +theta side of where it is
  float th = aStar.y + uPhase + uArc * (1.0 - t);
  vec2 dir = vec2(cos(th), sin(th));

  float rDev = aStar.x * uDpr;
  float half_ = max(aStar.z * uDpr, 0.9) * 0.5;
  // one pixel of skirt for the coverage filter to fall off in; near the pole
  // the skirt is capped so the inner edge can never cross the centre
  float ext = min(half_ + 1.0, max(rDev * 0.85, 0.5));

  vec2 p = uPole * uDpr + dir * (rDev + side * ext);
  vec2 ndc = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);

  vT = t;
  vAcross = side * ext;
  vHalf = half_;
  vAmp = (0.010 + 0.92 * pow(aStar.w, 1.75)) * uGain;
  vCol = starColour(aTemp);
}`;

  /* Coverage is the exact area of a 1px box filter over a band of width
     2*vHalf — energy-conserving, so a half-pixel-wide trail is drawn at half
     intensity instead of being snapped up to a whole pixel or vanishing. */
  const FS_ARC = `#version 300 es
precision highp float;

flat in vec3  vCol;
flat in float vAmp;
flat in float vHalf;
in float vT;
in float vAcross;
out vec4 frag;

void main() {
  float d = abs(vAcross);
  float cov = clamp(min(d + 0.5, vHalf) - max(d - 0.5, -vHalf), 0.0, 1.0);
  // fades in over the first third of the tail, then climbs to full at the head
  float g = smoothstep(0.0, 0.30, vT) * (0.42 + 0.58 * vT);
  float i = vAmp * cov * g;
  frag = vec4(vCol * i, i);
}`;

  /* ── the head ───────────────────────────────────────────────────────
     Instanced quads at the star's current position. The same program serves
     the scene (crisp core + shoulder) and the bloom source (pure gaussian,
     thresholded to the bright tail) — only uniforms differ. */
  const VS_HEAD = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aStar;
layout(location = 1) in float aTemp;

uniform vec2  uPole;
uniform vec2  uRes;     // device px of the target
uniform float uDpr;     // target px per css px
uniform float uPhase;
uniform float uSigma;   // target px
uniform float uThresh;
uniform float uExp;
uniform float uAmp;

flat out vec3  vCol;
flat out float vAmp;
flat out float vR;
out vec2 vP;
${GLSL_COLOUR}

void main() {
  int id = gl_VertexID;
  vec2 c = vec2(float(id & 1), float(id >> 1)) * 2.0 - 1.0;

  float th = aStar.y + uPhase;
  vec2 dir = vec2(cos(th), sin(th));
  vec2 p = (uPole + dir * aStar.x) * uDpr;

  float r = max(aStar.z * uDpr * 0.5, 0.45 * uDpr);
  float ext = r + uSigma * 3.0 + 1.0;

  vec2 ndc = (p + c * ext) / uRes * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);

  vP = c * ext;
  vR = r;
  float ex = clamp((aStar.w - uThresh) / max(1e-3, 1.0 - uThresh), 0.0, 1.0);
  vAmp = uAmp * pow(ex, uExp);
  vCol = starColour(aTemp);
}`;

  const FS_HEAD = `#version 300 es
precision highp float;

uniform float uSigma;
uniform float uCore;
uniform float uHalo;

flat in vec3  vCol;
flat in float vAmp;
flat in float vR;
in vec2 vP;
out vec4 frag;

/* The quad only reaches 3 sigma, where a raw gaussian is still ~1% of peak —
   enough to draw a visible square edge against a background this dark. Shift
   and rescale so the shoulder lands on exactly zero at the cut. */
const float CUT = 0.0111090;

void main() {
  float d = length(vP);
  float disc = clamp(vR - d + 0.5, 0.0, 1.0) * uCore;
  float g = exp(-(d * d) / (2.0 * uSigma * uSigma));
  float halo = max(0.0, (g - CUT) / (1.0 - CUT)) * uHalo;
  float i = vAmp * (disc + halo);
  frag = vec4(vCol * i, i);
}`;

  const VS_FULL = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  /* Nine-tap gaussian in five samples, riding hardware linear filtering. */
  const FS_BLUR = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
in vec2 vUv;
out vec4 frag;

void main() {
  vec3 c = texture(uTex, vUv).rgb * 0.2270270270;
  c += (texture(uTex, vUv + uDir * 1.3846153846).rgb +
        texture(uTex, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
  c += (texture(uTex, vUv + uDir * 3.2307692308).rgb +
        texture(uTex, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
  frag = vec4(c, 1.0);
}`;

  /* The only pass that writes to the default framebuffer, so it is the only
     one that has to know about sRGB. The background is added here rather
     than cleared, which keeps the scene buffer as pure star light and does
     not depend on how a driver treats a clear on an sRGB attachment. */
  const FS_COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomK;
uniform vec3 uAbyss;
in vec2 vUv;
out vec4 frag;

vec3 rolloff(vec3 c) {
  const float k = 0.72;
  vec3 hi = k + (1.0 - k) * (1.0 - exp(-(c - k) / (1.0 - k)));
  return mix(c, hi, step(vec3(k), c));
}
vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055,
             step(vec3(0.0031308), c));
}
// interleaved gradient noise: static, so it never crawls between frames
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec3 c = texture(uScene, vUv).rgb
         + texture(uBloom, vUv).rgb * uBloomK
         + uAbyss;
  vec3 o = linearToSrgb(rolloff(c)) + (ign(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
  frag = vec4(o, 1.0);
}`;

  /* ── plumbing ───────────────────────────────────────────────────────── */

  function program(gl, vsSrc, fsSrc, label) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(vs, vsSrc); gl.compileShader(vs);
    gl.shaderSource(fs, fsSrc); gl.compileShader(fs);
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.linkProgram(p);
    // one status query for the whole program instead of three
    const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    if (!ok) {
      console.error('[gl-sky] ' + label + ' link failed\n' +
        gl.getProgramInfoLog(p) + '\n' +
        gl.getShaderInfoLog(vs) + '\n' + gl.getShaderInfoLog(fs));
    }
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!ok) { gl.deleteProgram(p); return null; }

    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  function makeTarget(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      gl.deleteTexture(tex); gl.deleteFramebuffer(fb);
      return null;
    }
    return { tex, fb, w, h };
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* The resting trail length, and the length a given angular speed earns.
     Saturating so a hard fling stretches a long way without ever wrapping
     the arc around the pole. */
  const arcFor = (speed) => {
    const lin = EXPOSURE * Math.abs(speed);
    return MAX_ARC * (1 - Math.exp(-lin / MAX_ARC));
  };
  const REF_ARC = arcFor(REF_SPEED);

  /* ── the instance ───────────────────────────────────────────────────── */

  function create(canvas) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;

    let gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,          // the sky is opaque; the page's vignette sits above it
        antialias: false,      // coverage is computed analytically in the shaders
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch (e) { return null; }
    if (!gl) return null;

    const arcProg = program(gl, VS_ARC, FS_ARC, 'arc');
    const headProg = program(gl, VS_HEAD, FS_HEAD, 'head');
    const blurProg = program(gl, VS_FULL, FS_BLUR, 'blur');
    const compProg = program(gl, VS_FULL, FS_COMPOSITE, 'composite');
    if (!arcProg || !headProg || !blurProg || !compProg) return null;

    /* SRGB8_ALPHA8 is core-renderable in WebGL2, but a driver that disagrees
       must not leave the hero with a broken sky — prove it once, up front. */
    const probe = makeTarget(gl, 4, 4);
    if (!probe) return null;
    gl.deleteTexture(probe.tex); gl.deleteFramebuffer(probe.fb);

    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);

    // stands in for the bloom texture when bloom is off, so the sampler in
    // the composite program is always bound to something complete
    const blackTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, blackTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, 1, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE,
                     new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let scene = null, bloomA = null, bloomB = null;
    let dpr = 1, devW = 1, devH = 1, cssW = 1, cssH = 1;
    let poleX = 0, poleY = 0;
    let total = 0, count = 0;
    let quality = 1, segs = SEGS_HI, bloomOn = false, bloomBudget = false;
    let arc = -1;              // < 0 means "snap to target on the first frame"
    let lastT = 0;
    let dead = false;
    let lostCb = null;

    function onLost(e) {
      // no preventDefault: the contract is that the caller falls back to
      // Canvas2D rather than waiting for a restore that may never come
      dead = true;
      if (lostCb) { const cb = lostCb; lostCb = null; cb(e); }
    }
    canvas.addEventListener('webglcontextlost', onLost, false);

    function dropBloom() {
      for (const t of [bloomA, bloomB]) {
        if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
      }
      bloomA = bloomB = null;
    }

    function dropTargets() {
      if (scene) { gl.deleteTexture(scene.tex); gl.deleteFramebuffer(scene.fb); }
      scene = null;
      dropBloom();
    }

    /* Bloom is optional work and optional memory. Allocate its pair only
       while the surface, area budget and active quality tier all leave room;
       failure loses the glow, never the sky. */
    function syncBloom() {
      const wanted = quality >= 1 && bloomBudget && !!scene;
      if (!wanted) {
        bloomOn = false;
        dropBloom();
        return;
      }
      if (!bloomA || !bloomB) {
        const bw = Math.max(1, Math.ceil(devW / BLOOM_DIV));
        const bh = Math.max(1, Math.ceil(devH / BLOOM_DIV));
        bloomA = makeTarget(gl, bw, bh);
        bloomB = makeTarget(gl, bw, bh);
        if (!bloomA || !bloomB) {
          dropBloom();
          bloomBudget = false;
          bloomOn = false;
          return;
        }
      }
      bloomOn = true;
    }

    /* Returns false when the sky can no longer render — allocation failure
       marks it dead without any contextlost event, so the caller must be
       told synchronously that it is time to fall back to Canvas2D. */
    function resize(w, h, ratio) {
      if (dead) return false;
      cssW = Math.max(1, Math.round(w));
      cssH = Math.max(1, Math.round(h));
      const requested = clamp(ratio || 1, 0.5, 2);
      const dprCap = cssW < 760 ? 1.25 : 2;
      const areaCap = Math.sqrt(SCENE_AREA_BUDGET / (cssW * cssH));
      dpr = clamp(Math.min(requested, dprCap, areaCap), 0.5, 2);
      const nw = Math.max(1, Math.round(cssW * dpr));
      const nh = Math.max(1, Math.round(cssH * dpr));
      const bloomArea = Math.ceil(nw / BLOOM_DIV) * Math.ceil(nh / BLOOM_DIV) * 2;
      const nextBloomBudget = cssW >= 760 && dpr >= 1.25
        && nw * nh + bloomArea <= GPU_AREA_BUDGET;
      if (scene && nw === devW && nh === devH && nextBloomBudget === bloomBudget) return true;
      bloomBudget = nextBloomBudget;
      devW = nw; devH = nh;
      if (canvas.width !== devW) canvas.width = devW;
      if (canvas.height !== devH) canvas.height = devH;
      dropTargets();
      scene = makeTarget(gl, devW, devH);
      if (!scene) { dropTargets(); dead = true; return false; }
      syncBloom();
      return true;
    }

    function setPole(x, y) { poleX = x; poleY = y; }

    function setStars(list) {
      if (dead || !list) return;
      /* Sorted brightest-first so setQuality(0.5) can draw a prefix and shed
         only the faintest stars, which is the least visible thing to lose. */
      const src = list.slice().sort((a, b) => (b.b || 0) - (a.b || 0));
      total = src.length;
      const data = new Float32Array(total * 5);
      for (let i = 0; i < total; i++) {
        const s = src[i], o = i * 5;
        data[o]     = s.r || 0;
        data[o + 1] = s.a || 0;
        data[o + 2] = s.s || 1;
        data[o + 3] = clamp(s.b == null ? 1 : s.b, 0, 1);
        data[o + 4] = clamp(s.temp || 0, -1, 1);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      applyQuality();
    }

    function applyQuality() {
      const keep = quality < 1 ? 0.55 : 1;
      count = Math.max(0, Math.round(total * keep));
      segs = quality < 1 ? SEGS_LO : SEGS_HI;
      syncBloom();
    }

    function setQuality(q) {
      const nq = q < 1 ? 0.5 : 1;
      if (nq === quality) return;
      quality = nq;
      applyQuality();
    }

    function drawHeads(target, targetDpr, sigma, core, halo, thresh, exp, amp, phase) {
      const u = headProg.u;
      gl.useProgram(headProg.p);
      gl.uniform2f(u.uPole, poleX, poleY);
      gl.uniform2f(u.uRes, target.w, target.h);
      gl.uniform1f(u.uDpr, targetDpr);
      gl.uniform1f(u.uPhase, phase);
      gl.uniform1f(u.uSigma, sigma);
      gl.uniform1f(u.uCore, core);
      gl.uniform1f(u.uHalo, halo);
      gl.uniform1f(u.uThresh, thresh);
      gl.uniform1f(u.uExp, exp);
      gl.uniform1f(u.uAmp, amp);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }

    function blurPass(from, to, dx, dy) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
      gl.viewport(0, 0, to.w, to.h);
      gl.useProgram(blurProg.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform1i(blurProg.u.uTex, 0);
      gl.uniform2f(blurProg.u.uDir, dx / from.w, dy / from.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function render(phase, arcRad, turnArc, turnGain) {
      if (dead || !scene || count === 0) return;

      const gain = clamp(Math.pow(REF_ARC / Math.max(arcRad, 1e-3), 0.38), 0.45, 1.3);

      gl.bindVertexArray(vao);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);   // a long exposure only ever accumulates

      /* ── scene ── */
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
      gl.viewport(0, 0, scene.w, scene.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const a = arcProg.u;
      gl.useProgram(arcProg.p);
      gl.uniform2f(a.uPole, poleX, poleY);
      gl.uniform2f(a.uRes, scene.w, scene.h);
      gl.uniform1f(a.uDpr, dpr);
      gl.uniform1f(a.uPhase, phase);
      gl.uniform1f(a.uArc, arcRad);
      gl.uniform1f(a.uSegs, segs);
      gl.uniform1f(a.uGain, gain);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (segs + 1) * 2, count);

      /* A small brightest-first prefix receives the compressed circular
         exposure. The ambient arcs remain untouched underneath; the overlay
         grows to one exact turn, holds, then its gain returns to zero. */
      if (turnArc > 0.001 && turnGain > 0.001) {
        const turnSegs = quality < 1 ? TURN_SEGS_LO : TURN_SEGS_HI;
        const turnCount = Math.min(count, Math.max(12, Math.round(count * 0.045)));
        gl.uniform1f(a.uArc, turnArc);
        gl.uniform1f(a.uSegs, turnSegs);
        gl.uniform1f(a.uGain, 0.52 * turnGain);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (turnSegs + 1) * 2, turnCount);
      }

      drawHeads(scene, dpr, 1.15 * dpr, 1.0, 0.28, 0.0, 1.75, 1.4, phase);

      /* ── bloom: the bright tail of the distribution, redrawn small ── */
      if (bloomOn) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fb);
        gl.viewport(0, 0, bloomA.w, bloomA.h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        // threshold set at the top decile of the brightness law, so only the
        // stars that already read as points get a halo
        drawHeads(bloomA, dpr / BLOOM_DIV, 0.85, 0.0, 1.0, 0.72, 1.8, 0.9, phase);

        gl.disable(gl.BLEND);
        blurPass(bloomA, bloomB, 0.75, 0);
        blurPass(bloomB, bloomA, 0, 0.75);
      } else {
        gl.disable(gl.BLEND);
      }

      /* ── to the screen ── */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, devW, devH);
      gl.useProgram(compProg.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.uniform1i(compProg.u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA.tex : blackTex);
      gl.uniform1i(compProg.u.uBloom, 1);
      gl.uniform1f(compProg.u.uBloomK, bloomOn ? BLOOM_K : 0);
      gl.uniform3f(compProg.u.uAbyss,
        Math.pow((ABYSS[0] + 0.055) / 1.055, 2.4),
        Math.pow((ABYSS[1] + 0.055) / 1.055, 2.4),
        Math.pow((ABYSS[2] + 0.055) / 1.055, 2.4));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindVertexArray(null);
    }

    function frame(phase, speed, turnArc, turnGain) {
      if (dead) return;
      const now = performance.now();
      const dt = lastT ? clamp((now - lastT) / 1000, 0, 0.05) : 0;
      lastT = now;

      const target = arcFor(speed == null ? REF_SPEED : speed);
      if (arc < 0) arc = target;            // the exposure exists from frame one
      else {
        const k = target > arc ? ATTACK : RELEASE;
        arc += (target - arc) * (1 - Math.exp(-dt * k));
      }
      render(phase, arc, turnArc || 0, turnGain || 0);
    }

    function still(phase, arcRad) {
      if (dead) return;
      arc = arcRad == null ? REF_ARC : Math.max(arcRad, 1e-3);
      lastT = 0;
      render(phase, arc, 0, 0);
    }

    function destroy() {
      canvas.removeEventListener('webglcontextlost', onLost, false);
      if (dead) return;   // the context already took the objects with it
      dead = true;
      dropTargets();
      gl.deleteTexture(blackTex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      for (const pr of [arcProg, headProg, blurProg, compProg]) gl.deleteProgram(pr.p);
    }

    return {
      resize,
      setPole,
      setStars,
      frame,
      still,
      setQuality,
      onContextLost(cb) { lostCb = typeof cb === 'function' ? cb : null; },
      destroy,
    };
  }

  /* ── star field ─────────────────────────────────────────────────────
     Optional: the renderer is happy with any {r,a,s,b,temp} array, including
     a real catalogue. This is the distribution the look was tuned against —
     ~900 bodies over the disc, a steep brightness law so roughly a tenth
     carry visible heads, and a temperature scatter that stays inside the
     page's palette. Deterministic for a given seed so the hero is the same
     sky on every load. */
  function makeStars(maxR, n, seed) {
    let s = (seed == null ? 20250729 : seed) >>> 0 || 1;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const count = n == null ? 900 : n;
    const out = new Array(count);
    for (let i = 0; i < count; i++) {
      const b = Math.pow(rnd(), 3.2);
      // three uniforms sum to a bell: most stars sit near the cream centre
      const temp = clamp((rnd() + rnd() + rnd() - 1.5) * 1.15, -1, 1);
      out[i] = {
        r: maxR * Math.sqrt(rnd()),   // sqrt keeps the disc evenly covered
        a: rnd() * Math.PI * 2,
        s: 0.55 + b * 1.85,
        b,
        temp,
      };
    }
    return out;
  }

  global.PolarisGLSky = { create, makeStars, REF_ARC };
})(typeof window !== 'undefined' ? window : this);
