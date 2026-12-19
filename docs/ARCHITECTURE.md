# Architecture & Security Overview — EPACK EPS Academy

## 1. Technology Stack
- **Frontend**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Recharts, Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`) with automatic WebGL ErrorBoundary and `prefers-reduced-motion` 2D fallbacks.
- **Backend**: Next.js Node.js API Route Handlers, Zod input validation, `bcryptjs` password hashing, `jose` signed HttpOnly JWT cookies + database-backed revocable sessions, in-memory login/reset rate limiting, and structured `audit_logs`.
- **Database**: 32 relational tables with foreign keys, course versioning (`course_versions`), and idempotent XP ledger (`xp_transactions.idempotency_key`). Ships with zero-config local persistence (`node:sqlite` WAL at `data/epack-academy.db`) AND production PostgreSQL / Supabase migrations (`supabase/migrations/`).
- **Private Media & Credentials**: Training MP4s, WebVTT/SRT subtitles, uploads, and generated PDF certificates live outside `public/` in private `storage/` and are delivered only through authenticated API endpoints (`/api/media/videos/[id]`, `/api/media/subtitles/[id]`, `/api/certificates/[id]/pdf`).

## 2. Role-Based Access Control (6 Roles)
1. `super_admin` — Full platform, RBAC, settings, audit logs, and all studio tools.
2. `hr_admin` — Employee onboarding/deactivation, departments, learning paths, certificates, reports, and broadcasts.
3. `training_admin` — Course/version studio, video uploads, question bank, activity builder, certificates, and reports.
4. `department_manager` — Strictly scoped to own department employees and reports, plus learner portal.
5. `trainer` — Course/lesson/video/quiz/activity authoring and learner escalation support.
6. `employee` — Learner portal strictly isolated to own personal progress, notes, results, certificates, and profile.

## 3. Server-Side Integrity Controls
- Employees cannot self-report XP, video completion, quiz scores, or certificates.
- Video progress API merges unique playback segments (rejecting forged large jumps) against configurable `min_watch_percent`.
- Quiz & Activity grading executes exclusively on the server; `answer_options.is_correct` and `questions.correct_answer_json` are never sent to the browser before submission.
- XP awards enforce `UNIQUE(idempotency_key)` preventing XP farming via repeated clicks.
