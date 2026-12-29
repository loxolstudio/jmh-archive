import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

/* Feel. Change these before touching the scene. */
const FOG_SIZE = 512;
const BRUSH = 0.115; // share of the pane's width
const REFOG_ALPHA = 0.035;
const REFOG_EVERY = 0.35; // seconds
const RUNNERS = 7;

export interface HeroProps {
  /** 0 at the top of the page, 1 when the hero has fully turned to daylight */
  progress: RefObject<number>;
  still: boolean;
  running: boolean;
  onReady: () => void;
}

/** Small seeded generator, so the glass looks the same on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ------------------------------------------------------------ backdrop */

const backdropMaterial = () =>
  new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { p: { value: 0 }, aspect: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float p; uniform float aspect;
      vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
      float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 q = (vUv - vec2(0.56, 0.62)) * vec2(aspect, 1.0);
        vec3 night = vec3(0.0275, 0.051, 0.098);
        float glow = exp(-dot(q, q) * 3.2);
        night += vec3(0.016, 0.105, 0.19) * glow;
        // two soft shafts, so the glass has something to bend at night
        float d = q.x * 0.86 + q.y * 0.5;
        night += vec3(0.02, 0.15, 0.2) * (exp(-pow((d - 0.18) * 9.0, 2.0)) + 0.55 * exp(-pow((d + 0.32) * 15.0, 2.0))) * (0.35 + 0.65 * vUv.y);
        vec3 sky = vec3(0.36, 0.71, 0.84);
        vec3 day = vec3(0.9725, 0.9804, 0.9882);
        float t = clamp(p * 2.15 - vUv.y * 0.95 - 0.1, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        vec3 c = t < 0.5 ? mix(night, sky, t * 2.0) : mix(sky, day, t * 2.0 - 1.0);
        c += (hash(gl_FragCoord.xy) - 0.5) * 0.012 * (1.0 - t);
        gl_FragColor = vec4(lin(clamp(c, 0.0, 1.0)), 1.0);
        #include <colorspace_fragment>
      }`,
  });

function Backdrop({ progress }: Pick<HeroProps, "progress">) {
  const material = useMemo(backdropMaterial, []);
  const { size } = useThree();
  useFrame(() => {
    material.uniforms["p"]!.value = progress.current;
    material.uniforms["aspect"]!.value = size.width / size.height;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-10} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

/* ------------------------------------------------------------ wordmark */

function useWordmark() {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let alive = true;
    let made: THREE.CanvasTexture | null = null;
    const draw = () => {
      if (!alive) return;
      const canvas = document.createElement("canvas");
      canvas.width = 2048;
      canvas.height = 820;
      const g = canvas.getContext("2d");
      if (!g) return;
      g.fillStyle = "white";
      g.textBaseline = "alphabetic";
      ["CRYSTAL", "CLEAN"].forEach((word, i) => {
        g.font = '800 400px "Syne", sans-serif';
        const size = (400 * 2030) / g.measureText("CRYSTAL").width;
        g.font = `800 ${size}px "Syne", sans-serif`;
        const w = g.measureText(word).width;
        g.fillText(word, i === 0 ? 6 : 2042 - w, 370 + i * 390);
      });
      made = new THREE.CanvasTexture(canvas);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 8;
      setTexture(made);
    };
    const wait = new Promise((r) => setTimeout(r, 2500));
    void Promise.race([document.fonts.load('800 100px "Syne"'), wait]).then(draw, draw);
    return () => {
      alive = false;
      made?.dispose();
    };
  }, []);
  return texture;
}

function Wordmark({ progress, texture }: Pick<HeroProps, "progress"> & { texture: THREE.Texture }) {
  const ref = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const { viewport, camera, size } = useThree();
  const night = useMemo(() => new THREE.Color("#e9f4fb"), []);
  const dawn = useMemo(() => new THREE.Color("#0d3a5c"), []);
  const z = -1.7;
  const view = viewport.getCurrentViewport(camera, [0, 0, z]);
  const portrait = size.width < size.height;
  const width = view.width * (portrait ? 0.93 : 0.8);
  const y = view.height * (portrait ? 0.17 : 0.1);

  useFrame(() => {
    const p = progress.current;
    if (!ref.current || !material.current) return;
    ref.current.position.y = y + p * 1.3;
    material.current.color.lerpColors(night, dawn, THREE.MathUtils.smoothstep(p, 0.2, 0.42));
    material.current.opacity = 1 - THREE.MathUtils.smoothstep(p, 0.34, 0.54);
  });
  return (
    <mesh ref={ref} position={[0, y, z]}>
      <planeGeometry args={[width, (width * 820) / 2048]} />
      {/* Custom blending keeps this in the opaque pass: glass only bends what is drawn there. */}
      <meshBasicMaterial
        ref={material}
        map={texture}
        blending={THREE.CustomBlending}
        blendSrc={THREE.SrcAlphaFactor}
        blendDst={THREE.OneMinusSrcAlphaFactor}
        blendSrcAlpha={THREE.OneFactor}
        blendDstAlpha={THREE.OneMinusSrcAlphaFactor}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/* ---------------------------------------------------------------- glass */

/** A bevelled sheet of glass whose texture runs 0 to 1 across the face. */
function sheet(w: number, h: number, depth: number, radius: number) {
  const s = new THREE.Shape();
  const [x, y, r] = [-w / 2, -h / 2, radius];
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.03,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

/** Breath-fog and road film on the glass. White is dirty, black is clean. */
function makeFog() {
  const base = document.createElement("canvas");
  base.width = base.height = FOG_SIZE;
  const g = base.getContext("2d")!;
  const rnd = seeded(77);
  g.fillStyle = "rgb(176,176,176)";
  g.fillRect(0, 0, FOG_SIZE, FOG_SIZE);
  for (let i = 0; i < 90; i++) {
    const [x, y, r] = [rnd() * FOG_SIZE, rnd() * FOG_SIZE, 30 + rnd() * 90];
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    const v = rnd() > 0.5 ? 225 : 120;
    blot.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
    blot.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // dried runs from the last rainfall
  for (let i = 0; i < 46; i++) {
    const x = rnd() * FOG_SIZE;
    const y = rnd() * FOG_SIZE * 0.6;
    const v = rnd() > 0.35 ? 235 : 105;
    const run = g.createLinearGradient(0, y, 0, y + 90 + rnd() * 240);
    run.addColorStop(0, `rgba(${v},${v},${v},0)`);
    run.addColorStop(0.8, `rgba(${v},${v},${v},0.3)`);
    run.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = run;
    g.fillRect(x, y, 1 + rnd() * 4, 330);
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(255,255,255,${rnd() * 0.3})`;
    g.fillRect(rnd() * FOG_SIZE, rnd() * FOG_SIZE, 1.6, 1.6);
  }
  const live = document.createElement("canvas");
  live.width = live.height = FOG_SIZE;
  const ctx = live.getContext("2d")!;
  ctx.drawImage(base, 0, 0);
  const texture = new THREE.CanvasTexture(live);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;

  const wipe = (from: THREE.Vector2, to: THREE.Vector2, radius: number, squash: number) => {
    const steps = Math.max(1, Math.ceil(from.distanceTo(to) / (radius * 0.25)));
    const r = radius * FOG_SIZE;
    for (let i = 0; i <= steps; i++) {
      const x = THREE.MathUtils.lerp(from.x, to.x, i / steps) * FOG_SIZE;
      const y = (1 - THREE.MathUtils.lerp(from.y, to.y, i / steps)) * FOG_SIZE;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, squash);
      const spot = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
      spot.addColorStop(0, "rgba(4,4,4,0.85)");
      spot.addColorStop(1, "rgba(4,4,4,0)");
      ctx.fillStyle = spot;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    texture.needsUpdate = true;
  };
  const refog = () => {
    ctx.globalAlpha = REFOG_ALPHA;
    ctx.drawImage(base, 0, 0);
    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  };
  return { texture, wipe, refog };
}

interface Bead {
  x: number;
  y: number;
  size: number;
  grown: number;
  speed: number;
  runs: boolean;
}

function WashPane({
  progress,
  still,
  w,
  h,
  position,
}: Pick<HeroProps, "progress" | "still"> & {
  w: number;
  h: number;
  position: [number, number, number];
}) {
  const hinge = useRef<THREE.Group>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  const last = useRef<THREE.Vector2 | null>(null);
  const clock = useRef({ t: 0, refog: 0, demo: 0, touched: false });
  const fog = useMemo(makeFog, []);
  const geometry = useMemo(() => sheet(w, h, 0.09, 0.09), [w, h]);
  const matrix = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo<Bead[]>(() => {
    const rnd = seeded(2311);
    return Array.from({ length: 84 }, (_, i) => {
      const runs = i < RUNNERS;
      return {
        x: rnd() * 0.94 - 0.47,
        y: rnd() * 0.94 - 0.47,
        size: runs ? 0.034 + rnd() * 0.02 : 0.009 + rnd() ** 3 * 0.036,
        grown: 1,
        speed: runs ? 0.05 + rnd() * 0.12 : 0,
        runs,
      };
    });
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      fog.texture.dispose();
    },
    [geometry, fog],
  );

  const brush = (to: THREE.Vector2) => {
    fog.wipe(last.current ?? to, to, BRUSH, w / h);
    last.current = to.clone();
    for (const d of drops) {
      if (Math.hypot(d.x + 0.5 - to.x, (d.y + 0.5 - to.y) * (h / w)) < BRUSH) d.grown = -0.6;
    }
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!e.uv) return;
    clock.current.touched = true;
    brush(e.uv);
  };

  useFrame((state, raw) => {
    const delta = Math.min(raw, 0.05);
    const c = clock.current;
    const p = progress.current;
    c.t += still ? 0 : delta;

    // One pass of the squeegee on load, so the trick explains itself.
    if (!c.touched && c.demo < 1) {
      const step = still ? 1 : delta / 2.9;
      const from = c.demo;
      c.demo = Math.min(1, c.demo + step);
      for (let k = from; k <= c.demo; k += 0.012) {
        const row = Math.min(2, Math.floor(k * 3));
        const f = k * 3 - row;
        const x = row % 2 === 0 ? 0.08 + f * 0.84 : 0.92 - f * 0.84;
        brush(new THREE.Vector2(x, 0.78 - (row + Math.min(1, f)) * 0.17));
      }
      if (c.demo >= 1) last.current = null;
    }
    c.refog += delta;
    if (!still && c.refog > REFOG_EVERY && c.demo >= 1) {
      c.refog = 0;
      fog.refog();
    }

    if (hinge.current) {
      const open = THREE.MathUtils.smoothstep(p, 0.12, 0.72);
      const idle = 1 - open;
      hinge.current.rotation.y =
        (-0.16 + Math.sin(c.t * 0.45) * 0.035 + (still ? 0 : state.pointer.x * 0.07)) * idle -
        open * 1.75;
      hinge.current.rotation.x =
        (Math.sin(c.t * 0.37) * 0.025 - (still ? 0 : state.pointer.y * 0.05)) * idle;
      hinge.current.position.y = position[1] + Math.sin(c.t * 0.6) * 0.04 + open * 0.5;
      hinge.current.visible = p < 0.86;
    }
    if (material.current) {
      material.current.roughness = 0.82 * (1 - THREE.MathUtils.smoothstep(p, 0.1, 0.5));
      material.current.emissiveIntensity = 0.17 * (1 - THREE.MathUtils.smoothstep(p, 0.02, 0.35));
    }

    if (beads.current) {
      drops.forEach((d, i) => {
        if (d.runs && !still) {
          // runs stick and slip the way they do on a real window
          const slip = Math.max(0.05, Math.sin(c.t * 1.3 + i * 2.1) + 0.35);
          const from = new THREE.Vector2(d.x + 0.5, d.y + 0.5);
          d.y -= d.speed * slip * delta;
          d.x += Math.sin(d.y * 23 + i * 5) * 0.012 * slip * delta;
          fog.wipe(from, new THREE.Vector2(d.x + 0.5, d.y + 0.5), d.size * 0.62, w / h);
          if (d.y < -0.5) {
            d.y = 0.47;
            d.x = ((i * 0.377 + c.t * 0.13) % 0.9) - 0.45;
            d.grown = 0;
          }
        }
        d.grown = Math.min(1, d.grown + delta * 0.16);
        const s = d.size * w * Math.max(0.0001, d.grown);
        matrix.position.set(d.x * w, d.y * h, 0.078);
        matrix.scale.set(s, s * (d.runs ? 1.3 : 1.06), s * 0.55);
        matrix.updateMatrix();
        beads.current!.setMatrixAt(i, matrix.matrix);
      });
      beads.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    // hinged on its left edge, like a casement
    <group ref={hinge} position={[position[0] - w / 2, position[1], position[2]]}>
      <group position={[w / 2, 0, 0]}>
        <mesh geometry={geometry} onPointerMove={onMove} onPointerOut={() => (last.current = null)}>
          <meshPhysicalMaterial
            ref={material}
            transmission={1}
            thickness={0.55}
            ior={1.32}
            dispersion={3}
            roughness={0.82}
            roughnessMap={fog.texture}
            emissive="#9cc7dd"
            emissiveMap={fog.texture}
            emissiveIntensity={0.17}
            attenuationColor="#bfeaf6"
            attenuationDistance={3.5}
            envMapIntensity={0.9}
          />
        </mesh>
        <instancedMesh
          ref={beads}
          args={[undefined, undefined, drops.length]}
          raycast={() => null}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 20, 14]} />
          <meshPhysicalMaterial
            transmission={1}
            thickness={0.35}
            ior={1.33}
            roughness={0}
            envMapIntensity={1.5}
            specularIntensity={1}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

interface LoosePane {
  size: [number, number];
  at: [number, number, number];
  turn: [number, number, number];
  away: [number, number, number];
}

function FloatingPane({
  pane,
  index,
  progress,
  still,
}: Pick<HeroProps, "progress" | "still"> & { pane: LoosePane; index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(index * 3.1);
  const geometry = useMemo(() => sheet(pane.size[0], pane.size[1], 0.07, 0.07), [pane]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((state, raw) => {
    if (!ref.current) return;
    t.current += still ? 0 : Math.min(raw, 0.05);
    const p = THREE.MathUtils.smoothstep(progress.current, 0.05, 0.9);
    const sway = still ? 0 : 1;
    const depth = 0.1 + index * 0.05;
    ref.current.position.set(
      pane.at[0] + pane.away[0] * p - state.pointer.x * depth * sway,
      pane.at[1] +
        pane.away[1] * p +
        Math.sin(t.current * 0.5) * 0.09 -
        state.pointer.y * depth * sway,
      pane.at[2] + pane.away[2] * p,
    );
    ref.current.rotation.set(
      pane.turn[0] + Math.sin(t.current * 0.31) * 0.07 + p * 0.7,
      pane.turn[1] + Math.cos(t.current * 0.27) * 0.1 + p * 1.1,
      pane.turn[2],
    );
  });
  return (
    <mesh ref={ref} geometry={geometry} raycast={() => null}>
      <meshPhysicalMaterial
        transmission={1}
        thickness={0.8}
        ior={1.45}
        dispersion={5}
        roughness={0.02}
        attenuationColor="#6fd7ea"
        attenuationDistance={4.5}
        envMapIntensity={2.2}
        emissive="#0b4a66"
        emissiveIntensity={0.35}
      />
    </mesh>
  );
}

/* ----------------------------------------------------- suspended water */

function LooseWater({
  count,
  progress,
  still,
}: Pick<HeroProps, "progress" | "still"> & { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const t = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { viewport } = useThree();
  const water = useMemo(() => {
    const rnd = seeded(915);
    return Array.from({ length: count }, (_, i) => ({
      x: (i / count + rnd() * 0.08) * 1.1 - 0.55,
      y: rnd(),
      z: 0.7 + rnd() * 1.5,
      r: 0.035 + rnd() ** 2 * 0.16,
      fall: 0.012 + rnd() * 0.026,
      phase: rnd() * 9,
    }));
  }, [count]);
  useFrame((state, raw) => {
    if (!ref.current) return;
    t.current += still ? 0 : Math.min(raw, 0.05);
    const p = progress.current;
    const sway = still ? 0 : 1;
    water.forEach((d, i) => {
      const y = ((((d.y - t.current * d.fall + p * 0.9) % 1) + 1) % 1) - 0.5;
      const wobble = Math.sin(t.current * 1.9 + d.phase) * 0.055;
      dummy.position.set(
        d.x * viewport.width + state.pointer.x * d.z * 0.12 * sway,
        y * viewport.height * 1.2 + state.pointer.y * d.z * 0.08 * sway,
        d.z,
      );
      const r = d.r * Math.min(1, 0.62 + viewport.width * 0.05);
      dummy.scale.set(r * (1 - wobble), r * (1.05 + wobble), r * (1 - wobble));
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, count]}
      raycast={() => null}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 40, 28]} />
      <meshPhysicalMaterial
        transmission={1}
        thickness={0.9}
        ior={1.33}
        dispersion={2}
        roughness={0}
        envMapIntensity={1.35}
      />
    </instancedMesh>
  );
}

/* ---------------------------------------------------------------- stage */

function Ready({ onReady }: Pick<HeroProps, "onReady">) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) onReady();
  });
  return null;
}

function Stage({ progress, still, onReady }: Omit<HeroProps, "running">) {
  const texture = useWordmark();
  const { viewport, size } = useThree();
  const portrait = size.width < size.height;
  const vw = viewport.width;
  const vh = viewport.height;
  const main = portrait
    ? { w: vw * 0.66, h: vh * 0.46, at: [vw * 0.03, vh * 0.15, 0] as [number, number, number] }
    : { w: vh * 0.6, h: vh * 0.68, at: [vw * 0.11, vh * 0.07, 0] as [number, number, number] };
  const panes = useMemo<LoosePane[]>(
    () =>
      portrait
        ? [
            {
              size: [0.62, 1.15],
              at: [-vw * 0.42, vh * 0.02, 0.7],
              turn: [0.1, 0.55, 0.06],
              away: [-1.6, 1.6, 1],
            },
            {
              size: [0.5, 0.78],
              at: [vw * 0.44, vh * 0.35, -0.7],
              turn: [-0.15, -0.6, -0.1],
              away: [1.5, 1.3, 1],
            },
          ]
        : [
            {
              size: [1.05, 2.1],
              at: [-vw * 0.29, vh * 0.14, 0.5],
              turn: [0.08, 0.6, 0.05],
              away: [-3.4, 1.6, 2],
            },
            {
              size: [1.5, 0.95],
              at: [vw * 0.37, vh * 0.27, -0.6],
              turn: [-0.1, -0.55, -0.08],
              away: [3, 1.8, 2],
            },
            {
              size: [0.72, 1.3],
              at: [vw * 0.42, -vh * 0.18, 0.9],
              turn: [0.12, -0.75, 0.09],
              away: [2.6, -0.4, 2],
            },
            {
              size: [0.6, 0.6],
              at: [-vw * 0.09, vh * 0.35, -0.4],
              turn: [0.3, 0.4, -0.2],
              away: [-1.4, 2.2, 1],
            },
          ],
    [portrait, vw, vh],
  );

  return (
    <>
      <Backdrop progress={progress} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#050b16"]} />
        {/* window-shaped lights: water always carries the window it hangs near */}
        <Lightformer
          form="rect"
          intensity={7}
          color="#e8f7ff"
          position={[-2.2, 3.4, 4]}
          scale={[0.9, 1.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={7}
          color="#e8f7ff"
          position={[-1.1, 3.5, 4]}
          scale={[0.9, 1.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#22b8d6"
          position={[5, 0.5, 1]}
          scale={[1.2, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#3b82c4"
          position={[-5, -1, 1]}
          scale={[1, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#9fe6f5"
          position={[0, -4, 2]}
          scale={[6, 0.7, 1]}
        />
      </Environment>
      <directionalLight position={[-3, 5, 6]} intensity={1.4} color="#dff4ff" />
      {texture && (
        <>
          <Wordmark progress={progress} texture={texture} />
          <Ready onReady={onReady} />
        </>
      )}
      <WashPane progress={progress} still={still} w={main.w} h={main.h} position={main.at} />
      {panes.map((pane, i) => (
        <FloatingPane key={i} pane={pane} index={i} progress={progress} still={still} />
      ))}
      <LooseWater count={portrait ? 11 : 20} progress={progress} still={still} />
    </>
  );
}

export default function HeroScene({ running, ...props }: HeroProps) {
  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      camera={{ position: [0, 0, 9], fov: 35, near: 1, far: 40 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      resize={{ scroll: false }}
      style={{ touchAction: "pan-y" }}
    >
      <Stage {...props} />
    </Canvas>
  );
}
