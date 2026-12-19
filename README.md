# EPACK EPS ACADEMY

**"Learn the Material. Master the Process. Shape the Future."**
*The Next Generation Industrial Learning & Employee Certification Platform for EPACK Petrochem.*

---

## Quick Start (Local Zero-Config Run)

```bash
# 1. Install dependencies
npm install

# 2. Generate demo MP4 training videos & VTT subtitles (in private storage/)
npm run generate:demo-videos

# 3. Run development server (auto-migrates & seeds persistent SQLite database at data/epack-academy.db)
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Seeded Demo Accounts (Clearly Labelled Local Testing Accounts)

| Role | Employee ID | Corporate Email | Password |
|---|---|---|---|
| **Demo Employee** (Production) | `EMP-2026-0104` | `aarav.sharma@demo.epack.local` | `DemoEmployee!2026` |
| **Super Administrator** | `ADM-2026-0001` | `admin@demo.epack.local` | `DemoAdmin!2026` |
| **HR Administrator** | `HR-2026-0010` | `hr@demo.epack.local` | `DemoHR!2026` |
| **Training Administrator** | `TRN-2026-0020` | `training@demo.epack.local` | `DemoTrainer!2026` |
| **Department Manager** (Production) | `MGR-2026-0030` | `manager.prod@demo.epack.local` | `DemoManager!2026` |

---

## Key Platform Capabilities

- **27 Complete Application Pages**: Login, Forgot/Reset Password, Onboarding, Dashboard, 9-Level Learning Journey, Courses & Overview, Video Lesson Player, 10-Format Interactive Activity Engine, 8 Custom EPS Games, 3D/2D Manufacturing Simulation & 20-Subject Asset Library, 8-Format Quiz Engine, Results, Achievements, Leaderboard, PDF Certificates + Public QR Verify (`/verify/[code]`), Learning History, Profile, Notifications, Help & Trainer Escalation, and a full 9-page Administrator Studio.
- **Private Video Streaming & Progress Verification**: MP4 videos and WebVTT subtitles are stored privately in `storage/` (never `public/`), streamed strictly to authenticated employees with HTTP `206 Partial Content` Range support, and verified server-side via unique watched-segment tracking.
- **Server-Validated Gamification & Anti-Farming**: Idempotent XP awards (`UNIQUE(idempotency_key)`), 8 badges, 5 learner rank tiers, consecutive learning streaks, automatic next-level unlocking, and configurable leaderboards.
- **Real Downloadable PDF Certificates + QR Verification**: Generated server-side via `pdf-lib` + `qrcode`, clearly marked `SAMPLE / DEMO` until EPACK Petrochem formally approves official certification wording in Admin Studio.
- **Grounded EPACK Learning Companion**: Private local retrieval over approved academy content (English & Hindi), refusing to invent proprietary machine parameters, chemical specs, or unapproved safety procedures.
- **Production PostgreSQL & Supabase Migrations**: Full 32-table DDL (`supabase/migrations/0001_initial_schema.sql`), Row-Level Security policies (`0002_rls_policies.sql`), and seed (`0003_seed_demo.sql`).

---

## Additional Documentation

- [Architecture & Database Schema](docs/ARCHITECTURE.md)
- [Production Deployment (Supabase / PostgreSQL)](docs/DEPLOYMENT.md)
- [Actual EPACK Content Integration Workflow (10-Step SOP)](docs/EPACK_CONTENT_INTEGRATION.md)
