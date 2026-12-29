import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * An architect's model of a house. Each part starts grubby and comes up clean
 * when its step is reached. Order: windows, gutters, fascia, conservatory, solar.
 */
export interface HouseProps {
  step: number;
  still: boolean;
  running: boolean;
  /** phones redraw only while something is moving */
  phone: boolean;
  onDrawn: () => void;
}

type PartProps = Pick<HouseProps, "step" | "still" | "phone">;

const W = 3.3; // house width
const D = 2.5; // depth
const H = 2.15; // wall height
const RISE = 1.15;
const OVER = 0.2;
const PITCH = Math.atan(RISE / (D / 2));
const SLOPE = (D / 2 + OVER) / Math.cos(PITCH);
const EAVES_Z = D / 2 + OVER;
const EAVES_Y = H - OVER * Math.tan(PITCH);

const VIEWS: { from: [number, number, number]; at: [number, number, number] }[] = [
  { from: [-3.4, 2.1, 7.2], at: [-0.35, 1.25, 0.6] },
  { from: [-3.1, 3.5, 5.0], at: [-0.75, 1.95, 1.2] },
  { from: [3.2, 1.35, 5.6], at: [0.5, 2.0, 1.1] },
  { from: [6.6, 3.5, 5.2], at: [1.9, 0.95, 0.2] },
  { from: [-2.3, 6.0, 5.4], at: [0.0, 2.3, 0.6] },
];

const CYAN = new THREE.Color("#06b6d4");

/** A material that remembers what it looks like dirty and clean. */
interface Washable {
  material: THREE.MeshStandardMaterial;
  dirty: THREE.Color;
  clean: THREE.Color;
  roughDirty: number;
  roughClean: number;
  step: number;
}

function washable(
  step: number,
  dirty: string,
  clean: string,
  roughDirty: number,
  roughClean: number,
  extra: THREE.MeshStandardMaterialParameters = {},
): Washable {
  return {
    step,
    dirty: new THREE.Color(dirty),
    clean: new THREE.Color(clean),
    roughDirty,
    roughClean,
    material: new THREE.MeshStandardMaterial({
      color: dirty,
      roughness: roughDirty,
      emissive: CYAN,
      emissiveIntensity: 0,
      ...extra,
    }),
  };
}

function rows(kind: "brick" | "tile") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  const [rh, bw] = kind === "brick" ? [16, 42.67] : [32, 32];
  for (let r = 0; r * rh < 256; r++) {
    for (let i = -1; i < 9; i++) {
      const x = i * bw + (r % 2 ? bw / 2 : 0);
      const v = 236 + ((r * 7 + i * 13 + 40) % 19);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, r * rh, bw, rh);
      g.fillStyle = kind === "brick" ? "#cfd6dd" : "#b4bfca";
      g.fillRect(x, r * rh, 1.6, rh);
    }
    g.fillStyle = kind === "brick" ? "#cfd6dd" : "#a3b0bd";
    g.fillRect(0, r * rh, 256, kind === "brick" ? 1.6 : 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function useMaterials() {
  return useMemo(() => {
    const brick = rows("brick");
    brick.repeat.set(2.4, 2);
    const tile = rows("tile");
    tile.repeat.set(2.6, 1.5);
    const washed = {
      glass: washable(0, "#8d8f82", "#16456a", 0.85, 0.06, { metalness: 0.25 }),
      frames: washable(0, "#b9b7a4", "#ffffff", 0.8, 0.35),
      gutter: washable(1, "#75796b", "#27313f", 0.9, 0.3),
      fascia: washable(2, "#9da38a", "#ffffff", 0.9, 0.3),
      conRoof: washable(3, "#8f9a7c", "#bfeaf5", 0.9, 0.05, {
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      conGlass: washable(3, "#9aa08f", "#7fc7dc", 0.9, 0.05, {
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      conFrame: washable(3, "#b6b5a2", "#ffffff", 0.8, 0.35),
      solar: washable(4, "#77786f", "#0b2447", 0.95, 0.1, { metalness: 0.35 }),
      solarLine: washable(4, "#8c8c82", "#9fc4dd", 0.9, 0.3),
    };
    return {
      washed,
      wall: new THREE.MeshStandardMaterial({ color: "#eef1f4", map: brick, roughness: 0.92 }),
      gable: new THREE.MeshStandardMaterial({ color: "#eef1f4", roughness: 0.92 }),
      roof: new THREE.MeshStandardMaterial({ color: "#93a6b8", map: tile, roughness: 0.9 }),
      plaster: new THREE.MeshStandardMaterial({ color: "#f6f8fa", roughness: 0.95 }),
      door: new THREE.MeshStandardMaterial({ color: "#0f2c4a", roughness: 0.4 }),
      green: new THREE.MeshStandardMaterial({ color: "#cfdcd6", roughness: 1 }),
      leaf: new THREE.MeshStandardMaterial({
        color: "#8a5a2b",
        roughness: 1,
        side: THREE.DoubleSide,
      }),
      floor: new THREE.ShadowMaterial({ opacity: 0.13, color: "#0b2447" }),
    };
  }, []);
}

type Materials = ReturnType<typeof useMaterials>;

function Box({
  at,
  size,
  material,
  rotation = [0, 0, 0],
}: {
  at: [number, number, number];
  size: [number, number, number];
  material: THREE.Material;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={at} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** A framed window facing +z, with a sill. */
function Window({
  at,
  w,
  h,
  lights,
  m,
  turn = 0,
}: {
  at: [number, number, number];
  w: number;
  h: number;
  lights: number;
  m: Materials;
  turn?: number;
}) {
  const f = 0.045;
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh material={m.washed.glass.material} position={[0, 0, 0.02]}>
        <boxGeometry args={[w - f, h - f, 0.02]} />
      </mesh>
      <Box at={[0, h / 2, 0.03]} size={[w + f, f, 0.08]} material={m.washed.frames.material} />
      <Box at={[0, -h / 2, 0.03]} size={[w + f, f, 0.08]} material={m.washed.frames.material} />
      <Box
        at={[0, -h / 2 - 0.05, 0.07]}
        size={[w + 0.16, 0.04, 0.17]}
        material={m.washed.frames.material}
      />
      {Array.from({ length: lights + 1 }, (_, i) => (
        <Box
          key={i}
          at={[-w / 2 + (i * w) / lights, 0, 0.03]}
          size={[f, h, 0.08]}
          material={m.washed.frames.material}
        />
      ))}
      <Box
        at={[0, h * 0.22, 0.03]}
        size={[w, f * 0.7, 0.065]}
        material={m.washed.frames.material}
      />
    </group>
  );
}

function Leaves({ wash, m }: { wash: RefObject<number[]>; m: Materials }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 54;
  useFrame(() => {
    if (!ref.current) return;
    const gone = wash.current[1] ?? 0;
    for (let i = 0; i < count; i++) {
      // the vacuum works along the gutter from left to right
      const along = i / count;
      const lift = THREE.MathUtils.clamp((gone * 1.5 - along * 0.6) * 1.6, 0, 1);
      const j = Math.sin(i * 91.7) * 0.5;
      dummy.position.set(
        -W / 2 - 0.05 + along * (W + 0.1) + j * 0.05 - lift * 0.35,
        EAVES_Y + 0.055 + Math.abs(j) * 0.05 + lift * 0.75,
        EAVES_Z + 0.07 + Math.sin(i * 37.3) * 0.045 + lift * 0.25,
      );
      dummy.rotation.set(i * 1.7 + lift * 5, i * 2.9, j * 3 + lift * 4);
      dummy.scale.setScalar(Math.max(0.0001, (0.045 + Math.abs(j) * 0.05) * (1 - lift)));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, count]}
      material={m.leaf}
      frustumCulled={false}
    >
      <circleGeometry args={[1, 5]} />
    </instancedMesh>
  );
}

/**
 * Joins everything that shares a material into one mesh. The house is about two
 * hundred small parts; drawn one at a time they are what makes a phone stutter.
 */
function Joined({ children }: { children: ReactNode }) {
  const parts = useRef<THREE.Group>(null);
  const [joined, setJoined] = useState<THREE.Group | null>(null);
  useLayoutEffect(() => {
    const source = parts.current;
    if (!source) return;
    source.updateWorldMatrix(true, true);
    const home = source.matrixWorld.clone().invert();
    const piles = new Map<THREE.Material, { shapes: THREE.BufferGeometry[]; casts: boolean }>();
    source.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
      const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      const shape = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      shape.applyMatrix4(home.clone().multiply(mesh.matrixWorld));
      const pile = piles.get(mesh.material) ?? { shapes: [], casts: false };
      pile.shapes.push(shape);
      pile.casts ||= mesh.castShadow;
      piles.set(mesh.material, pile);
    });
    const group = new THREE.Group();
    piles.forEach(({ shapes, casts }, material) => {
      const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
      shapes.forEach((s) => s.dispose());
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
    setJoined(group);
    return () => group.children.forEach((o) => o instanceof THREE.Mesh && o.geometry.dispose());
  }, []);
  return joined ? <primitive object={joined} /> : <group ref={parts}>{children}</group>;
}

function House({ step, still }: PartProps) {
  const m = useMaterials();
  const wash = useRef([0, 0, 0, 0, 0]);
  const gable = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-D / 2, 0);
    s.lineTo(D / 2, 0);
    s.lineTo(0, RISE);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
  }, []);
  const gutter = useMemo(
    () => new THREE.CylinderGeometry(0.075, 0.075, W + 2 * OVER, 14, 1, true, Math.PI, Math.PI),
    [],
  );
  useEffect(() => () => void [gable, gutter].forEach((g) => g.dispose()), [gable, gutter]);
  useEffect(() => {
    m.washed.gutter.material.side = THREE.DoubleSide;
  }, [m]);

  const { invalidate } = useThree();
  useFrame((_, raw) => {
    const delta = Math.min(raw, 0.05);
    let moving = false;
    for (let i = 0; i < 5; i++) {
      const goal = step >= i ? 1 : 0;
      const now = wash.current[i] ?? 0;
      wash.current[i] = still ? goal : THREE.MathUtils.damp(now, goal, 1.7, delta);
      if (Math.abs(goal - now) > 0.004) moving = true;
    }
    for (const part of Object.values(m.washed)) {
      const k = wash.current[part.step] ?? 0;
      part.material.color.lerpColors(part.dirty, part.clean, k);
      part.material.roughness = THREE.MathUtils.lerp(part.roughDirty, part.roughClean, k);
      const lit = step === part.step ? 0.16 : 0;
      part.material.emissiveIntensity = THREE.MathUtils.damp(
        part.material.emissiveIntensity,
        lit,
        3,
        delta,
      );
      if (Math.abs(part.material.emissiveIntensity - lit) > 0.004) moving = true;
    }
    if (moving) invalidate();
  });

  const slopeMid: [number, number, number] = [
    0,
    EAVES_Y + (Math.sin(PITCH) * SLOPE) / 2 + 0.05,
    EAVES_Z - (Math.cos(PITCH) * SLOPE) / 2,
  ];
  const cx = W / 2;
  const [cw, cd, ch] = [1.55, 1.75, 1.05];
  const conPitch = Math.atan(0.42 / cw);
  const conLen = Math.hypot(0.42, cw) + 0.1;

  return (
    <group>
      <Leaves wash={wash} m={m} />
      <Joined>
        {/* walls and roof */}
        <mesh position={[0, H / 2, 0]} material={m.wall} castShadow receiveShadow>
          <boxGeometry args={[W, H, D]} />
        </mesh>
        <mesh
          geometry={gable}
          material={m.gable}
          position={[-W / 2, H, 0]}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
        />
        {[1, -1].map((side) => (
          <Box
            key={side}
            at={[0, slopeMid[1], slopeMid[2] * side]}
            size={[W + OVER * 2, 0.07, SLOPE + 0.04]}
            rotation={[PITCH * side, 0, 0]}
            material={m.roof}
          />
        ))}
        <Box at={[0, H + RISE + 0.07, 0]} size={[W + OVER * 2, 0.08, 0.16]} material={m.roof} />
        <Box at={[1.15, H + RISE + 0.12, -0.25]} size={[0.42, 0.85, 0.36]} material={m.wall} />
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[1.15 + x, H + RISE + 0.62, -0.25]} material={m.roof} castShadow>
            <cylinderGeometry args={[0.055, 0.07, 0.2, 14]} />
          </mesh>
        ))}

        {/* roofline: fascia, soffit, bargeboards, gutter, downpipe */}
        <Box
          at={[0, EAVES_Y - 0.05, EAVES_Z - 0.03]}
          size={[W + OVER * 2, 0.2, 0.05]}
          material={m.washed.fascia.material}
        />
        <Box
          at={[0, EAVES_Y - 0.14, EAVES_Z - OVER / 2 - 0.02]}
          size={[W + OVER * 2, 0.03, OVER]}
          material={m.washed.fascia.material}
        />
        {[-1, 1].flatMap((x) =>
          [1, -1].map((z) => (
            <Box
              key={`${x}${z}`}
              at={[x * (W / 2 + OVER), slopeMid[1] - 0.09, slopeMid[2] * z]}
              size={[0.045, 0.19, SLOPE]}
              rotation={[PITCH * z, 0, 0]}
              material={m.washed.fascia.material}
            />
          )),
        )}
        <mesh
          geometry={gutter}
          material={m.washed.gutter.material}
          position={[0, EAVES_Y + 0.05, EAVES_Z + 0.075]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        />
        <mesh
          position={[-W / 2 + 0.1, EAVES_Y / 2 - 0.06, D / 2 + 0.06]}
          material={m.washed.gutter.material}
          castShadow
        >
          <cylinderGeometry args={[0.04, 0.04, EAVES_Y - 0.2, 12]} />
        </mesh>
        <mesh
          position={[-W / 2 + 0.1, EAVES_Y - 0.1, D / 2 + 0.17]}
          rotation={[0.95, 0, 0]}
          material={m.washed.gutter.material}
        >
          <cylinderGeometry args={[0.04, 0.04, 0.3, 12]} />
        </mesh>

        {/* front windows, bay, door */}
        <Window at={[-0.85, 1.5, D / 2]} w={1.05} h={0.66} lights={3} m={m} />
        <Window at={[0.85, 1.5, D / 2]} w={0.8} h={0.66} lights={2} m={m} />
        <Box at={[-0.78, 0.24, D / 2 + 0.14]} size={[1.2, 0.48, 0.3]} material={m.wall} />
        <Box at={[-0.78, 1.06, D / 2 + 0.15]} size={[1.36, 0.07, 0.42]} material={m.roof} />
        <Window at={[-0.78, 0.78, D / 2 + 0.27]} w={1.14} h={0.52} lights={3} m={m} />
        <Window
          at={[-1.35, 0.78, D / 2 + 0.13]}
          w={0.26}
          h={0.52}
          lights={1}
          m={m}
          turn={-Math.PI / 2}
        />
        <Window
          at={[-0.21, 0.78, D / 2 + 0.13]}
          w={0.26}
          h={0.52}
          lights={1}
          m={m}
          turn={Math.PI / 2}
        />
        <Box
          at={[0.85, 0.5, D / 2 + 0.02]}
          size={[0.54, 0.98, 0.06]}
          material={m.washed.frames.material}
        />
        <Box at={[0.85, 0.48, D / 2 + 0.05]} size={[0.43, 0.9, 0.05]} material={m.door} />
        <mesh position={[0.85, 0.72, D / 2 + 0.08]} material={m.washed.glass.material}>
          <boxGeometry args={[0.2, 0.26, 0.01]} />
        </mesh>
        <Box at={[0.85, 0.03, D / 2 + 0.2]} size={[0.8, 0.06, 0.4]} material={m.plaster} />

        {/* conservatory */}
        <group position={[cx, 0, 0.12]}>
          <Box at={[cw / 2, 0.14, 0]} size={[cw, 0.28, cd]} material={m.wall} />
          {[-1, 1].map((z) => (
            <mesh
              key={z}
              position={[cw / 2, 0.28 + (ch - 0.28) / 2, (z * cd) / 2]}
              material={m.washed.conGlass.material}
            >
              <planeGeometry args={[cw, ch - 0.28]} />
            </mesh>
          ))}
          <mesh
            position={[cw, 0.28 + (ch - 0.28) / 2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={m.washed.conGlass.material}
          >
            <planeGeometry args={[cd, ch - 0.28]} />
          </mesh>
          {[0, 1, 2, 3].flatMap((i) =>
            [-1, 1].map((z) => (
              <Box
                key={`${i}${z}`}
                at={[(i * cw) / 3 + (i === 0 ? 0.03 : 0), ch / 2 + 0.12, (z * cd) / 2]}
                size={[0.055, ch - 0.24, 0.055]}
                material={m.washed.conFrame.material}
              />
            )),
          )}
          {[-1, 0, 1].map((i) => (
            <Box
              key={i}
              at={[cw, ch / 2 + 0.12, (i * cd) / 4]}
              size={[0.055, ch - 0.24, 0.055]}
              material={m.washed.conFrame.material}
            />
          ))}
          {[-1, 1].map((z) => (
            <Box
              key={z}
              at={[cw / 2, ch, (z * cd) / 2]}
              size={[cw + 0.06, 0.07, 0.07]}
              material={m.washed.conFrame.material}
            />
          ))}
          <Box
            at={[cw, ch, 0]}
            size={[0.08, 0.08, cd + 0.08]}
            material={m.washed.conFrame.material}
          />
          <group position={[cw / 2, ch + 0.24, 0]} rotation={[0, 0, -conPitch]}>
            <mesh material={m.washed.conRoof.material} castShadow>
              <boxGeometry args={[conLen, 0.025, cd + 0.08]} />
            </mesh>
            {[-2, -1, 0, 1, 2].map((i) => (
              <Box
                key={i}
                at={[0, 0.025, (i * cd) / 4]}
                size={[conLen, 0.04, 0.045]}
                material={m.washed.conFrame.material}
              />
            ))}
          </group>
        </group>

        {/* solar array, lying on the front slope */}
        <group position={[-0.42, slopeMid[1] + 0.04, slopeMid[2]]} rotation={[PITCH, 0, 0]}>
          {[0, 1, 2].flatMap((c) =>
            [0, 1].map((r) => (
              <group key={`${c}${r}`} position={[(c - 1) * 0.62, 0.065, (r - 0.5) * 0.68]}>
                <Box
                  at={[0, 0, 0]}
                  size={[0.59, 0.035, 0.65]}
                  material={m.washed.solarLine.material}
                />
                {[0, 1, 2].flatMap((x) =>
                  [0, 1, 2, 3].map((z) => (
                    <mesh
                      key={`${x}${z}`}
                      position={[(x - 1) * 0.185, 0.021, (z - 1.5) * 0.155]}
                      material={m.washed.solar.material}
                    >
                      <boxGeometry args={[0.178, 0.008, 0.148]} />
                    </mesh>
                  )),
                )}
              </group>
            )),
          )}
        </group>

        {/* garden */}
        {[-2.15, -2.5, -2.05].map((x, i) => (
          <mesh
            key={i}
            position={[x, 0.2 + i * 0.05, 1.5 - i * 0.62]}
            material={m.green}
            castShadow
          >
            <icosahedronGeometry args={[0.26 + i * 0.06, 4]} />
          </mesh>
        ))}
        <group position={[-2.6, 0, -0.9]}>
          <mesh position={[0, 0.55, 0]} material={m.plaster} castShadow>
            <cylinderGeometry args={[0.05, 0.08, 1.1, 10]} />
          </mesh>
          <mesh position={[0, 1.6, 0]} material={m.green} castShadow scale={[1, 1.25, 1]}>
            <icosahedronGeometry args={[0.66, 5]} />
          </mesh>
        </group>
      </Joined>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={m.floor} receiveShadow>
        <planeGeometry args={[30, 30]} />
      </mesh>
    </group>
  );
}

function Rig({ step, still, phone }: PartProps) {
  const { camera, size, invalidate } = useThree();
  const at = useRef(new THREE.Vector3(...VIEWS[0]!.at));
  const goal = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const t = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    // wide screens: the words sit on the left, so the house stands right of centre
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const { width: w, height: h } = size;
    if (w >= 1024) camera.setViewOffset(w, h, -w * 0.18, 0, w, h);
    else camera.clearViewOffset();
  }, [camera, size]);
  useFrame((state, raw) => {
    const delta = Math.min(raw, 0.05);
    t.current += still ? 0 : delta;
    const view = VIEWS[step] ?? VIEWS[0]!;
    look.set(...view.at);
    goal.set(...view.from).sub(look);
    // step back on narrow screens until the whole house fits across
    goal.multiplyScalar(THREE.MathUtils.clamp((1.16 * 1.5 * size.height) / size.width, 1.16, 1.6));
    const sway = still || phone ? 0 : Math.sin(t.current * 0.3) * 0.05 + state.pointer.x * 0.12;
    goal.applyAxisAngle(THREE.Object3D.DEFAULT_UP, sway).add(look);
    const k = still || first.current ? 1 : 1 - Math.exp(-2.4 * delta);
    first.current = false;
    camera.position.lerp(goal, k);
    at.current.lerp(look, k);
    camera.lookAt(at.current);
    if (camera.position.distanceTo(goal) > 0.004) invalidate();
  });
  return null;
}

/** Draws the first frames, keeps the shadow still after that, and wakes the scene on return. */
function Opening({ running, onDrawn }: Pick<HouseProps, "running" | "onDrawn">) {
  const { gl, invalidate } = useThree();
  const frames = useRef(0);
  useEffect(() => {
    if (running) invalidate();
  }, [running, invalidate]);
  useFrame(() => {
    if (frames.current > 6) return;
    frames.current += 1;
    // nothing that casts a shadow ever moves
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    if (frames.current === 4) onDrawn();
    invalidate();
  });
  return null;
}

export default function HouseScene({ running, onDrawn, ...props }: HouseProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, props.phone ? 1 : 1.5]}
      frameloop={running ? (props.phone ? "demand" : "always") : "never"}
      camera={{ position: VIEWS[0]!.from, fov: 32, near: 1, far: 40 }}
      gl={{ antialias: !props.phone, alpha: true }}
      resize={{ scroll: false }}
      style={{ touchAction: "pan-y" }}
    >
      <Environment resolution={128} frames={1}>
        <color attach="background" args={["#c9dcea"]} />
        <Lightformer
          form="rect"
          intensity={3}
          color="#ffffff"
          position={[-4, 5, 3]}
          scale={[5, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#8fd8ea"
          position={[5, 2, 3]}
          scale={[2, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#ffffff"
          position={[0, 2, 7]}
          scale={[8, 1, 1]}
        />
      </Environment>
      <directionalLight
        position={[-4.5, 7, 5]}
        intensity={2.1}
        color="#fff6e6"
        castShadow
        shadow-mapSize={props.phone ? [512, 512] : [1536, 1536]}
        shadow-normalBias={0.02}
        shadow-bias={-0.0004}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-far={20}
      />
      <Opening running={running} onDrawn={onDrawn} />
      <House {...props} />
      <Rig {...props} />
    </Canvas>
  );
}
