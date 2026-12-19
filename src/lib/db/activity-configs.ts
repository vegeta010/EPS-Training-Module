/**
 * Playable interactive configuration builder for EPACK EPS Academy Activities (ACTIVITY01–ACTIVITY12).
 * Merges metadata from epack_antigravity_seed_data.json with the structured payloads expected by
 * ActivityEngine.tsx, EpsGameEngine.tsx, and /api/activities/[id]/submit/route.ts.
 * Strictly grounded in supplied EPACK documents — never invents machine specs or QC tolerances.
 */

export interface SeedActivityInput {
  id: string;
  external_activity_id?: string;
  slug: string;
  activity_type: string;
  config: Record<string, unknown>;
}

const PLAYABLE_ACTIVITY_PAYLOADS: Record<string, Record<string, unknown>> = {
  // ACTIVITY01 — EPS Bead Identifier (game_bead_id)
  act_activity01: {
    rounds: [
      {
        id: "c1",
        assetKey: "raw_material",
        clue: "Small, dense, translucent-to-white unexpanded resin spheres impregnated with pentane before steam expansion.",
        options: [
          "Raw Unexpanded Bead",
          "Pre-Expanded Bead",
          "Moulded Closed-Cell EPS",
          "Non-EPS Foam (XPS / EPE)",
        ],
        correctIndex: 0,
        explanation:
          "Raw expandable EPS resin beads are dense, compact spheres containing dissolved pentane prior to steam pre-expansion.",
      },
      {
        id: "c2",
        assetKey: "pre_expanded",
        clue: "Individual puffed matte white spheres with low bulk density after controlled steam pre-expansion, ready for silo aging.",
        options: [
          "Raw Unexpanded Bead",
          "Pre-Expanded Bead",
          "Graphite EPS",
          "Non-EPS Foam (XPS / EPE)",
        ],
        correctIndex: 1,
        explanation:
          "Pre-expanded beads have expanded into lightweight, matte closed-cell spheres held in ventilated silos before moulding.",
      },
      {
        id: "c3",
        assetKey: "moulded_eps",
        clue: "Rigid white foam block showing fused polyhedral bead boundaries trapping still air in sealed cells.",
        options: [
          "Raw Unexpanded Bead",
          "Pre-Expanded Bead",
          "Moulded Closed-Cell EPS",
          "Coloured EPS",
        ],
        correctIndex: 2,
        explanation:
          "Moulded closed-cell EPS is formed when pre-expanded beads soften and weld together across polyhedral boundaries inside a steam mould.",
      },
      {
        id: "c4",
        assetKey: "cellular_structure",
        clue: "Grey-toned EPS product family from the EPACK Oct 2025 catalogue incorporating graphite for enhanced building thermal insulation.",
        options: [
          "White EPS",
          "Graphite EPS (Grey EPS)",
          "Raw Unexpanded Bead",
          "Non-EPS Foam (XPS / EPE)",
        ],
        correctIndex: 1,
        explanation:
          "Graphite EPS (Grey EPS) is one of the five EPACK Oct 2025 brochure product families, designed for enhanced thermal insulation.",
      },
      {
        id: "c5",
        assetKey: "eps_clusters",
        clue: "Pigmented expandable polystyrene bead family listed in EPACK's Oct 2025 catalogue for colour-coded or design foam parts.",
        options: [
          "Raw Unexpanded Bead",
          "Graphite EPS",
          "Coloured EPS",
          "Non-EPS Foam (XPS / EPE)",
        ],
        correctIndex: 2,
        explanation:
          "Coloured EPS appears on EPACK's Oct 2025 Product Catalogue contact sheet alongside White, Graphite, Fast Cycle, and Recycled EPS.",
      },
      {
        id: "c6",
        assetKey: "eps_applications",
        clue: "Continuous extruded or flexible sheet foam with smooth uniform cell extrusion and NO fused spherical bead boundaries.",
        options: [
          "Pre-Expanded Bead",
          "Moulded Closed-Cell EPS",
          "Coloured EPS",
          "Non-EPS (XPS / EPE comparison)",
        ],
        correctIndex: 3,
        explanation:
          "Unlike EPS (which always shows fused bead boundaries), non-EPS foams such as XPS or flexible EPE lack moulded bead interfaces.",
      },
    ],
  },

  // ACTIVITY02 — Grade Detective (knowledge_recall)
  act_activity02: {
    cards: [
      {
        id: "gd1",
        lessonRef: "LESSON04 • Table B (Prime Grades)",
        prompt:
          "Case 1: Identify the Prime Grade with the coarsest bead size range of 1.35–2.20 mm (packed in 25 kg / 850 kg).",
        answer:
          "Grade 221 — Prime Grade, Bead Size 1.35–2.20 mm, Single Prime Cut, 25 kg / 850 kg (Source: Bead Size & Density - Sheet1 (1).pdf, Table 2).",
      },
      {
        id: "gd2",
        lessonRef: "LESSON04 • Table B (Prime Grades)",
        prompt:
          "Case 2: Identify the Prime Grade with the finest bead size range of 0.35–0.50 mm (packed in 25 kg / 850 kg).",
        answer:
          "Grade 624 — Prime Grade, Bead Size 0.35–0.50 mm, Single Prime Cut, 25 kg / 850 kg (Higher grade number = finer bead diameter).",
      },
      {
        id: "gd3",
        lessonRef: "LESSON05 • Table C (Off-Shoot Grades)",
        prompt:
          "Case 3: Identify the Off-Shoot Grade blended at 50% 321 + 50% 422 (0.70–1.35 mm) and packed in 850 kg jumbo bags.",
        answer:
          "325 Export — Off-Shoot Grade, 0.70–1.35 mm, Blend Ratio 50% 321 + 50% 422, Packing 850 kg (Table C).",
      },
      {
        id: "gd4",
        lessonRef: "LESSON05 • Table C (Off-Shoot Grades)",
        prompt:
          "Case 4: Identify the Off-Shoot Grade spanning 0.50–1.00 mm with a 50% 422 + 50% 522 blend ratio packed in 850 kg bags.",
        answer:
          "425 Export — Off-Shoot Grade, 0.50–1.00 mm, Blend Ratio 50% 422 + 50% 522, Packing 850 kg (Table C).",
      },
      {
        id: "gd5",
        lessonRef: "LESSON06 • Table A (Reference Density Sheet)",
        prompt:
          "Case 5: In supplied Data Table A (reference data only), which grade lists bead size 0.70–1.00 mm with 11.6 g/L after 3 hrs and 11.3 g/L after 6 hrs?",
        answer:
          "BP422 — 0.70–1.00 mm, 11.6 g/L (3 hrs) → 11.3 g/L (6 hrs). Reference data only — NEVER use as QC pass/fail acceptance criteria without approved EPACK QC specs.",
      },
    ],
  },

  // ACTIVITY03 — Prime vs Off-Shoot Challenge (drag_drop)
  act_activity03: {
    items: [
      { id: "prime", label: "Prime Grade (25 kg / 850 kg)" },
      { id: "offshoot", label: "Off-Shoot Blend (25 kg Domestic / 850 kg Export)" },
    ],
    targets: [
      {
        id: "t1",
        prompt: "Grade 221 • 1.35–2.20 mm • Single Cut • 25 kg / 850 kg",
        correctItemId: "prime",
      },
      {
        id: "t2",
        prompt: "Grade 321 • 1.00–1.35 mm • Single Cut • 25 kg / 850 kg",
        correctItemId: "prime",
      },
      {
        id: "t3",
        prompt: "Grade 422 • 0.70–1.00 mm • Single Cut • 25 kg / 850 kg",
        correctItemId: "prime",
      },
      {
        id: "t4",
        prompt: "Grade 522 • 0.50–0.70 mm • Single Cut • 25 kg / 850 kg",
        correctItemId: "prime",
      },
      {
        id: "t5",
        prompt: "Grade 624 • 0.35–0.50 mm • Single Cut • 25 kg / 850 kg",
        correctItemId: "prime",
      },
      {
        id: "t6",
        prompt: "325 Export • 0.70–1.35 mm • 50% 321 + 50% 422 • 850 kg",
        correctItemId: "offshoot",
      },
      {
        id: "t7",
        prompt: "325 LD Domestic • 0.70–1.35 mm • 78% 321 + 22% 422 • 25 kg",
        correctItemId: "offshoot",
      },
      {
        id: "t8",
        prompt: "422 LD Domestic • 0.70–1.35 mm* • 78% 422 + 22% 321 • 25 kg [Flag TR-02]",
        correctItemId: "offshoot",
      },
      {
        id: "t9",
        prompt: "425 Export • 0.50–1.00 mm • 50% 422 + 50% 522 • 850 kg",
        correctItemId: "offshoot",
      },
      {
        id: "t10",
        prompt:
          "522 LD Domestic • 0.50–1.00 (PDF) / 0.50–0.70 (Prompt)* • 78% 522 + 22% 422 • 25 kg [Flag TR-01]",
        correctItemId: "offshoot",
      },
    ],
  },

  // ACTIVITY04 — Bead Size Matching (matching)
  act_activity04: {
    pairs: [
      { id: "p1", term: "Prime Grade 221", definition: "1.35–2.20 mm (Coarsest Prime Cut)" },
      { id: "p2", term: "Prime Grade 321", definition: "1.00–1.35 mm" },
      { id: "p3", term: "Prime Grade 422", definition: "0.70–1.00 mm" },
      { id: "p4", term: "Prime Grade 522", definition: "0.50–0.70 mm" },
      { id: "p5", term: "Prime Grade 624", definition: "0.35–0.50 mm (Finest Prime Cut)" },
    ],
  },

  // ACTIVITY05 — Density Table Challenge (find_difference in interactive table_review mode)
  act_activity05: {
    mode: "table_review",
    tableTitle: "[ILLUSTRATIVE EDUCATIONAL ACTIVITY] Simulated EPACK Density Reference Sheet",
    tableRows: [
      {
        rowId: "r_hdr",
        kind: "header",
        col1: "Grade",
        col2: "Bead Size (mm)",
        col3: "3-Hr Density (missing unit)",
        col4: "QC Reject Limit (6-Hr)",
        flagCol3Id: "f3",
        flagCol4Id: "f4",
      },
      { rowId: "r_221", kind: "row", col1: "BP221", col2: "1.35–2.20", col3: "11.0", col4: "10.7" },
      { rowId: "r_321", kind: "row", col1: "BP321", col2: "1.00–1.35", col3: "10.9", col4: "10.7" },
      { rowId: "r_422", kind: "row", col1: "BP422", col2: "0.70–1.00", col3: "11.6", col4: "11.3" },
      {
        rowId: "r_522",
        kind: "row",
        col1: "BP522",
        col2: "0.50–0.70",
        col3: "12.0",
        col4: "12.3",
        flagRowId: "f1",
      },
      {
        rowId: "r_624",
        kind: "row",
        col1: "BP624",
        col2: "0.35–0.50",
        col3: "15.0",
        col4: "15.2",
        flagRowId: "f2",
      },
      { rowId: "r_325", kind: "row", col1: "BP325", col2: "0.70–1.35", col3: "11.4", col4: "11.2" },
      { rowId: "r_425", kind: "row", col1: "BP425", col2: "0.50–1.00", col3: "11.7", col4: "11.5" },
    ],
    differences: [
      {
        id: "f1",
        x: 26,
        y: 28,
        radius: 11,
        label: "Flag TR-03: BP522 (12.0 → 12.3 g/L 6-hr increase)",
        explanation:
          "BP522 increases from 12.0 g/L at 3 hrs to 12.3 g/L at 6 hrs, opposite to the other five BP grades. Preserve verbatim and escalate to QC Lab Head (TR-03).",
      },
      {
        id: "f2",
        x: 72,
        y: 34,
        radius: 11,
        label: "Flag TR-03: BP624 (15.0 → 15.2 g/L 6-hr increase)",
        explanation:
          "BP624 increases from 15.0 g/L at 3 hrs to 15.2 g/L at 6 hrs, opposite to the other five BP grades. Never silently edit — verify with QC Lab Head (TR-03).",
      },
      {
        id: "f3",
        x: 44,
        y: 68,
        radius: 11,
        label: "Illustrative Error: Missing g/L Unit on 3-Hr Density Column",
        explanation:
          "Density measurements must explicitly carry their physical unit (g/L) so operators never misread values or assume unverified scales.",
      },
      {
        id: "f4",
        x: 78,
        y: 74,
        radius: 11,
        label: "Illustrative Error: Unauthorised 'QC Reject Limit' Header",
        explanation:
          "The supplied PDF table is reference data only — it must NEVER be relabelled or used as QC pass/fail reject limits without an approved EPACK QC Specification Sheet (TR-04).",
      },
    ],
  },

  // ACTIVITY06 — Polymer Chain & Fusion Puzzle (game_polymer)
  act_activity06: {
    scientificDisclaimer:
      "Educational schematic disclaimer: Simplified molecular & fusion physics model grounded in BP-422_Steam_Time_Study.pdf — pending EPACK Technical / R&D review.",
    slots: [
      { id: "slot1", label: "R1.1 — Polymer Backbone Monomer", expectedToken: "styrene" },
      { id: "slot2", label: "R1.2 — Plasticiser & Blowing Agent", expectedToken: "pentane" },
      { id: "slot3", label: "R1.3 — Cell Nucleator", expectedToken: "wax" },
      { id: "slot4", label: "R2.1 — Steam Fusion Sequence (1→2→3)", expectedToken: "fusion_seq" },
      {
        id: "slot5",
        label: "R2.2 — Coating Component That Melts (58–75°C)",
        expectedToken: "gms_gts",
      },
      {
        id: "slot6",
        label: "R2.3 — Coating Component Staying Solid (120–130°C)",
        expectedToken: "zn_stearate",
      },
    ],
    palette: [
      {
        id: "styrene",
        name: "Styrene Monomer (SM)",
        desc: "Liquid monomer that polymerises into long polystyrene backbone chains.",
      },
      {
        id: "pentane",
        name: "Pentane Blowing Agent",
        desc: "Plasticises polystyrene (lowers softening point) and vaporises during steam expansion.",
      },
      {
        id: "wax",
        name: "Wax / Cell Nucleator",
        desc: "Supports uniform fine closed-cell nucleation inside expanding beads.",
      },
      {
        id: "fusion_seq",
        name: "Softening → Contact → Reptation",
        desc: "Three sequential stages of bead welding inside a steam mould (BP-422 study p.5).",
      },
      {
        id: "gms_gts",
        name: "GMS / GTS (Glycerol Esters)",
        desc: "Coating esters that melt around 58–75°C during steam heating.",
      },
      {
        id: "zn_stearate",
        name: "Zinc Stearate (in 13 E Coating)",
        desc: "High-melting barrier (~120–130°C) that stays solid and can block welding if over-applied.",
      },
      {
        id: "distractor_hcl",
        name: "Washing Acid (Distractor)",
        desc: "Used in slurry washing kettles to remove TCP, not part of bead polymer/coating welding.",
      },
    ],
  },

  // ACTIVITY07 — Factory Explorer (Verified Equipment Hotspots) (game_factory)
  act_activity07: {
    disclaimer:
      "Educational schematic — NOT an official EPACK plant blueprint. Pending EPACK Engineering & Maintenance equipment verification (TR-11).",
    stations: [
      {
        id: "h1",
        name: "H1: Reactors R1–R4",
        assetKey: "reactor",
        purpose:
          "Suspension polymerisation vessels (R1–R4) where DM water, TCP, Styrene Monomer, initiators, and pentane react under controlled temperature stages.",
        safety: "Verify FO valve pressure test and manhole box-up before pentane charging; follow approved Production SOP.",
        checkQuestion: "Which department primarily operates Reactors R1–R4?",
        options: ["Production", "Human Resources", "Commercial Sales"],
        correctIndex: 0,
      },
      {
        id: "h2",
        name: "H2: Pentane Vessel V-3002",
        assetKey: "storage_silos",
        purpose:
          "Dedicated pentane charging vessel (V-3002) feeding volatile hydrocarbon blowing agent into boxed-up reactors.",
        safety: "Flammable vapour hazard — strict static grounding, bonding, leak checks, and zero ignition sources (Production / EHS).",
        checkQuestion: "What is the verified role of vessel V-3002 in EPACK plant records?",
        options: [
          "Pentane charging vessel (Production / EHS oversight)",
          "Finished 25 kg bag pallet wrapper",
          "Office chilled-water cooler",
        ],
        correctIndex: 0,
      },
      {
        id: "h3",
        name: "H3: Slurry Cooler",
        assetKey: "reactor",
        purpose:
          "Removes heat from reactor bead slurry prior to downstream transfer and washing.",
        safety: "Monitor thermal/pressure telemetry per SOP; escalate maintenance issues under LOTO (Production / Maintenance).",
        checkQuestion: "Which two departments oversee Slurry Cooler operation and reliability?",
        options: ["Production & Maintenance", "Sales & HR", "Packing only"],
        correctIndex: 0,
      },
      {
        id: "h4",
        name: "H4: Washing Kettles WK-1 & WK-2",
        assetKey: "washing_unit",
        purpose:
          "Neutralise and wash residual Tricalcium Phosphate (TCP) off bead surfaces after reactor cooling and push.",
        safety: "Corrosive chemical handling (HCl/NaOH) — wear zone PPE; NEVER use oxidisers like nitric acid on pentane-bearing beads.",
        checkQuestion: "What is the primary process role of Washing Kettles WK-1 and WK-2?",
        options: [
          "Bead slurry washing & TCP neutralisation (Production)",
          "Customer steam block moulding",
          "Export container shipping",
        ],
        correctIndex: 0,
      },
      {
        id: "h5",
        name: "H5: Centrifuge & Dryer",
        assetKey: "centrifuge",
        purpose:
          "Centrifuge mechanically dewaters washed bead slurry, followed by drying to remove surface moisture before coating and screening.",
        safety: "Keep all rotating machinery guards closed; never open electrical drive panels without Maintenance/LOTO authorisation.",
        checkQuestion: "Why are Centrifuge dewatering and Drying critical before coating and packing?",
        options: [
          "Remove free water and excess moisture that would penalise customer steam time",
          "Add liquid styrene back onto finished beads",
          "Melt beads into solid blocks",
        ],
        correctIndex: 0,
      },
      {
        id: "h6",
        name: "H6: Coating Drum",
        assetKey: "coating_unit",
        purpose:
          "Applies controlled surface coating (such as 13 E coating containing GMS/GTS and zinc stearate) to prevent bead lumping while maintaining fusion performance.",
        safety: "Control static discharge and airborne powder; verify dosing strictly against approved Production SOP.",
        checkQuestion: "Which department operates the Coating Drum and controls coating consistency?",
        options: ["Production (with QC ash/Zn monitoring)", "HR Recruitment", "Security Gate"],
        correctIndex: 0,
      },
      {
        id: "h7",
        name: "H7: Screening Deck",
        assetKey: "sieving_unit",
        purpose:
          "Classifies dried, coated EPS beads across multi-mesh decks into controlled prime size fractions (221–624) and separates fines/oversize.",
        safety: "Dust control, static bonding, and housekeeping to prevent slip hazards from loose beads.",
        checkQuestion: "Which departments collaborate on Screening Deck cuts and bead size verification?",
        options: ["Production & Quality Control (QC)", "Sales & Admin only", "Canteen & HR"],
        correctIndex: 0,
      },
      {
        id: "h8",
        name: "H8: Boiler & Steam Header",
        assetKey: "factory_floor",
        purpose:
          "Supplies plant utility steam and thermal energy required for reactor heating stages and plant utilities.",
        safety: "High-pressure steam and hot-surface hazard; Utility/Maintenance authorised personnel and LOTO permits only.",
        checkQuestion: "Which teams own Boiler & Steam Header operation and safety compliance?",
        options: ["Utilities & Maintenance", "Commercial Sales", "Warehouse Packing"],
        correctIndex: 0,
      },
    ],
  },

  // ACTIVITY08 — Production Sequence Challenge (game_sequence)
  act_activity08: {
    disclaimer:
      "Verified EPACK resin production progression from FMS logs (pending approved Production SOP sign-off, TR-06). Note: Pre-Expansion and Steam Moulding happen ONLY at downstream customer/converter plants.",
    stages: [
      { id: "ep1", order: 1, label: "1. Reactor Flushing & FO Valve Pressure Test" },
      { id: "ep2", order: 2, label: "2. DM Water & Aqueous Chemical (TCP) Charging + pH Check" },
      { id: "ep3", order: 3, label: "3. Styrene Monomer (SM) & Organic Initiator Charging" },
      { id: "ep4", order: 4, label: "4. First Heating & Bead Growth Hold" },
      { id: "ep5", order: 5, label: "5. Manhole Box-Up & Pentane Charging from V-3002" },
      { id: "ep6", order: 6, label: "6. High-Temperature Hold, Cooling & Push to WK-1 / WK-2" },
      { id: "ep7", order: 7, label: "7. Washing Kettle (WK-1 / WK-2) Neutralisation & Wash" },
      { id: "ep8", order: 8, label: "8. Centrifuge Dewatering & Bead Drying" },
      { id: "ep9", order: 9, label: "9. Surface Coating (13 E) & Multi-Deck Screening" },
      {
        id: "ep10",
        order: 10,
        label: "10. Silo Storage & 25 kg / 850 kg Packing (Pre-Expansion & Moulding = Customer Plant Only)",
      },
    ],
  },

  // ACTIVITY09 — Defect Detective (QC & Traceability Simulator) (game_defect)
  act_activity09: {
    disclaimer:
      "[ILLUSTRATIVE QC SIMULATION – REFER TO APPROVED EPACK QC SOP] Diagnostic exercise grounded in BP-422 study & FMS records — no numeric pass/fail limits are invented here.",
    cases: [
      {
        id: "c1",
        title: "Case 1 — Ash & ICP Lab Result: Elevated Calcium (Ca) + Phosphorus (P)",
        visualTag: "high_ca_p",
        description:
          "Customer reports slow steam fusion; QC ash + ICP elemental analysis flags elevated Calcium (Ca) and Phosphorus (P) on bead surfaces.",
        options: [
          "Residual Tricalcium Phosphate (TCP) from incomplete washing in WK-1 / WK-2 — verify wash stage & escalate to QC/Production",
          "Excess Graphite pigment addition",
          "Normal 850 kg jumbo bag seam stitching",
        ],
        correctIndex: 0,
        explanation:
          "Calcium and Phosphorus together are the elemental signature of residual TCP suspension stabiliser, pointing to Washing Kettle (WK-1/WK-2) effectiveness.",
      },
      {
        id: "c2",
        title: "Case 2 — Ash & ICP Lab Result: Elevated Zinc (Zn)",
        visualTag: "high_zn",
        description:
          "Analytical testing on a finished resin sample shows elevated Zinc (Zn) without matching Ca+P elevation.",
        options: [
          "Surface coating (13 E Coating / Zinc Stearate) — verify coating dosing per approved SOP",
          "DM water hardness alone",
          "Pentane vessel V-3002 pressure gauge",
        ],
        correctIndex: 0,
        explanation:
          "Elevated Zinc (Zn) specifically isolates Zinc Stearate from the 13 E surface coating (which stays solid around 120–130°C and can impede fusion if excessive).",
      },
      {
        id: "c3",
        title: "Case 3 — Excess Bead Moisture (Karl Fischer)",
        visualTag: "excess_moisture",
        description:
          "Karl Fischer testing flags elevated moisture in finished beads prior to dispatch.",
        options: [
          "Risk of customer steam-time penalty — check Dryer performance and residual TCP per QC SOP",
          "Ignore moisture because EPS is waterproof",
          "Mix directly into 325 Export bags without logging",
        ],
        correctIndex: 0,
        explanation:
          "Excess moisture penalises converter steam time and can reflect dryer issues or hydrophilic TCP residue; follow approved QC verification.",
      },
      {
        id: "c4",
        title: "Case 4 — Foreign Specks / Contamination Observed During Packing",
        visualTag: "foreign_specks",
        description:
          "While filling 25 kg bags, the packing operator spots dark foreign specks mixed in with clean white beads.",
        options: [
          "Stop packing, segregate & tag potentially affected bags as HOLD, raise NCR, and notify QC & Shift Incharge",
          "Scoop out visible specks and ship the remaining lot silently",
          "Relabel the bags as another grade to meet shift output",
        ],
        correctIndex: 0,
        explanation:
          "Immediate containment (STOP, HOLD segregation, NCR documentation, and QC/Shift Incharge notification) prevents contaminated material from reaching customers.",
      },
      {
        id: "c5",
        title: "Case 5 — Torn Bag / Missing Batch Number Label",
        visualTag: "missing_traceability",
        description:
          "A pallet in the dispatch staging lane contains bags missing legible Batch Numbers and grade identification.",
        options: [
          "Place the lot on HOLD until batch traceability is positively verified per EPACK QC SOP",
          "Write a guessed batch number by hand and load the truck",
          "Ship immediately and email the batch number next week",
        ],
        correctIndex: 0,
        explanation:
          "Unidentified or unlogged batches break end-to-end traceability and must be held until QC verifies batch identity.",
      },
    ],
  },

  // ACTIVITY10 — Safety Mission (Hazard & PPE Decision Lab) (game_safety, UNTIMED)
  act_activity10: {
    disclaimer:
      "SAFETY AWARENESS ONLY — Digital training never replaces practical EPACK EHS induction, LOTO permits, or approved site emergency procedures. (Strictly untimed.)",
    scenarios: [
      {
        id: "s1",
        hazard: "S1: Suggestion to Use Nitric Acid to Wash Pentane-Bearing EPS Beads",
        question: "Someone suggests using nitric acid in a washing vessel to strip stubborn TCP from EPS beads. What is the mandatory response?",
        options: [
          "REJECT immediately — nitric acid is a strong oxidiser; combining it with flammable pentane (~7.5% hydrocarbon) in a closed vessel creates a severe fire/explosion hazard",
          "Try a small test batch without telling EHS",
          "Proceed if wearing standard cotton gloves",
        ],
        correctIndex: 0,
        explanation:
          "BP-422_Steam_Time_Study.pdf (p.13) explicitly flags nitric acid as strictly prohibited on pentane-bearing EPS beads due to severe oxidiser + flammable hydrocarbon explosion risk.",
      },
      {
        id: "s2",
        hazard: "S2: Loose EPS Beads Spilled on a Smooth Plant Walkway",
        question: "You spot a spill of loose EPS resin beads across a pedestrian corridor near the packing area.",
        options: [
          "Cordon/warn the slip zone and clean promptly using the approved non-sparking housekeeping method",
          "Leave it for the next shift so you do not lose time",
          "Blow the beads away with high-pressure compressed air",
        ],
        correctIndex: 0,
        explanation:
          "EPS beads act like ball bearings creating severe slip hazards, and compressed air disperses combustible dust and creates static risk.",
      },
      {
        id: "s3",
        hazard: "S3: Unpermitted Hot Work Requested Near Screening / Storage Silos",
        question: "A contractor asks to cut a steel bracket with a grinder near freshly produced EPS bead silos.",
        options: [
          "STOP the work — no hot work may start without an approved EPACK Hot Work Permit (PTW), flammable gas test, and EHS clearance",
          "Allow a quick 2-minute cut while watching with a bucket of water",
          "Approve it verbally because you passed online Level 07 training",
        ],
        correctIndex: 0,
        explanation:
          "Freshly manufactured EPS beads off-gas flammable pentane vapour (heavier than air). Hot work requires formal PTW, gas testing, and EHS sign-off.",
      },
      {
        id: "s4",
        hazard: "S4: Tripped Centrifuge Electrical Drive Panel",
        question: "A centrifuge drive trips and a coworker asks you to open the electrical panel and reset the breaker.",
        options: [
          "Refuse and escalate immediately to authorised Maintenance/Electrical personnel following approved LOTO and permit controls",
          "Open the panel yourself because you scored 100% on the online safety quiz",
          "Use an uninsulated tool to push the relay",
        ],
        correctIndex: 0,
        explanation:
          "Digital safety awareness never authorises electrical work or overrides Lockout/Tagout (LOTO) isolation permits.",
      },
      {
        id: "s5",
        hazard: "S5: Unfamiliar or Partially Labelled Chemical Drum",
        question: "You encounter an unfamiliar chemical drum near the reactor charging bay.",
        options: [
          "Do not handle it — verify the container label and consult the official 16-section SDS with your Shift Supervisor / EHS",
          "Open the bung to smell what chemical is inside",
          "Transfer it into an empty water bucket to move it out of the way",
        ],
        correctIndex: 0,
        explanation:
          "Never open or handle an unverified chemical. Official SDS documentation and proper labelling must be confirmed at point of use.",
      },
      {
        id: "s6",
        hazard: "S6: Unsure of Site Emergency Assembly Point / Evacuation Route",
        question: "A new trainee asks which gate is the official emergency assembly point during a gas alarm.",
        options: [
          "Verify the official posted EPACK site EHS evacuation map and site safety induction briefing — never guess emergency routes",
          "Guess the nearest loading bay dock door",
          "Tell them to run toward the pentane storage area",
        ],
        correctIndex: 0,
        explanation:
          "Official site evacuation maps, alarm signals, and emergency contacts must come strictly from approved EPACK EHS induction and posted site signage (TR-09).",
      },
    ],
  },

  // ACTIVITY11 — EPS Application Matcher (game_applications)
  act_activity11: {
    items: [
      {
        id: "ap1",
        product: "Graphite EPS (Grey EPS)",
        benefit: "Building thermal insulation boost via infrared heat attenuation",
      },
      {
        id: "ap2",
        product: "White EPS",
        benefit: "Fish boxes, iceboxes, and standard protective packaging",
      },
      {
        id: "ap3",
        product: "Recycled EPS (R-EPS)",
        benefit: "Circular-economy recycled expandable polystyrene foam applications",
      },
      {
        id: "ap4",
        product: "Coloured EPS",
        benefit: "Pigmented design parts and visual product differentiation",
      },
      {
        id: "ap5",
        product: "Fast Cycle High Expansion EPS",
        benefit: "Rapid converter moulding cycle efficiency",
      },
      {
        id: "ap6",
        product: "Summer Warehouse Storage Rule",
        benefit: "Store cool (<43°C), dry, and ventilated to retain pentane safely",
      },
    ],
  },

  // ACTIVITY12 — Final Factory Mission (Cross-Level Capstone) (game_final_mission)
  act_activity12: {
    stages: [
      {
        id: "cp1",
        sector: "Checkpoint 1 — Grade Selection (Level 02)",
        prompt: "A converter order specifies Prime Grade BP422 / 422. Which verbatim bead size range applies in the supplied PDF?",
        options: ["0.70–1.00 mm", "1.35–2.20 mm", "0.35–0.50 mm"],
        correctIndex: 0,
        explanation: "Prime Grade 422 / BP422 corresponds to 0.70–1.00 mm in Bead Size & Density - Sheet1 (1).pdf.",
      },
      {
        id: "cp2",
        sector: "Checkpoint 2 — Material Science (Level 03)",
        prompt: "How does dissolved pentane enable EPS beads to expand and fuse during steam heating?",
        options: [
          "Pentane plasticises (softens) polystyrene and vaporises to pressurise closed cells",
          "Pentane freezes the polymer matrix into crystal needles",
          "Pentane removes all air pockets to make solid metal",
        ],
        correctIndex: 0,
        explanation: "Pentane lowers the polymer softening point and generates internal vapour pressure for expansion and fusion.",
      },
      {
        id: "cp3",
        sector: "Checkpoint 3 — Verified Plant Equipment (Level 04)",
        prompt: "Which verified EPACK plant vessel is used for charging pentane into the reactor?",
        options: [
          "Pentane charging vessel V-3002",
          "Screening Deck",
          "25 kg Packing Stitcher",
        ],
        correctIndex: 0,
        explanation: "V-3002 is the verified pentane charging vessel referenced in EPACK's FMS production records.",
      },
      {
        id: "cp4",
        sector: "Checkpoint 4 — Reactor Sequence (Level 05)",
        prompt: "Which mandatory containment step must occur BEFORE pentane charging from V-3002?",
        options: [
          "Manhole box-up (sealing and verifying reactor containment)",
          "Final 25 kg bag packing",
          "Opening the reactor manhole to atmosphere",
        ],
        correctIndex: 0,
        explanation: "Manhole box-up occurs before pentane charging to safely contain volatile flammable pentane vapour.",
      },
      {
        id: "cp5",
        sector: "Checkpoint 5 — QC Analytical Traceability (Level 06)",
        prompt: "How does the QC lab distinguish residual TCP washing residue from 13 E surface coating?",
        options: [
          "Ash + ICP elemental analysis separates Ca + P (residual TCP) from Zn (Zinc Stearate in 13 E coating)",
          "Visual bag colour check alone",
          "Guessing based on outdoor weather",
        ],
        correctIndex: 0,
        explanation: "Ash + ICP analysis cleanly distinguishes Ca+P (TCP) from Zn (13 E Zinc Stearate) per BP-422_Steam_Time_Study.pdf.",
      },
      {
        id: "cp6",
        sector: "Checkpoint 6 — EHS Governance Boundary (Level 07)",
        prompt: "Which safety boundary is non-negotiable across every EPACK department?",
        options: [
          "Never use strong oxidisers (like nitric acid) on pentane-bearing beads and never bypass LOTO / permit controls",
          "Online Level 07 completion replaces LOTO permits",
          "Operators may improvise emergency procedures if short on time",
        ],
        correctIndex: 0,
        explanation: "Chemical incompatibility prevention and strict LOTO/PTW compliance are non-negotiable safety boundaries.",
      },
      {
        id: "cp7",
        sector: "Checkpoint 7 — Storage & Customer Handling (Level 08)",
        prompt: "What warehouse storage condition helps protect raw EPS resin bags from premature pentane loss?",
        options: [
          "Keep cool (<43°C), dry, well-ventilated, and away from ignition sources",
          "Stack directly against hot steam headers in direct sunlight",
          "Leave open bags uncovered in humid aisles",
        ],
        correctIndex: 0,
        explanation: "Cool (<43°C), dry, ventilated storage preserves pentane content and prevents flammable vapour buildup.",
      },
      {
        id: "cp8",
        sector: "Checkpoint 8 — Final Certification Policy (Level 09)",
        prompt: "What is required under EPACK's proposed certification framework before full role authorisation?",
        options: [
          "Both passing the online assessment AND completing role-based practical on-site competency sign-off",
          "Clicking through Lesson 01 only",
          "Printing an unverified sample demo certificate",
        ],
        correctIndex: 0,
        explanation: "Online knowledge verification pairs with practical shop-floor competency sign-off and formal EPACK management approval (TR-12).",
      },
    ],
  },
};

export function buildActivityConfig(activity: SeedActivityInput): Record<string, unknown> {
  const playable = PLAYABLE_ACTIVITY_PAYLOADS[activity.id] || {};
  return {
    ...activity.config,
    ...playable,
  };
}

const SECRET_KEYS = new Set([
  "correct_answers_summary",
  "correctIndex",
  "correctItemId",
  "expectedToken",
]);

function stripSecretKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripSecretKeys(item));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEYS.has(k)) continue;
      out[k] = stripSecretKeys(v);
    }
    return out;
  }
  return value;
}

/**
 * Strips answer keys from activity config before passing it to Client Components.
 * Server-side grading in /api/activities/[id]/submit/route.ts reads directly from SQLite.
 */
export function sanitizeActivityConfigForClient(
  config: Record<string, unknown>
): Record<string, unknown> {
  return stripSecretKeys(config) as Record<string, unknown>;
}
