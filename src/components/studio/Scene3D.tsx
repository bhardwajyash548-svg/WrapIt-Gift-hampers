"use client";

import { ContactShadows, OrbitControls, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { boxFinish, thumb, type CameraPreset, type StudioBox, type StudioItem } from "./types";

// Inner box dimensions (world units)
const W = 3.0;
const D = 2.0;
const H = 0.85;
const T = 0.06;
const CELL_W = W / 3;
const CELL_D = D / 2;

export function slotPosition(slot: number): [number, number] {
  const col = slot % 3;
  const row = Math.floor(slot / 3);
  return [(col - 1) * CELL_W, (row - 0.5) * CELL_D];
}

const PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  studio: { pos: [4.4, 3.7, 4.8], target: [0, 0.25, 0] },
  flatlay: { pos: [0, 6.6, 0.001], target: [0, 0, 0] },
  card: { pos: [2.2, 1.15, 3.35], target: [1.05, 0.35, 1.42] },
};

type Props = {
  box: StudioBox;
  items: StudioItem[];
  preset: CameraPreset;
  reducedMotion: boolean;
  cardText: string;
};

export default function Scene3D(props: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: PRESETS.studio.pos, fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-label={`3D preview: ${props.box.name} with ${props.items.length} items`}
      role="img"
    >
      <color attach="background" args={["#F3EDE4"]} />
      <hemisphereLight args={["#FFF8EE", "#C9B8A0", 0.9]} />
      <directionalLight
        position={[4, 7, 3]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <spotLight position={[-5, 5, -2]} intensity={18} angle={0.5} penumbra={1} color="#FFE6C4" />

      <GiftBox box={props.box} />
      {props.items.map((item, slot) => (
        <DroppingItem key={item.id} item={item} slot={slot} reducedMotion={props.reducedMotion} />
      ))}
      <GiftCard text={props.cardText} accent={props.box.accentHex} />

      <ContactShadows position={[0, -0.001, 0]} opacity={0.45} scale={12} blur={2.6} far={3} color="#3A2C22" />
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#EFE6D8" roughness={1} />
      </mesh>
      <CameraRig preset={props.preset} reducedMotion={props.reducedMotion} />
    </Canvas>
  );
}

/* --------------------------------- Camera --------------------------------- */

function CameraRig({ preset, reducedMotion }: { preset: CameraPreset; reducedMotion: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const animating = useRef(true);
  const goal = useMemo(() => ({ pos: new THREE.Vector3(...PRESETS[preset].pos), target: new THREE.Vector3(...PRESETS[preset].target) }), [preset]);

  useEffect(() => {
    animating.current = true;
    if (reducedMotion && controls.current) {
      camera.position.copy(goal.pos);
      controls.current.target.copy(goal.target);
      controls.current.update();
      animating.current = false;
    }
  }, [goal, reducedMotion, camera]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!animating.current || !c) return;
    const k = 1 - Math.pow(0.0025, dt); // frame-rate independent easing
    camera.position.lerp(goal.pos, k);
    c.target.lerp(goal.target, k);
    c.update();
    if (camera.position.distanceTo(goal.pos) < 0.01 && c.target.distanceTo(goal.target) < 0.01) animating.current = false;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      minDistance={2}
      maxDistance={11}
      maxPolarAngle={Math.PI / 2.1}
      onStart={() => (animating.current = false)}
    />
  );
}

/* --------------------------------- The box --------------------------------- */

function useBoxMaterials(box: StudioBox) {
  const finish = boxFinish(box.slug, box.material);
  return useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      color: box.colorHex,
      roughness: finish === "kraft" ? 0.92 : finish === "noir" ? 0.42 : 0.78,
      metalness: 0,
      clearcoat: finish === "noir" ? 0.35 : 0,
      clearcoatRoughness: 0.4,
      sheen: finish === "linen" ? 0.6 : 0,
      sheenColor: new THREE.Color("#FFFFFF"),
    });
    const tissue = new THREE.MeshStandardMaterial({ color: finish === "noir" ? "#2C2724" : "#F7F1E8", roughness: 1 });
    const accent = new THREE.MeshStandardMaterial({
      color: box.accentHex,
      roughness: finish === "kraft" ? 0.7 : 0.28,
      metalness: finish === "kraft" ? 0 : 0.85,
    });
    return { body, tissue, accent, finish };
  }, [box.colorHex, box.accentHex, finish]);
}

function GiftBox({ box }: { box: StudioBox }) {
  const m = useBoxMaterials(box);
  const group = useRef<THREE.Group>(null);
  // A gentle "settle" whenever the box type changes
  const swap = useRef(0);
  useEffect(() => {
    swap.current = 1;
  }, [box.id]);
  useFrame((_, dt) => {
    if (!group.current) return;
    swap.current = Math.max(0, swap.current - dt * 2.2);
    const s = 1 + Math.sin(swap.current * Math.PI) * 0.035;
    group.current.scale.set(s, s, s);
  });

  const wall = (args: [number, number, number], pos: [number, number, number]) => (
    <mesh castShadow receiveShadow position={pos} material={m.body}>
      <boxGeometry args={args} />
    </mesh>
  );

  return (
    <group ref={group}>
      {/* Base & walls */}
      {wall([W + 2 * T, T, D + 2 * T], [0, T / 2, 0])}
      {wall([W + 2 * T, H, T], [0, H / 2, D / 2 + T / 2])}
      {wall([W + 2 * T, H, T], [0, H / 2, -D / 2 - T / 2])}
      {wall([T, H, D], [W / 2 + T / 2, H / 2, 0])}
      {wall([T, H, D], [-W / 2 - T / 2, H / 2, 0])}
      {/* Tissue lining */}
      <mesh position={[0, T + 0.002, 0]} rotation-x={-Math.PI / 2} receiveShadow material={m.tissue}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* Slot dividers (subtle) */}
      {[-CELL_W / 2, CELL_W / 2].map((x) => (
        <mesh key={x} position={[x, T + 0.03, 0]} material={m.tissue} receiveShadow>
          <boxGeometry args={[0.012, 0.05, D]} />
        </mesh>
      ))}
      <mesh position={[0, T + 0.03, 0]} material={m.tissue} receiveShadow>
        <boxGeometry args={[W, 0.05, 0.012]} />
      </mesh>
      {/* Ribbon band on the front & a rim trim */}
      <mesh position={[0, H * 0.55, D / 2 + T + 0.004]} material={m.accent}>
        <boxGeometry args={[W + 2 * T + 0.01, 0.09, 0.008]} />
      </mesh>
      <mesh position={[0, H * 0.55, -D / 2 - T - 0.004]} material={m.accent}>
        <boxGeometry args={[W + 2 * T + 0.01, 0.09, 0.008]} />
      </mesh>

      {/* Lid leaning behind */}
      <group position={[0, 0.9, -D / 2 - 0.62]} rotation={[-0.38, 0, 0]}>
        <mesh castShadow receiveShadow material={m.body}>
          <boxGeometry args={[W + 0.22, 0.1, D + 0.22]} />
        </mesh>
        <mesh position={[0, 0.055, 0]} material={m.accent}>
          <boxGeometry args={[0.16, 0.012, D + 0.23]} />
        </mesh>
        <mesh position={[0, 0.055, 0]} material={m.accent}>
          <boxGeometry args={[W + 0.23, 0.012, 0.16]} />
        </mesh>
        {/* bow */}
        <mesh position={[-0.18, 0.13, 0]} rotation={[0, 0, 0.5]} material={m.accent} castShadow>
          <torusGeometry args={[0.16, 0.045, 12, 32]} />
        </mesh>
        <mesh position={[0.18, 0.13, 0]} rotation={[0, 0, -0.5]} material={m.accent} castShadow>
          <torusGeometry args={[0.16, 0.045, 12, 32]} />
        </mesh>
      </group>
    </group>
  );
}

/* --------------------------------- Items --------------------------------- */

function useSpringDrop(target: THREE.Vector3, reducedMotion: boolean, delay: number) {
  const ref = useRef<THREE.Group>(null);
  const state = useRef({ x: target.x, z: target.z, y: reducedMotion ? target.y : target.y + 3.2, v: 0, t: 0, rot: reducedMotion ? 0 : (Math.random() - 0.5) * 0.9 });
  useFrame((_, rawDt) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const s = state.current;
    s.t += dt;
    if (s.t > delay) {
      // Damped spring toward the slot: a soft landing with a slight bounce.
      const k = 90;
      const c = 11;
      s.v += (-(s.y - target.y) * k - s.v * c) * dt;
      s.y += s.v * dt;
      s.rot += -s.rot * Math.min(1, dt * 6);
    }
    // Glide sideways when the slot changes (e.g. an earlier item was removed).
    const glide = reducedMotion ? 1 : Math.min(1, dt * 8);
    s.x += (target.x - s.x) * glide;
    s.z += (target.z - s.z) * glide;
    g.position.set(s.x, s.y, s.z);
    g.rotation.y = s.rot;
  });
  return ref;
}

function DroppingItem({ item, slot, reducedMotion }: { item: StudioItem; slot: number; reducedMotion: boolean }) {
  const [x, z] = slotPosition(slot);
  const target = useMemo(() => new THREE.Vector3(x, T, z), [x, z]);
  const ref = useSpringDrop(target, reducedMotion, 0);
  return (
    <group ref={ref}>
      <Suspense fallback={<ItemBody item={item} />}>
        <TexturedItem item={item} />
      </Suspense>
    </group>
  );
}

function ItemBody({ item, label }: { item: StudioItem; label?: THREE.Texture }) {
  const color = item.accentHex;
  const labelMat = label ? <meshStandardMaterial map={label} roughness={0.6} /> : <meshStandardMaterial color={color} roughness={0.6} />;
  switch (item.shape) {
    case "JAR":
      return (
        <group>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.5, 40]} />
            <meshPhysicalMaterial color={color} roughness={0.15} transmission={0.25} thickness={0.4} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 0.08, 40]} />
            <meshStandardMaterial color="#B68D40" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.581, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.24, 40]} />
            {labelMat}
          </mesh>
        </group>
      );
    case "TIN":
      return (
        <group>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.36, 48]} />
            <meshStandardMaterial color={color} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.362, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.32, 48]} />
            {labelMat}
          </mesh>
        </group>
      );
    case "BOTTLE":
      return (
        <group>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.18, 0.72, 32]} />
            <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.1, 0.22, 24]} />
            <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.06, 24]} />
            <meshStandardMaterial color="#B68D40" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.36, 0.181]}>
            <planeGeometry args={[0.28, 0.34]} />
            {labelMat}
          </mesh>
        </group>
      );
    case "CANDLE":
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.44, 48]} />
            <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.02, 48]} />
            <meshStandardMaterial color="#F6EFE2" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.08, 8]} />
            <meshStandardMaterial color="#2A2420" />
          </mesh>
          <mesh position={[0, 0.2, 0.301]}>
            <planeGeometry args={[0.34, 0.22]} />
            {labelMat}
          </mesh>
        </group>
      );
    case "BAR":
      return (
        <group>
          <RoundedBox args={[0.82, 0.12, 0.5]} radius={0.02} position={[0, 0.06, -0.08]} castShadow>
            <meshStandardMaterial color={color} roughness={0.7} />
          </RoundedBox>
          <RoundedBox args={[0.82, 0.12, 0.5]} radius={0.02} position={[0, 0.18, 0.06]} rotation-y={0.08} castShadow>
            <meshStandardMaterial color={color} roughness={0.7} />
          </RoundedBox>
          <mesh position={[0, 0.242, 0.06]} rotation={[-Math.PI / 2, 0, 0.08]}>
            <planeGeometry args={[0.74, 0.42]} />
            {labelMat}
          </mesh>
        </group>
      );
    case "POUCH":
      return (
        <group>
          <RoundedBox args={[0.62, 0.62, 0.3]} radius={0.06} position={[0, 0.31, 0]} castShadow>
            <meshStandardMaterial color={color} roughness={0.85} />
          </RoundedBox>
          <mesh position={[0, 0.32, 0.152]}>
            <planeGeometry args={[0.5, 0.42]} />
            {labelMat}
          </mesh>
        </group>
      );
    default:
      return (
        <group>
          <RoundedBox args={[0.8, 0.3, 0.8]} radius={0.03} position={[0, 0.15, 0]} castShadow>
            <meshStandardMaterial color={color} roughness={0.65} />
          </RoundedBox>
          <mesh position={[0, 0.302, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.7, 0.7]} />
            {labelMat}
          </mesh>
        </group>
      );
  }
}

function TexturedItem({ item }: { item: StudioItem }) {
  const tex = useTexture(thumb(item.imageUrl, 384), (t) => {
    const texture = Array.isArray(t) ? t[0] : t;
    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
    }
  });
  return <ItemBody item={item} label={tex} />;
}

/* --------------------------------- Gift card --------------------------------- */

function GiftCard({ text, accent }: { text: string; accent: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#FBF8F3";
    ctx.fillRect(0, 0, 768, 512);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 720, 464);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(40, 40, 688, 432);
    ctx.fillStyle = "#1E1916";
    ctx.textAlign = "center";
    ctx.font = "italic 300 64px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText("For you", 384, 150);
    ctx.font = "400 30px 'Cormorant Garamond', Georgia, serif";
    // Wrap the card text
    const words = (text || "A little something, chosen with care.").split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 600 && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    lines.slice(0, 5).forEach((l, i) => ctx.fillText(l, 384, 230 + i * 42));
    ctx.fillStyle = accent;
    ctx.font = "500 20px sans-serif";
    ctx.fillText("W R A P I T", 384, 450);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [text, accent]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group position={[1.05, 0.32, D / 2 + T + 0.33]} rotation={[-0.32, -0.18, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.96, 0.64, 0.012]} />
        <meshStandardMaterial color="#FBF8F3" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.0065]}>
        <planeGeometry args={[0.96, 0.64]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>
    </group>
  );
}
