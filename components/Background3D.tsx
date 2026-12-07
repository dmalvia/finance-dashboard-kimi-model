"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial, Sparkles, Stars } from "@react-three/drei";
import type { Group } from "three";

type MouseRef = { current: { x: number; y: number } };

/** Camera drifts gently toward the cursor (window-level tracking, since the
 *  canvas itself is pointer-events-none). */
function Rig({ mouse }: { mouse: MouseRef }) {
  useFrame(({ camera }, delta) => {
    const k = Math.min(1, delta * 1.5); // exponential smoothing
    camera.position.x += (mouse.current.x * 1.6 - camera.position.x) * k;
    camera.position.y += (2.2 + mouse.current.y * 0.8 - camera.position.y) * k;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** Slowly undulating wireframe terrain — the "digital workspace" floor. */
function Terrain() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.2, 0]}>
      <planeGeometry args={[34, 34, 72, 72]} />
      <MeshDistortMaterial
        distort={0.45}
        speed={1.1}
        wireframe
        transparent
        opacity={0.32}
        color="#1e1b4b"
        emissive="#4338ca"
        emissiveIntensity={0.5}
      />
    </mesh>
  );
}

/** Deep starfield + sparse cyan dust drifting in the foreground. */
function Starfield() {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.008;
  });
  return (
    <group ref={ref}>
      <Stars
        radius={90}
        depth={45}
        count={1400}
        factor={2.4}
        saturation={0}
        fade
        speed={0.6}
      />
      <Sparkles
        count={70}
        scale={[26, 10, 26]}
        position={[0, 2, 0]}
        size={1.6}
        speed={0.25}
        opacity={0.28}
        color="#67e8f9"
      />
    </group>
  );
}

export default function Background3D() {
  const mouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 2.2, 9], fov: 55 }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Transparent clear color: the page gradient shows through */}
        <ambientLight intensity={0.4} color="#818cf8" />
        <pointLight position={[-6, 4, -6]} intensity={12} distance={22} color="#a855f7" />
        <pointLight position={[6, 3, 4]} intensity={10} distance={20} color="#22d3ee" />
        <Starfield />
        <Terrain />
        <Rig mouse={mouse} />
      </Canvas>
    </div>
  );
}
