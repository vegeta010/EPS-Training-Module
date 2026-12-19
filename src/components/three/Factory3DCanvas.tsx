"use client";

import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

export interface FactoryZone {
  id: string;
  name: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  purpose: string;
  keyPoints: string[];
  safety: string;
  lessonUrl: string;
  assetKey: string;
}

export const EDUCATIONAL_FACTORY_ZONES: FactoryZone[] = [
  {
    id: "silos",
    name: "Storage & Aging Silos",
    position: [-3.4, 0.9, -1.1],
    size: [1.3, 1.8, 1.3],
    color: "#246BFD",
    purpose: "Conceptual holding chambers where pre-expanded EPS beads cool and equalize internal pressure.",
    keyPoints: [
      "Ventilated storage supports uniform bead stabilization before moulding.",
      "Replace with actual EPACK silo capacities and retention SOPs once approved.",
    ],
    safety: "Keep access aisles clear of loose beads (slip hazard) and follow posted static/ventilation signage.",
    lessonUrl: "/lessons/les_level05_2",
    assetKey: "storage_silos",
  },
  {
    id: "reactor",
    name: "Expansion / Reactor Unit",
    position: [-1.1, 0.85, -1.1],
    size: [1.5, 1.7, 1.4],
    color: "#41D9FF",
    purpose: "Conceptual controlled heating vessel transforming dense raw resin beads into lightweight expanded beads.",
    keyPoints: [
      "Expansion converts raw resin beads into closed-cell cellular spheres.",
      "Exact steam/temperature settings must ONLY come from official EPACK SOPs.",
    ],
    safety: "Authorized operators only. Observe hot-surface guards and lockout/tagout protocols.",
    lessonUrl: "/lessons/les_level05_1",
    assetKey: "reactor",
  },
  {
    id: "wash_dry",
    name: "Wash, Dewater & Dry Line",
    position: [1.3, 0.65, -1.1],
    size: [1.6, 1.3, 1.3],
    color: "#2F80ED",
    purpose: "Conceptual mechanical dewatering (centrifuge) and drying zone for clean, dry bead handling.",
    keyPoints: [
      "Removes surface moisture prior to classification and storage.",
      "Placeholder educational unit until EPACK line equipment specs are uploaded.",
    ],
    safety: "Never bypass rotating equipment guards or attempt unscheduled adjustments.",
    lessonUrl: "/lessons/les_level04_1",
    assetKey: "drying_unit",
  },
  {
    id: "sieve_coat",
    name: "Sieving & Coating Deck",
    position: [3.4, 0.6, -1.1],
    size: [1.3, 1.2, 1.3],
    color: "#38BDF8",
    purpose: "Conceptual screening deck sorting bead size fractions and applying approved surface treatments.",
    keyPoints: [
      "Ensures uniform bead distribution for consistent moulded performance.",
      "Equipment parameters await EPACK technical approval.",
    ],
    safety: "Use designated zone PPE and report abnormal vibration or spills promptly.",
    lessonUrl: "/lessons/les_level04_1",
    assetKey: "sieving_unit",
  },
  {
    id: "moulding",
    name: "Moulding & Fusion Bay",
    position: [-1.8, 0.75, 1.4],
    size: [2.2, 1.5, 1.5],
    color: "#246BFD",
    purpose: "Fuses stabilized pre-expanded beads inside shaped cavities or block moulds into finished EPS products.",
    keyPoints: [
      "Produces protective appliance buffers, cold-chain crates, and insulation boards.",
      "Cycle parameters belong exclusively to approved EPACK SOP manuals.",
    ],
    safety: "Maintain safe clearances around moving press platens and steam piping.",
    lessonUrl: "/lessons/les_level05_2",
    assetKey: "moulded_eps",
  },
  {
    id: "qc_pack",
    name: "QC Inspection & Packing",
    position: [1.5, 0.6, 1.4],
    size: [2.1, 1.2, 1.5],
    color: "#25C481",
    purpose: "Visual fusion inspection, dimensional verification, and protective packing for warehouse dispatch.",
    keyPoints: [
      "Inspects for clean fusion, intact edges, and dimensional conformance.",
      "Segregate suspect parts and escalate to Quality Control.",
    ],
    safety: "Practice safe stacking heights and clear emergency exits at all times.",
    lessonUrl: "/lessons/les_level06_1",
    assetKey: "quality_inspection",
  },
];

export default function Factory3DCanvas({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Canvas camera={{ position: [0, 5.8, 6.8], fov: 40 }} dpr={[1, 1.5]}>
      <color attach="background" args={["#070B12"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[6, 10, 5]} intensity={1.2} />
      <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#41D9FF" />

      {/* Industrial Floor Plate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[10.5, 6.2]} />
        <meshStandardMaterial color="#0F1827" roughness={0.9} />
      </mesh>
      <gridHelper args={[10.5, 20, "#246BFD", "#1A2940"]} position={[0, 0.02, 0]} />

      {/* Safe Pedestrian Walkway Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0.15]}>
        <planeGeometry args={[9.4, 0.45]} />
        <meshStandardMaterial color="#25C481" transparent opacity={0.35} />
      </mesh>

      {EDUCATIONAL_FACTORY_ZONES.map((zone) => {
        const active = zone.id === selectedId;
        return (
          <group
            key={zone.id}
            position={zone.position}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(zone.id);
            }}
          >
            <mesh>
              <boxGeometry args={zone.size} />
              <meshStandardMaterial
                color={active ? "#41D9FF" : zone.color}
                roughness={0.55}
                metalness={0.35}
                emissive={active ? "#246BFD" : "#000000"}
                emissiveIntensity={active ? 0.45 : 0}
              />
            </mesh>
            {active && (
              <mesh position={[0, -zone.size[1] / 2 + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.95, 1.12, 32]} />
                <meshBasicMaterial color="#41D9FF" />
              </mesh>
            )}
          </group>
        );
      })}

      <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.2} minDistance={4.5} maxDistance={12} />
    </Canvas>
  );
}
