import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * The opening scene for phones: the whole screen is a wet, mucky window you wipe
 * with a finger. One rectangle, one shader and no 3D library, so it is on screen
 * as soon as the page is, and cheap enough to stay smooth.
 */

/* Feel. */
const BRUSH = 0.13; // share of the screen's width
const REFOG_EVERY = 0.5; // seconds
const REFOG_ALPHA = 0.035;
const INTRO_SECONDS = 2.6;
const MAX_DPR = 0.65;
const MIN_FRAME = 1000 / 30;

const VERTEX = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 res;
uniform float t, p;
uniform sampler2D words, soft, muck, grime;
float A;

float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
vec3 h3(vec2 v) {
  vec3 q = fract(vec3(v.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}

/* Everything on the far side of the glass. */
vec3 world(vec2 u, float blur) {
  vec2 q = vec2(u.x, u.y * A);
  vec2 g = q - vec2(0.62, A * 0.74);
  vec3 night = vec3(0.0275, 0.051, 0.098);
  night += vec3(0.02, 0.17, 0.29) * exp(-dot(g, g) * 2.4);
  float d = g.x * 0.86 + g.y * 0.5;
  night += vec3(0.03, 0.2, 0.27) * (exp(-pow(abs(d - 0.12) * 7.0, 2.0)) + 0.6 * exp(-pow(abs(d + 0.38) * 10.0, 2.0)));

  float k = clamp(p * 2.3 - u.y * 0.95 - 0.1, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 sky = vec3(0.45, 0.76, 0.88);
  vec3 day = vec3(0.9725, 0.9804, 0.9882);
  vec3 c = k < 0.5 ? mix(night, sky, k * 2.0) : mix(sky, day, k * 2.0 - 1.0);

  float up = smoothstep(0.3, 0.72, p);
  float sun = length(q - vec2(0.5, mix(-0.5, A * 0.5, up)));
  c = mix(c, vec3(1.0, 0.9, 0.55), 0.5 * up * exp(-max(sun - 0.4, 0.0) * 7.0));
  float edge = 0.004 + blur * 0.08;
  c = mix(c, vec3(0.992, 0.82, 0.16), smoothstep(0.405 + edge, 0.405 - edge, sun) * step(0.001, up));

  float w = mix(texture2D(words, u).r, texture2D(soft, u).r, smoothstep(0.05, 0.6, blur));
  vec3 ink = mix(vec3(0.925, 0.965, 0.99), vec3(0.05, 0.23, 0.36), smoothstep(0.15, 0.4, p));
  return mix(c, ink, w * (1.0 - smoothstep(0.26, 0.46, p)));
}

/* The bead under this pixel, if there is one: centre, radius, place within it. */
vec2 C; float R; vec2 D; float hit;

void beads(vec2 q, float s, float seed) {
  vec2 id = floor(q * s);
  vec3 h = h3(id + seed);
  vec2 c = (id + 0.5 + (h.xy - 0.5) * 0.5) / s;
  float r = (0.05 + 0.2 * h.z * h.z) * step(0.3, h1(h.x * 7.0 + seed));
  r *= smoothstep(0.2, 0.75, texture2D(muck, c / vec2(1.0, A)).r) / s;
  vec2 d = (q - c) / max(r, 0.0001);
  d.x += d.y * 0.12 * (h.x - 0.5);
  if (r > 0.002 && dot(d, d) < 1.0) { C = c; R = r; D = d; hit = 1.0; }
}

/* Drops that stick, slip and leave a clear track behind them. */
float runners(vec2 q, float cols, float seed) {
  float col = floor(q.x * cols);
  float ch = h1(col + seed);
  float y = q.y * 0.95 + ch * 9.0 + t * (0.05 + 0.05 * ch);
  float cell = floor(y);
  vec3 h = h3(vec2(col, cell) + seed);
  float beat = fract(t * (0.09 + 0.05 * h.y) + h.z);
  float hang = (smoothstep(0.0, 0.82, beat) * smoothstep(1.0, 0.82, beat) - 0.5) * 0.7;
  float cy = q.y + (cell + 0.5 + hang - y) / 0.95;
  float x = (col + 0.5 + (h.x - 0.5) * 0.5) / cols;
  float r = 0.017 + 0.017 * h.y;
  vec2 c = vec2(x + sin(cy * 17.0 + h.x * 6.0) * 0.012, cy);
  vec2 d = (q - c) / r;
  d.y *= d.y > 0.0 ? 0.74 : 1.0;
  if (dot(d, d) < 1.0) { C = c; R = r; D = d; hit = 1.0; }
  float above = q.y - cy;
  float track = x + sin(q.y * 17.0 + h.x * 6.0) * 0.012;
  return smoothstep(r * 0.8, r * 0.45, abs(q.x - track)) * step(0.0, above) * smoothstep(0.5, 0.05, above);
}

void main() {
  A = res.y / res.x;
  vec2 u = gl_FragCoord.xy / res;
  vec2 q = vec2(u.x, u.y * A);
  hit = 0.0;
  beads(q, 17.0, 3.0);
  beads(q, 7.0, 11.0);
  float track = runners(q, 5.0, 2.0);

  float wet = 1.0 - smoothstep(0.08, 0.42, p);
  float dirt = texture2D(grime, u).r;
  float fog = texture2D(muck, u).r * (1.0 - track * 0.9) * wet;
  vec3 c = world(u + (dirt - 0.5) * 0.012 * fog, fog);
  c = mix(c, vec3(0.42, 0.56, 0.66), fog * (0.1 + 0.34 * dirt));

  if (hit > 0.5) {
    float l = dot(D, D);
    // a bead shows the view behind it upside down, and wider than it is
    vec3 b = world((C - D * R * 5.5) / vec2(1.0, A), 0.0);
    b *= mix(1.0, 0.42, smoothstep(0.45, 1.0, l) * (1.0 - 0.75 * smoothstep(0.3, 0.6, p)));
    b += vec3(0.1, 0.3, 0.36) * smoothstep(0.3, 1.0, l) * smoothstep(0.1, -0.9, D.y) * wet;
    // the light catching it is a little window
    vec2 w = abs(D - vec2(-0.32, 0.36)) - vec2(0.17, 0.2);
    float pane = smoothstep(0.05, -0.05, max(w.x, w.y)) * smoothstep(0.01, 0.05, abs(D.x + 0.32));
    b += pane * 0.85;
    c = mix(c, b, smoothstep(1.0, 0.86, l));
  }
  c += (h1(dot(gl_FragCoord.xy, vec2(0.129, 0.782))) - 0.5) * 0.012 * wet;
  gl_FragColor = vec4(c, 1.0);
}`;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, g };
}

/** CRYSTAL over CLEAN, both pulled out to fill the space above the headline. */
function drawWords(w: number, h: number, bottom: number) {
  const scale = 1024 / w;
  const { canvas, g } = sheet(1024, h * scale);
  const top = 84;
  const gap = 12;
  const tall = Math.max(52, (bottom - top - gap) / 2);
  g.fillStyle = "#fff";
  g.font = '800 300px "Syne", sans-serif';
  ["CRYSTAL", "CLEAN"].forEach((word, i) => {
    const m = g.measureText(word);
    const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    g.save();
    g.scale(scale, scale);
    g.translate(18, top + i * (tall + gap));
    g.scale((w - 36) / wide, tall / high);
    g.fillText(word, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    g.restore();
  });

  // Out of focus: shrink, then blur by averaging shifted copies. Works in every browser.
  const soft = sheet(200, (h * 200) / w);
  const n = 7;
  let layer = 0;
  for (let x = -n; x <= n; x += 2)
    for (let y = -n; y <= n; y += 2) {
      if (x * x + y * y > n * n) continue;
      layer += 1;
      soft.g.globalAlpha = 1 / layer;
      soft.g.drawImage(canvas, x * 0.75, y * 0.75, soft.canvas.width, soft.canvas.height);
    }
  return { sharp: canvas, soft: soft.canvas };
}

/** Rain runs and road film, dried on. */
function drawGrime() {
  const { canvas, g } = sheet(256, 512);
  const rnd = seeded(77);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const [x, y, r] = [rnd() * 256, rnd() * 512, 20 + rnd() * 70];
    const v = rnd() > 0.5 ? 215 : 60;
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, `rgba(${v},${v},${v},0.26)`);
    blot.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) {
    const y = rnd() * 400;
    const length = 60 + rnd() * 200;
    const v = rnd() > 0.4 ? 255 : 30;
    const run = g.createLinearGradient(0, y, 0, y + length);
    run.addColorStop(0, `rgba(${v},${v},${v},0)`);
    run.addColorStop(0.85, `rgba(${v},${v},${v},0.32)`);
    run.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = run;
    g.fillRect(rnd() * 256, y, 1 + rnd() * 2, length);
  }
  return canvas;
}

function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Glass shader:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  ["words", "soft", "muck", "grime"].forEach((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  });
  const upload = (unit: number, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, source);
  };
  return {
    upload,
    res: gl.getUniformLocation(program, "res"),
    t: gl.getUniformLocation(program, "t"),
    p: gl.getUniformLocation(program, "p"),
  };
}

export interface PhoneGlassProps {
  /** 0 at the top of the page, 1 when the hero has fully turned to daylight */
  progress: RefObject<number>;
  headline: RefObject<HTMLElement | null>;
  still: boolean;
  running: boolean;
  onReady: () => void;
}

export function PhoneGlass({ progress, headline, still, running, onReady }: PhoneGlassProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ running, onReady });
  const wake = useRef<() => void>(() => {});
  // phones drop the graphics context in the background; start again when it returns
  const [life, setLife] = useState(0);

  useEffect(() => {
    live.current = { running, onReady };
    if (running) wake.current();
  }, [running, onReady]);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
    });
    if (!canvas || !gl) return;
    const glass = build(gl);
    if (!glass) return;

    let alive = true;
    let frame = 0;
    let drawn = false;
    let [width, height] = [canvas.clientWidth, canvas.clientHeight];
    const muck = sheet(96, (96 * height) / width);
    muck.g.fillStyle = "#fff";
    muck.g.fillRect(0, 0, muck.canvas.width, muck.canvas.height);
    let muckChanged = true;
    let introRow = [0.24, 0.42];

    const measure = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const layWords = () => {
      const top = canvas.getBoundingClientRect().top;
      const bottom = (headline.current?.getBoundingClientRect().top ?? height * 0.55) - top - 22;
      const words = drawWords(width, height, bottom);
      glass.upload(0, words.sharp);
      glass.upload(1, words.soft);
      introRow = [(84 + (bottom - 84) * 0.25) / height, (84 + (bottom - 84) * 0.77) / height];
    };

    const wipe = (x: number, y: number, fromX = x, fromY = y) => {
      const W = muck.canvas.width;
      const r = BRUSH * W;
      const [dx, dy] = [(x - fromX) * W, (y - fromY) * muck.canvas.height];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.35)));
      for (let i = 0; i <= steps; i++) {
        const cx = fromX * W + (dx * i) / steps;
        const cy = fromY * muck.canvas.height + (dy * i) / steps;
        const spot = muck.g.createRadialGradient(cx, cy, r * 0.6, cx, cy, r);
        spot.addColorStop(0, "rgba(0,0,0,0.9)");
        spot.addColorStop(1, "rgba(0,0,0,0)");
        muck.g.fillStyle = spot;
        muck.g.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      muckChanged = true;
    };

    // A finger. Sideways strokes wipe; up and down still scrolls the page.
    let last: [number, number] | null = null;
    let touched = false;
    const at = (e: PointerEvent): [number, number] => {
      const box = canvas.getBoundingClientRect();
      return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    };
    const down = (e: PointerEvent) => {
      touched = true;
      last = at(e);
      wipe(...last);
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const now = at(e);
      wipe(...now, ...last);
      last = now;
    };
    const lift = () => (last = null);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);

    let clock = 4;
    let before = 0;
    let intro = 0;
    let refog = 0;

    const draw = (now: number) => {
      frame = 0;
      if (!alive || !live.current.running) return;
      if (before && now - before < MIN_FRAME) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const gap = before ? now - before : 16;
      const delta = Math.min(gap / 1000, 0.05);
      before = now;
      if (!still) clock += delta;

      if (!touched && intro < 1) {
        const from = intro;
        intro = still ? 1 : Math.min(1, intro + delta / INTRO_SECONDS);
        for (let k = from; k <= intro; k += 0.01) {
          const second = k > 0.5;
          const f = (second ? k - 0.5 : k) * 2;
          const ease = f * f * (3 - 2 * f);
          const x = second ? 1.08 - ease * 1.16 : ease * 1.16 - 0.08;
          wipe(x, (second ? introRow[1]! : introRow[0]!) + Math.sin(f * 5) * 0.012);
        }
      }
      refog += delta;
      if (!still && refog > REFOG_EVERY && (touched || intro >= 1)) {
        refog = 0;
        muck.g.fillStyle = `rgba(255,255,255,${REFOG_ALPHA})`;
        muck.g.fillRect(0, 0, muck.canvas.width, muck.canvas.height);
        muckChanged = true;
      }
      if (muckChanged) {
        glass.upload(2, muck.canvas);
        muckChanged = false;
      }

      gl.uniform2f(glass.res, canvas.width, canvas.height);
      gl.uniform1f(glass.t, clock);
      gl.uniform1f(glass.p, progress.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!drawn) {
        drawn = true;
        live.current.onReady();
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (frame || !alive) return;
      before = 0;
      frame = requestAnimationFrame(draw);
    };
    let scrollStop = 0;
    const pauseForScroll = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      before = 0;
      window.clearTimeout(scrollStop);
      scrollStop = window.setTimeout(start, 140);
    };

    measure();
    glass.upload(3, drawGrime());
    const patience = new Promise((r) => setTimeout(r, 1500));
    const begin = () => {
      if (!alive) return;
      layWords();
      wake.current = start;
      start();
    };
    void Promise.race([document.fonts.load('800 100px "Syne"'), patience]).then(begin, begin);

    const resize = new ResizeObserver(() => {
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      measure();
      layWords();
    });
    resize.observe(canvas);
    window.addEventListener("scroll", pauseForScroll, { passive: true });
    const lost = (e: Event) => {
      e.preventDefault();
      alive = false;
    };
    const back = () => setLife((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);

    return () => {
      alive = false;
      wake.current = () => {};
      window.clearTimeout(scrollStop);
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", pauseForScroll);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    };
  }, [progress, headline, still, life]);

  return <canvas ref={ref} aria-hidden className="block size-full touch-pan-y" />;
}
