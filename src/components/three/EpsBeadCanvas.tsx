"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

export type BeadStage = "raw" | "pre_expanded" | "moulded";

function createMatteCellularBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#b8b8b8";
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random cellular micro-facets so EPS beads look matte & porous, not glossy pearls
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 9;
    const shade = Math.floor(155 + rand() * 85);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fill();
    ctx.strokeStyle = "rgba(90,98,110,0.35)";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function BeadClusterMesh({ stage, cutaway }: { stage: BeadStage; cutaway: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const bumpTex = useMemo(() => createMatteCellularBumpTexture(), []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
    }
  });

  const positions = useMemo(() => {
    const pts: Array<[number, number, number, number]> = [];
    if (stage === "raw") {
      // Compact dense cluster of small raw beads
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            if (cutaway && x > 0 && y > 0 && z > 0) continue;
            pts.push([x * 0.52, y * 0.52, z * 0.52, 0.24]);
          }
        }
      }
    } else if (stage === "pre_expanded") {
      // Larger expanded matte cellular spheres
      const coords: Array<[number, number, number]> = [
        [0, 0, 0],
        [1.05, 0.1, 0.1],
        [-1.05, -0.1, 0.15],
        [0.1, 1.05, -0.1],
        [-0.15, -1.05, 0.05],
        [0.15, 0.15, 1.05],
        [-0.1, -0.1, -1.05],
        [0.75, 0.78, 0.72],
        [-0.78, 0.76, -0.7],
        [0.76, -0.76, -0.72],
        [-0.74, -0.75, 0.74],
      ];
      for (const [x, y, z] of coords) {
        if (cutaway && x > 0.2 && y > 0.2 && z > 0.2) continue;
        pts.push([x, y, z, 0.56]);
      }
    } else {
      // Moulded tightly fused cubic block of beads
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            if (cutaway && x === 1 && y === 1 && z === 1) continue;
            pts.push([x * 0.78, y * 0.78, z * 0.78, 0.49]);
          }
        }
      }
    }
    return pts;
  }, [stage, cutaway]);

  const materialColor = stage === "raw" ? "#C5D0DF" : "#E5EAF1";
  const roughness = stage === "raw" ? 0.62 : 0.94; // High roughness ensures realistic matte foam!

  return (
    <group ref={groupRef}>
      {positions.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 24, 24]} />
          <meshStandardMaterial
            color={materialColor}
            roughness={roughness}
            metalness={0.02}
            bumpMap={bumpTex}
            bumpScale={stage === "raw" ? 0.015 : 0.045}
          />
        </mesh>
      ))}
      {stage === "moulded" && (
        <mesh>
          <boxGeometry args={[2.35, 2.35, 2.35]} />
          <meshStandardMaterial
            color="#41D9FF"
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>
      )}
    </group>
  );
}

export default function EpsBeadCanvas({
  stage,
  cutaway,
}: {
  stage: BeadStage;
  cutaway: boolean;
}) {
  return (
    <Canvas camera={{ position: [0, 1.4, 4.3], fov: 42 }} dpr={[1, 1.5]}>
      <color attach="background" args={["#070B12"]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 6, 4]} intensity={1.15} color="#F5F7FA" />
      <directionalLight position={[-4, -3, -4]} intensity={0.5} color="#41D9FF" />
      <BeadClusterMesh stage={stage} cutaway={cutaway} />
      <OrbitControls enablePan={false} minDistance={2.5} maxDistance={7.5} />
    </Canvas>
  );
}
