export type EpsVisualKey =
  | "eps_beads"
  | "eps_clusters"
  | "cellular_structure"
  | "styrene_diagram"
  | "polymer_chain"
  | "raw_material"
  | "pre_expanded"
  | "moulded_eps"
  | "reactor"
  | "washing_unit"
  | "centrifuge"
  | "drying_unit"
  | "coating_unit"
  | "sieving_unit"
  | "storage_silos"
  | "packing_unit"
  | "factory_floor"
  | "quality_inspection"
  | "safety_equipment"
  | "eps_applications";

export const EPS_VISUAL_CATALOG: Array<{
  key: EpsVisualKey;
  title: string;
  caption: string;
  disclaimer?: string;
}> = [
  { key: "eps_beads", title: "Expanded Polystyrene Beads", caption: "Matte white low-density closed-cell EPS spheres." },
  { key: "eps_clusters", title: "EPS Bead Cluster", caption: "Aggregated expanded beads showing inter-bead packing." },
  { key: "cellular_structure", title: "Closed-Cell Cellular Structure", caption: "Polyhedral thin polymer walls trapping still air pockets." },
  { key: "styrene_diagram", title: "Styrene Monomer (Educational)", caption: "Simplified educational visual of a monomer unit.", disclaimer: "Simplified educational schematic — not literal molecular scale." },
  { key: "polymer_chain", title: "Polystyrene Polymer Chain", caption: "Repeating conceptual monomer chain illustration.", disclaimer: "Simplified educational schematic pending scientific review." },
  { key: "raw_material", title: "Raw Expandable Resin Beads", caption: "Small, dense unexpanded beads prior to thermal expansion." },
  { key: "pre_expanded", title: "Pre-Expanded EPS Beads", caption: "Expanded matte spheres ready for silo stabilization." },
  { key: "moulded_eps", title: "Moulded EPS Components", caption: "Fused cellular foam blocks and protective shapes." },
  { key: "reactor", title: "Industrial Reactor Vessel", caption: "Conceptual processing reactor vessel.", disclaimer: "Educational illustration — pending EPACK equipment verification." },
  { key: "washing_unit", title: "Washing Equipment", caption: "Conceptual bead washing and rinsing stage.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "centrifuge", title: "Centrifuge Dewatering Unit", caption: "Conceptual mechanical dewatering separator.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "drying_unit", title: "Drying Equipment", caption: "Conceptual fluidized-air moisture removal unit.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "coating_unit", title: "Coating Equipment", caption: "Conceptual surface treatment mixing unit.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "sieving_unit", title: "Sieving & Classification Deck", caption: "Conceptual multi-mesh bead fraction classifier.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "storage_silos", title: "Ventilated Storage Silos", caption: "Holding silos for bead stabilization and aging.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "packing_unit", title: "Packing & Dispatch Station", caption: "Protective bundling and palletizing area.", disclaimer: "Educational illustration — pending EPACK verification." },
  { key: "factory_floor", title: "Conceptual EPS Factory Floor", caption: "High-level industrial plant layout overview.", disclaimer: "Educational illustration — not an official EPACK plant blueprint." },
  { key: "quality_inspection", title: "Quality Inspection Station", caption: "Visual fusion, dimensional, and surface verification.", disclaimer: "Educational illustration — pending EPACK QC standards." },
  { key: "safety_equipment", title: "Industrial Safety & PPE", caption: "General workplace protective equipment readiness." },
  { key: "eps_applications", title: "EPS Industrial Applications", caption: "Appliance packaging, cold-chain boxes, and building insulation." },
];
