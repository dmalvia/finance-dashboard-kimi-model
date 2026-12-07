"use client";

import { useMemo, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  MeshReflectorMaterial,
  OrbitControls,
  Sparkles,
  Text,
} from "@react-three/drei";
import { animated, useSpring } from "@react-spring/three";
import { usd, type SalesRow } from "@/lib/sales";

const MAX_HEIGHT = 5; // world units for the tallest bar
const NEON = "#22d3ee"; // cyan
const NEON_BRIGHT = "#a5f3fc"; // hover
const ACCENT = "#a855f7"; // purple rim light
const SCENE_BG = "#0b0b12";

type RegionTotal = { region: string; sales: number };
type HoverInfo = { region: string; sales: number; x: number; y: number };

function Bar({
  data,
  x,
  height,
  index,
  hovered,
  onHover,
}: {
  data: RegionTotal;
  x: number;
  height: number;
  index: number;
  hovered: boolean;
  onHover: (info: HoverInfo | null) => void;
}) {
  // Spring: bars regrow from 0 whenever their height changes (region switch),
  // staggered left-to-right into a cascade.
  const { h } = useSpring({
    h: height,
    from: { h: 0 },
    reset: true,
    delay: index * 140,
    config: { tension: 120, friction: 22 },
  });

  const move = (e: ThreeEvent<PointerEvent>) =>
    onHover({
      region: data.region,
      sales: data.sales,
      x: e.nativeEvent.offsetX,
      y: e.nativeEvent.offsetY,
    });

  return (
    <group position={[x, 0, 0]}>
      {/* Unit-height box; the spring drives scale-y so it grows from the floor */}
      <animated.mesh
        position-y={h.to((v) => v / 2)}
        scale-y={h}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          move(e);
        }}
        onPointerMove={(e) => {
          if (hovered) move(e);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          onHover(null);
        }}
      >
        <boxGeometry args={[0.9, 1, 0.9]} />
        {/* Neon emissive material — glows under the cyan point light */}
        <meshStandardMaterial
          color="#164e63"
          emissive={hovered ? NEON_BRIGHT : NEON}
          emissiveIntensity={hovered ? 1.8 : 0.75}
          roughness={0.25}
          metalness={0.1}
        />
      </animated.mesh>

      {/* Region name floats just above the growing bar top */}
      <animated.group position-y={h.to((v) => v + 0.35)}>
        <Text
          fontSize={0.3}
          color={NEON_BRIGHT}
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.015}
          outlineColor={SCENE_BG}
        >
          {data.region}
        </Text>
      </animated.group>
    </group>
  );
}

export default function Sales3DChart({ rows }: { rows: SalesRow[] }) {
  const [hover, setHover] = useState<HoverInfo | null>(null);

  // Same aggregation as the 2D RegionChart: total sales per region.
  const regions = useMemo(() => {
    const byRegion = new Map<string, number>();
    for (const r of rows) {
      byRegion.set(r.region, (byRegion.get(r.region) ?? 0) + r.sales);
    }
    return [...byRegion.entries()]
      .map(([region, sales]) => ({ region, sales }))
      .sort((a, b) => b.sales - a.sales);
  }, [rows]);

  const maxSales = Math.max(...regions.map((r) => r.sales), 1);
  const spacing = 1.6;

  return (
    <div className="relative h-full w-full">
      <Canvas camera={{ position: [7, 4.2, 9.5], fov: 40 }}>
        <color attach="background" args={[SCENE_BG]} />
        <fog attach="fog" args={[SCENE_BG, 14, 30]} />

        {/* Cinematic lighting: cool ambient fill, key light, cyan + purple
            point lights for the neon rim contrast */}
        <ambientLight intensity={0.25} color="#93c5fd" />
        <directionalLight position={[5, 8, 5]} intensity={1.1} color="#e0f2fe" />
        <pointLight position={[0, 5, 0]} intensity={18} distance={16} color={NEON} />
        <pointLight position={[-6, 3, -5]} intensity={18} distance={14} color={ACCENT} />

        {regions.map((r, i) => (
          <Bar
            key={r.region}
            data={r}
            index={i}
            x={(i - (regions.length - 1) / 2) * spacing}
            height={(r.sales / maxSales) * MAX_HEIGHT}
            hovered={hover?.region === r.region}
            onHover={setHover}
          />
        ))}

        {/* Grounding shadows — re-rendered every frame to track the springs */}
        <ContactShadows
          position={[0, 0.02, 0]}
          opacity={0.55}
          scale={14}
          blur={2.4}
          far={4}
          frames={Infinity}
        />

        {/* Reflective floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <MeshReflectorMaterial
            blur={[300, 100]}
            resolution={1024}
            mixBlur={1}
            mixStrength={12}
            roughness={0.9}
            depthScale={1.2}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0a0a12"
            metalness={0.6}
            mirror={0.6}
          />
        </mesh>
        {/* Subtle sci-fi grid layered over the mirror */}
        <gridHelper args={[24, 24, "#155e75", "#0f2a38"]} position={[0, 0.01, 0]} />

        {/* Ambient particles for depth */}
        <Sparkles
          count={140}
          scale={[14, 6, 14]}
          position={[0, 3, 0]}
          size={2}
          speed={0.3}
          opacity={0.55}
          color="#67e8f9"
        />

        <OrbitControls
          makeDefault
          autoRotate
          autoRotateSpeed={0.8}
          enablePan={false}
          target={[0, 1.8, 0]}
          maxPolarAngle={Math.PI / 2 - 0.05}
        />
      </Canvas>

      {/* Hover tooltip: plain DOM in this component's own tree (no extra
          React root), tracking the cursor. */}
      {hover && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-cyan-500/30 bg-zinc-950/90 px-3 py-1.5 text-xs whitespace-nowrap shadow-lg shadow-cyan-500/10 backdrop-blur-sm"
          style={{
            left: hover.x,
            top: hover.y,
            transform: "translate(-50%, -130%)",
          }}
        >
          <span className="font-medium text-cyan-100">{hover.region}</span>
          <span className="ml-2 text-zinc-400">{usd(hover.sales)}</span>
        </div>
      )}
    </div>
  );
}
