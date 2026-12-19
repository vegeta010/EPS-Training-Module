# EPACK EPS ACADEMY — Master Content & Implementation Spec for Google Antigravity

> **Company:** EPACK Petrochem Solutions Pvt. Ltd. | **Version:** 1.0-DRAFT | **Date:** 2026-12-18
> **Target Codebase:** `epack-eps-academy-netlify.zip` (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, SQLite WAL `data/epack-academy.db` + Supabase PostgreSQL)
> **Companion Seed File:** `epack_antigravity_seed_data.json` (drop into `src/lib/db/epack_antigravity_seed_data.json`)

---

## 1. Non-Negotiable Accuracy & Governance Rules (MUST ENFORCE IN CODE & UI)
1. **Keep `approval_status = 'pending_review'` and `is_demo = 1`** on all seeded courses, lessons, quizzes, activities, and certificates until an EPACK Admin explicitly approves them in `/admin/courses` and `/admin/certificates`.
2. **Never invent** machine specifications, temperatures, pressures, cycle times, chemical formulations, QC pass/fail criteria, emergency contact numbers, evacuation routes, or official certifications.
3. **Preserve Level 02 source data verbatim** — DO NOT silently alter `BP522` (12.0 → 12.3 g/L), `BP624` (15.0 → 15.2 g/L), `422 LD Domestic` (0.70–1.35 mm), or `522 LD Domestic` (0.50–1.00 mm in PDF vs 0.50–0.70 mm in prompt). Display an amber `[PENDING EPACK TECHNICAL REVIEW]` callout banner on Level 02.
4. **No countdown timers on Level 07 (EHS)** quizzes or safety games (`time_limit_seconds: null`). Display the mandatory safety notice: *Digital training builds awareness only and never replaces practical EPACK EHS induction, LOTO permits, or approved site emergency procedures.*
5. **Private Media Security:** Never place proprietary MP4 videos, WebVTT subtitles, or SOP PDFs in `public/`. Stream strictly from private `storage/` via `/api/media/videos/[id]` and `/api/media/subtitles/[id]`.
6. **Real vs Conceptual Visuals:** Keep the `[EDUCATIONAL ILLUSTRATION]` disclaimer banner on all conceptual diagrams in `src/components/visuals/catalog.ts` until replaced by real EPACK photographs.
7. **Keep `SAMPLE / DEMO` Certificate Watermark** in `src/lib/certificates/pdf.ts` until Management approves official certificate wording and signatories.

---

## 2. Exact Codebase Files to Update in Antigravity
| Target File | Action Required |
| :--- | :--- |
| `src/lib/db/epack_antigravity_seed_data.json` | Copy the uploaded JSON file here as the single source of truth for curriculum data. |
| `src/lib/db/seed.ts` | Update `seedDatabase()` to load all 9 courses (`crs_lvl_01`–`crs_lvl_09`), 19 modules, 19 lessons, 12 activities, 9 quizzes, 54 questions + answer options, and 9 department learning paths from `epack_antigravity_seed_data.json`. Preserve existing demo user accounts and RBAC roles. |
| `src/app/lessons/[lessonId]/page.tsx` & `LessonStudyTabs.tsx` | Render full lesson tabs: Overview/Objectives, Detailed & Technical Explanation, Practical Example, Key Points, Glossary, Knowledge Check, Source Citations, and an amber `Approval Status` badge. For Level 02 lessons, render the interactive **EPACK Bead Grade & Density Reference Tables (A, B, C)** with technical-review flags. |
| `src/components/activities/ActivityEngine.tsx` & `EpsGameEngine.tsx` | Wire all 12 activities (`ACTIVITY01`–`ACTIVITY12`) using the existing supported `activity_type` handlers (`game_bead_id`, `knowledge_recall`, `drag_drop`, `matching`, `find_difference`, `game_polymer`, `game_factory`, `game_sequence`, `game_defect`, `game_safety`, `game_applications`, `game_final_mission`). |
| `src/app/admin/courses/page.tsx` & `CourseStudioClient.tsx` | Add a **Technical Review Register** tab displaying `TR-01` through `TR-14` from `epack_antigravity_seed_data.json` so EPACK QC/Production/EHS admins can track open flags before flipping `approval_status` to `approved`. |
| `src/components/brand/BrandLogo.tsx` | Integrate the official EPACK Petrochem logo cleanly in the dark navy/cyan industrial UI without altering logo proportions. |

---

## 3. Level 02 Verbatim Data Tables (Source: `Bead Size & Density - Sheet1 (1).pdf`)

### Data Table A — Grade, Bead Size & Lowest Density (Reference Data Only — NOT QC Pass/Fail Limits)
| Grade | Bead Size (mm) | Lowest Density after 3 Hrs (g/L) | Lowest Density after 6 Hrs (g/L) | Technical Review Flag |
| :--- | :--- | :---: | :---: | :--- |
| BP221 | 1.35–2.20 | 11.0 | 10.7 | Verified in PDF |
| BP321 | 1.00–1.35 | 10.9 | 10.7 | Verified in PDF |
| BP422 | 0.70–1.00 | 11.6 | 11.3 | Verified in PDF |
| **BP522** | 0.50–0.70 | 12.0 | **12.3** | **FLAG TR-03: 6-hr > 3-hr** |
| **BP624** | 0.35–0.50 | 15.0 | **15.2** | **FLAG TR-03: 6-hr > 3-hr** |
| BP325 | 0.70–1.35 | 11.4 | 11.2 | Verified in PDF |
| BP425 | 0.50–1.00 | 11.7 | 11.5 | Verified in PDF |

### Data Table B — Prime Grades & Data Table C — Off-Shoot Grades
| Type | Grade | Bead Size (mm) | Blend Ratio | Packing | Flag |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Prime | 221 | 1.35–2.20 | Single Prime Cut | 25 kg / 850 kg | — |
| Prime | 321 | 1.00–1.35 | Single Prime Cut | 25 kg / 850 kg | — |
| Prime | 422 | 0.70–1.00 | Single Prime Cut | 25 kg / 850 kg | — |
| Prime | 522 | 0.50–0.70 | Single Prime Cut | 25 kg / 850 kg | — |
| Prime | 624 | 0.35–0.50 | Single Prime Cut | 25 kg / 850 kg | — |
| Off-Shoot | 325 Export | 0.70–1.35 | 50% 321 + 50% 422 | 850 kg | — |
| Off-Shoot | 325 LD Domestic | 0.70–1.35 | 78% 321 + 22% 422 | 25 kg | — |
| Off-Shoot | **422 LD Domestic** | **0.70–1.35*** | 78% 422 + 22% 321 | 25 kg | **FLAG TR-02** |
| Off-Shoot | 425 Export | 0.50–1.00 | 50% 422 + 50% 522 | 850 kg | — |
| Off-Shoot | **522 LD Domestic** | **0.50–1.00 (PDF) / 0.50–0.70 (Prompt)*** | 78% 522 + 22% 422 | 25 kg | **FLAG TR-01** |

---

## 4. Complete 9-Level Curriculum & 19-Lesson Index
| Course ID | Lesson ID | Title | Activity | Quiz | Approval Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `crs_lvl_01` | `LESSON01` | Welcome to EPACK Petrochem & Business Overview | `ACTIVITY01` | `quiz_level01` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_01` | `LESSON02` | What Is EPS? Polystyrene, Raw Beads & Blowing Agent Basics | `ACTIVITY01` | `quiz_level01` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_01` | `LESSON03` | EPS Physical Characteristics, Common Applications & Foam Comparisons | `ACTIVITY11` | `quiz_level01` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_02` | `LESSON04` | EPS Bead Grades, Bead Size Ranges & Prime Grades (221–624) | `ACTIVITY02` | `quiz_level02` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_02` | `LESSON05` | Off-Shoot Grades, Blend Ratios & Packing Configurations | `ACTIVITY03` | `quiz_level02` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_02` | `LESSON06` | Interpreting the Supplied Density Table (3-Hr vs 6-Hr) & Verification Discipline | `ACTIVITY05` | `quiz_level02` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_03` | `LESSON07` | Polystyrene Fundamentals, Bead Architecture & Closed-Cell Structure | `ACTIVITY06` | `quiz_level03` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_03` | `LESSON08` | How Bead Fusion Works: Softening, Contact, Reptation & Surface Effects | `ACTIVITY06` | `quiz_level03` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_03` | `LESSON09` | EPS Material Behaviour, Thermal/Cushioning Performance & Sustainability | `ACTIVITY11` | `quiz_level03` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_04` | `LESSON10` | EPACK Plant Overview, Departments & Verified Equipment Catalogue | `ACTIVITY07` | `quiz_level04` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_04` | `LESSON11` | Workplace Discipline, Shift Handover & Operational Documentation | `ACTIVITY07` | `quiz_level04` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_05` | `LESSON12` | EPACK EPS Resin Production Workflow: Reactor Stage (Charging to Cooling) | `ACTIVITY08` | `quiz_level05` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_05` | `LESSON13` | Downstream Resin Finishing: Washing, Dewatering, Drying, Coating, Screening & Packing (Plus Customer Moulding Overview) | `ACTIVITY08` | `quiz_level05` | PENDING EPACK TECHNICAL REVIEW |
| `crs_lvl_06` | `LESSON14` | Introduction to EPACK Quality Control, In-Process Checks & Analytical Testing | `ACTIVITY09` | `quiz_level06` | INCOMPLETE – PENDING EPACK QC SOP & ACCEPTANCE LIMITS |
| `crs_lvl_06` | `LESSON15` | Non-Conformance, Hold/Reject Segregation, Fines & Batch Traceability | `ACTIVITY09` | `quiz_level06` | INCOMPLETE – PENDING EPACK QC/NCR SOP APPROVAL |
| `crs_lvl_07` | `LESSON16` | EPS Plant Hazard Awareness: Pentane, Styrene, Chemicals, Fire & Static Control | `ACTIVITY10` | `quiz_level07` | PENDING EPACK EHS APPROVAL – DO NOT PUBLISH AS OFFICIAL SAFETY SOP |
| `crs_lvl_07` | `LESSON17` | PPE, Housekeeping, Machinery/Electrical Safety, Emergency Awareness & Waste Handling | `ACTIVITY10` | `quiz_level07` | PENDING EPACK EHS APPROVAL – DO NOT PUBLISH AS OFFICIAL SAFETY SOP |
| `crs_lvl_08` | `LESSON18` | EPACK EPS Product Portfolio, Industrial Applications & Customer Handling Requirements | `ACTIVITY11` | `quiz_level08` | PENDING EPACK TECHNICAL & COMMERCIAL REVIEW |
| `crs_lvl_09` | `LESSON19` | Final Certification Readiness, Assessment Rules & Practical Competency Sign-Off | `ACTIVITY12` | `quiz_level09` | PROPOSED – PENDING EPACK MANAGEMENT APPROVAL |

---

## 5. Open Technical Review Register (`TR-01` to `TR-14`)
| ID | Priority | Scope | Issue | Owner |
| :--- | :--- | :--- | :--- | :--- |
| **TR-01** | CRITICAL | LEVEL02 / LESSON05 | 522 LD Domestic Bead Size Discrepancy: Uploaded PDF 'Bead Size & Density - Sheet1 (1).pdf' lists 522 LD (Domestic) as 0.50–1.00 mm (78% 522 + 22% 422), whereas Master Prompt Table C lists 0.50–0.70 mm. | QC & Technical R&D |
| **TR-02** | CRITICAL | LEVEL02 / LESSON05 | 422 LD Domestic Bead Size Verification: 422 LD (Domestic) lists bead size 0.70–1.35 mm (78% 422 + 22% 321, 25 kg). | QC & Technical R&D |
| **TR-03** | CRITICAL | LEVEL02 / LESSON06 | BP522 & BP624 Density Increase at 6 Hrs vs 3 Hrs: BP522 rises from 12.0 (3 hrs) to 12.3 g/L (6 hrs); BP624 rises from 15.0 (3 hrs) to 15.2 g/L (6 hrs), opposite to the other 5 BP grades. | QC Lab Head |
| **TR-04** | CRITICAL | LEVEL02 / LESSON06 | Definition & Status of Density Table Values: Table 1 lacks test method, steam pressure, pre-expander type, definition of 'Lowest Density', and whether figures are reference data, targets, or approved QC limits. | QC & Technical R&D |
| **TR-05** | HIGH | LEVEL02 / LEVEL06 | Sieve Cut Mismatch: FMS Dashboard vs Bead Size PDF: PRODUCTION FMS 2nd SHEET.xlsx (Dashboard) lists 221 (1.25–2.0 mm), 321 (1.00–1.18 mm), 422 (0.71–1.00 mm), 522 (0.42–0.71 mm), 624 (0.30–0.60 mm), differing from the Bead Size PDF. | Production & QC |
| **TR-06** | HIGH | LEVEL05 / LEVEL06 | Unapproved Operating Parameters in FMS Logs & Steam Study: FMS logs and BP-422_Steam_Time_Study.pdf contain batch charges (DM water 23,000 kg, SM 20,500 kg, pentane 1,680 kg, TCP 19+30 kg, ceiling 121.5°C, washing HCl 12 kg) and study recommendations. | Production Head & R&D |
| **TR-07** | HIGH | LEVEL06 / LESSON14 | DM Water Quality Targets Units & Approval: FMS Dashboard shows DM water targets pH 6.8–7.2, Conductivity <2, TDS <1.5, Hardness <10 without explicit units (µS/cm, ppm) or SOP revision. | QC & Utilities |
| **TR-08** | HIGH | LEVEL06 / LESSON15 | Fines & Off-Spec Recycling Limits: Daily Off Spec_Fines Report remarks note '500 kg/batch F-grade in washing kettle' and '250 kg/batch white fines in reactor'. | Production & QC |
| **TR-09** | CRITICAL | LEVEL07 / LESSON16–17 | Missing Official EHS Manual, SDS Library, PPE Matrix & Emergency Plan: No official EPACK SDS files, site evacuation map, emergency contact numbers, LOTO SOP, or PPE matrix were supplied. | EHS Head |
| **TR-10** | HIGH | LEVEL01 & LEVEL08 | Missing Full-Text Company Profile, Approved TDS & Certificates: Only a 1-page low-res brochure contact sheet was supplied; readable product TDS, company history, plant capacity, and ISO/food-contact certificates are missing. | Marketing, QA & Management |
| **TR-11** | MEDIUM | LEVEL04 / LESSON10 | Missing Equipment Specifications, MOC & Real Plant Photography: Equipment capacities, materials of construction (304L/316L), P&ID tags, and real EPACK factory/equipment photographs were not supplied. | Engineering & Maintenance |
| **TR-12** | MEDIUM | LEVEL09 / LESSON19 | Certification Policy, Passing Scores, Retake Limits & Signatories: Passing thresholds, retake rules, certificate validity period, role-based practical checklists, and official signatory names/titles require management decision. | HR & Top Management |
| **TR-13** | MEDIUM | LEVEL02 / LESSON05 | Meaning of 'BP' and 'LD' Grade Prefixes/Suffixes: Source sheets use 'BP' (e.g., BP221–BP425) and 'LD' (e.g., 325 LD Domestic) without a formal glossary definition in supplied documents. | Technical R&D & Sales |
| **TR-14** | MEDIUM | LEVEL03 / LEVEL06 | Actual Molecular Weight Spec Width vs Batch Spread: BP-422_Steam_Time_Study.pdf (pp.9, 21) notes it is unconfirmed whether 160,000–180,000 Mw is the official spec width or actual batch-to-batch spread. | QC & R&D |

---

## 6. Pre-Launch Verification Commands (Run in Antigravity Terminal)
```bash
# 1. Reset local SQLite DB so updated seed.ts runs cleanly
rm -f data/epack-academy.db data/epack-academy.db-wal data/epack-academy.db-shm

# 2. Type-check and build
npm run build

# 3. Start dev server and run built-in platform verification
npm run dev
node scripts/verify-platform.mjs
```