import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { registerSeeder } from "./index";
import masterSeed from "./epack_antigravity_seed_data.json";
import { buildActivityConfig } from "./activity-configs";
import { EPACK_VIDEO_SERIES } from "../videos/series-catalog";

function levelCodeToCourseId(levelCode: string): string {
  const num = levelCode.replace(/^LEVEL/i, "").padStart(2, "0");
  return `crs_lvl_${num}`;
}

interface ParsedOptionRow {
  id: string;
  option_key: string;
  label: string;
  match_target: string | null;
  is_correct: number;
  sequence_order: number;
}

/**
 * Expands the compact matching-question representation in epack_antigravity_seed_data.json
 * into proper 4-row answer_options + object-map correct_answer_json so:
 * 1. answer_options.label NEVER leaks the answer key ("1-C, 2-A...") to the client.
 * 2. QuizPlayer.tsx and /api/quizzes/[id]/submit/route.ts render and grade natively.
 */
function expandMatchingQuestion(q: (typeof masterSeed.questions)[number]): {
  correctAnswer: Record<string, string>;
  options: ParsedOptionRow[];
} {
  const rawLabel = q.options?.[0]?.label ?? "";
  const pipeParts = rawLabel.split("|");
  const rightStr = (pipeParts[1] ?? "").trim();

  const rightMap: Record<string, string> = {};
  for (const seg of rightStr
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    const m = seg.match(/^([A-Z]):\s*(.+)$/);
    if (m) {
      rightMap[m[1]] = m[2].trim();
    }
  }

  const leftMap: Record<string, string> = {};
  const colonIdx = q.prompt.indexOf(":");
  const promptList = (colonIdx >= 0 ? q.prompt.slice(colonIdx + 1) : q.prompt)
    .trim()
    .replace(/\.$/, "");
  const leftMatches = [...promptList.matchAll(/(\d+)\)\s*([^,]+?)(?=(?:,\s*\d+\))|$)/g)];
  for (const m of leftMatches) {
    leftMap[m[1]] = m[2].trim();
  }

  const correctAnswer: Record<string, string> = {};
  const options: ParsedOptionRow[] = [];
  const pairs = String(q.correct_answer)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  pairs.forEach((pair, idx) => {
    const [lk, rk] = pair.split("-").map((s) => s.trim());
    const term = leftMap[lk] || `Item ${lk}`;
    const target = rightMap[rk] || rk;
    correctAnswer[term] = target;
    options.push({
      id: `${q.id}_opt_${idx + 1}`,
      option_key: term,
      label: term,
      match_target: target,
      is_correct: 1,
      sequence_order: idx + 1,
    });
  });

  return { correctAnswer, options };
}

export function seedDatabase(db: DatabaseSync) {
  const now = new Date().toISOString();
  const deadline = new Date(Date.now() + 21 * 86400 * 1000).toISOString().slice(0, 10);

  // 1. Roles (all 6 RBAC roles preserved)
  const roles = [
    ["role_super_admin", "super_admin", "Super Administrator", "Full platform, security, settings, and RBAC administration", '["*"]'],
    ["role_hr_admin", "hr_admin", "HR Administrator", "Employee onboarding, directory, departments, certificates, and reports", '["employees:*","departments:*","reports:*","certificates:*","notifications:broadcast"]'],
    ["role_training_admin", "training_admin", "Training Administrator", "Courses, videos, quizzes, activities, certificates, and analytics", '["courses:*","videos:*","quizzes:*","activities:*","reports:*","certificates:*","employees:read"]'],
    ["role_dept_manager", "department_manager", "Department Manager", "Department-scoped employee progress and reporting", '["department:reports:read","department:employees:read","learner:*"]'],
    ["role_trainer", "trainer", "Trainer", "Course authoring, question bank, and learner escalation support", '["courses:write","videos:write","quizzes:write","activities:write","support:manage","learner:*"]'],
    ["role_employee", "employee", "Employee", "Standard EPACK Academy learner access", '["learner:*"]'],
  ];
  const insertRole = db.prepare(
    `INSERT OR IGNORE INTO roles (id, code, name, description, permissions_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of roles) insertRole.run(...r, now, now);

  // 2. Departments (all 9 departments from masterSeed.departments)
  const insertDept = db.prepare(
    `INSERT OR IGNORE INTO departments (id, code, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const d of masterSeed.departments) {
    insertDept.run(d.id, d.code, d.name, d.description, now, now);
  }

  // 3. Accounts: Demo accounts are gated behind ENABLE_DEMO_ACCOUNTS="true"
  //    In production, optionally bootstrap a single Super Admin via env vars.
  const enableDemoAccounts = process.env.ENABLE_DEMO_ACCOUNTS === "true";
  const bootstrapAdminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapAdminEmpId = process.env.BOOTSTRAP_ADMIN_EMPLOYEE_ID?.trim().toUpperCase();
  const bootstrapAdminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const bootstrapAdminName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || "Academy Administrator";

  const hasBootstrapAdmin =
    !enableDemoAccounts &&
    Boolean(bootstrapAdminEmail) &&
    Boolean(bootstrapAdminEmpId) &&
    Boolean(bootstrapAdminPassword && bootstrapAdminPassword.length >= 8);

  const seedActorId: string | null = enableDemoAccounts
    ? "usr_admin"
    : hasBootstrapAdmin
      ? "usr_bootstrap_admin"
      : null;

  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (id, email, password_hash, role_id, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)`
  );

  if (enableDemoAccounts) {
    const hashAdmin = bcrypt.hashSync("DemoAdmin!2026", 10);
    const hashHr = bcrypt.hashSync("DemoHR!2026", 10);
    const hashTrainer = bcrypt.hashSync("DemoTrainer!2026", 10);
    const hashManager = bcrypt.hashSync("DemoManager!2026", 10);
    const hashEmployee = bcrypt.hashSync("DemoEmployee!2026", 10);

    const users = [
      ["usr_admin", "admin@demo.epack.local", hashAdmin, "role_super_admin"],
      ["usr_hr", "hr@demo.epack.local", hashHr, "role_hr_admin"],
      ["usr_trainer", "training@demo.epack.local", hashTrainer, "role_training_admin"],
      ["usr_mgr_prod", "manager.prod@demo.epack.local", hashManager, "role_dept_manager"],
      ["usr_emp_1", "aarav.sharma@demo.epack.local", hashEmployee, "role_employee"],
      ["usr_emp_2", "priya.nair@demo.epack.local", hashEmployee, "role_employee"],
      ["usr_emp_3", "rohan.verma@demo.epack.local", hashEmployee, "role_employee"],
      ["usr_emp_4", "meera.iyer@demo.epack.local", hashEmployee, "role_employee"],
      ["usr_emp_5", "kabir.singh@demo.epack.local", hashEmployee, "role_employee"],
      ["usr_emp_6", "ananya.desai@demo.epack.local", hashEmployee, "role_employee"],
    ];
    for (const u of users) insertUser.run(...u, now, now);

    db.prepare(`UPDATE departments SET manager_user_id = 'usr_mgr_prod' WHERE id = 'dept_prod'`).run();
  } else if (hasBootstrapAdmin && bootstrapAdminEmail && bootstrapAdminPassword) {
    const hashBootstrap = bcrypt.hashSync(bootstrapAdminPassword, 10);
    insertUser.run(
      "usr_bootstrap_admin",
      bootstrapAdminEmail,
      hashBootstrap,
      "role_super_admin",
      now,
      now
    );
  }

  // 4. Learning Paths (path_common + all 9 Department Learning Paths from masterSeed.departments)
  const insertPath = db.prepare(
    `INSERT OR IGNORE INTO learning_paths (id, slug, title, description, department_id, is_common, is_active, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
  );
  insertPath.run(
    "path_common",
    "common-eps-foundation",
    "Common Onboarding & EPS Foundation",
    "Mandatory onboarding and foundational EPS curriculum for all EPACK Petrochem employees.",
    null,
    1,
    seedActorId,
    now,
    now
  );
  for (const d of masterSeed.departments) {
    const pathId = `path_${d.code.toLowerCase()}`;
    const slug = `${d.code.toLowerCase()}-learning-path`;
    const title = `${d.name} Learning Path`;
    const desc = `${d.description} (${d.recommended_status})`;
    insertPath.run(pathId, slug, title, desc, d.id, 0, seedActorId, now, now);
  }

  // 5. Employees (demo profiles only when ENABLE_DEMO_ACCOUNTS="true", else optional bootstrap admin)
  const insertEmp = db.prepare(
    `INSERT OR IGNORE INTO employees (id, user_id, employee_id, full_name, department_id, designation, joining_date, assigned_path_id, training_deadline, onboarding_completed, current_level_number, total_xp, current_streak, longest_streak, last_activity_date, avatar_initials, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const today = now.slice(0, 10);
  if (enableDemoAccounts) {
    const employees = [
      ["emp_admin", "usr_admin", "ADM-2026-0001", "Vikram Malhotra", "dept_admin", "Academy Super Administrator", "2024-03-01", "path_admin", deadline, 1, 9, 2850, 14, 18, "VM"],
      ["emp_hr", "usr_hr", "HR-2026-0010", "Neha Kulkarni", "dept_hr", "HR Learning Lead", "2024-06-15", "path_hr", deadline, 1, 4, 920, 6, 9, "NK"],
      ["emp_trainer", "usr_trainer", "TRN-2026-0020", "Dr. Rajesh Menon", "dept_prod", "Lead Industrial Trainer", "2023-11-10", "path_prod", deadline, 1, 9, 3100, 21, 25, "RM"],
      ["emp_mgr", "usr_mgr_prod", "MGR-2026-0030", "Sanjay Deshmukh", "dept_prod", "Production Department Manager", "2022-08-20", "path_prod", deadline, 1, 6, 1680, 9, 12, "SD"],
      ["emp_1", "usr_emp_1", "EMP-2026-0104", "Aarav Sharma", "dept_prod", "Process Line Trainee", "2026-12-01", "path_prod", deadline, 0, 1, 120, 2, 2, "AS"],
      ["emp_2", "usr_emp_2", "EMP-2026-0108", "Priya Nair", "dept_qc", "Quality Control Analyst", "2026-10-12", "path_qc", deadline, 1, 3, 840, 7, 10, "PN"],
      ["emp_3", "usr_emp_3", "EMP-2026-0112", "Rohan Verma", "dept_prod", "Expansion Unit Operator", "2026-09-05", "path_prod", deadline, 1, 4, 1140, 5, 8, "RV"],
      ["emp_4", "usr_emp_4", "EMP-2026-0119", "Meera Iyer", "dept_ehs", "EHS Safety Associate", "2026-08-18", "path_ehs", deadline, 1, 5, 1490, 11, 14, "MI"],
      ["emp_5", "usr_emp_5", "EMP-2026-0124", "Kabir Singh", "dept_wh", "Warehouse Coordinator", "2026-11-04", "path_wh", deadline, 1, 2, 460, 3, 5, "KS"],
      ["emp_6", "usr_emp_6", "EMP-2026-0131", "Ananya Desai", "dept_sales", "Technical Sales Executive", "2026-10-22", "path_sales", deadline, 1, 3, 730, 4, 6, "AD"],
    ];
    for (const e of employees) {
      insertEmp.run(
        e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8],
        e[9], e[10], e[11], e[12], e[13], today, e[14], now, now
      );
    }
  } else if (hasBootstrapAdmin && bootstrapAdminEmpId) {
    const initials = bootstrapAdminName
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AA";
    insertEmp.run(
      "emp_bootstrap_admin",
      "usr_bootstrap_admin",
      bootstrapAdminEmpId,
      bootstrapAdminName,
      "dept_admin",
      "Academy Super Administrator",
      today,
      "path_admin",
      null,
      1,
      1,
      0,
      0,
      0,
      today,
      initials,
      now,
      now
    );
  }

  // 6. Courses (All 9 Levels from masterSeed.courses) + v1 course_versions snapshots
  const insertCourse = db.prepare(
    `INSERT OR IGNORE INTO courses (id, slug, title, subtitle, description, level_number, category, is_demo, approval_status, version, estimated_minutes, passing_score, is_published, is_archived, prerequisite_course_id, thumbnail_key, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertCourseVersion = db.prepare(
    `INSERT OR IGNORE INTO course_versions (id, course_id, version_number, changelog, snapshot_json, published_by, created_at) VALUES (?, ?, 1, ?, ?, ?, ?)`
  );
  for (const c of masterSeed.courses) {
    insertCourse.run(
      c.id,
      c.slug,
      c.title,
      c.subtitle,
      c.description,
      c.level_number,
      c.category,
      1, // Governance: is_demo = 1 until explicit EPACK Admin approval
      "pending_review", // Governance: approval_status = 'pending_review' by default
      c.version ?? 1,
      c.estimated_minutes,
      c.passing_score,
      c.is_published ?? 1,
      c.is_archived ?? 0,
      c.prerequisite_course_id ?? null,
      c.thumbnail_key,
      seedActorId,
      now,
      now
    );
    insertCourseVersion.run(
      `cver_${c.id}_v1`,
      c.id,
      `Initial ${masterSeed.meta.version} EPACK curriculum snapshot pending technical approval.`,
      JSON.stringify({
        id: c.id,
        slug: c.slug,
        title: c.title,
        level: c.level_number,
        passing_score: c.passing_score,
        is_demo: true,
        approval_status: "pending_review",
        seed_version: masterSeed.meta.version,
      }),
      seedActorId,
      now
    );
  }

  // Link courses to Common Path + all 9 Department Learning Paths
  const insertPathCourse = db.prepare(
    `INSERT OR IGNORE INTO learning_path_courses (id, learning_path_id, course_id, sequence_order, is_mandatory) VALUES (?, ?, ?, ?, ?)`
  );
  const commonCourses = ["crs_lvl_01", "crs_lvl_02", "crs_lvl_07", "crs_lvl_08"];
  commonCourses.forEach((cid, idx) => {
    insertPathCourse.run(`lpc_path_common_${idx + 1}`, "path_common", cid, idx + 1, 1);
  });
  for (const d of masterSeed.departments) {
    const pathId = `path_${d.code.toLowerCase()}`;
    d.mandatory_levels.forEach((lvlCode, idx) => {
      const courseId = levelCodeToCourseId(lvlCode);
      insertPathCourse.run(`lpc_${pathId}_${idx + 1}`, pathId, courseId, idx + 1, 1);
    });
  }

  // 7. Modules (all 19) & Lessons (all 19)
  const insertMod = db.prepare(
    `INSERT OR IGNORE INTO modules (id, course_id, title, description, sequence_order, is_locked_by_default, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const m of masterSeed.modules) {
    insertMod.run(
      m.id,
      m.course_id,
      m.title,
      m.description,
      m.sequence_order,
      m.is_locked_by_default ?? 0,
      now,
      now
    );
  }

  // Pre-index primary activity slug per lesson & module_id per lesson
  const primaryActivityByLesson = new Map<string, string>();
  for (const a of masterSeed.activities) {
    if (a.lesson_id && !primaryActivityByLesson.has(a.lesson_id)) {
      primaryActivityByLesson.set(a.lesson_id, a.slug);
    }
  }
  const lessonModuleMap = new Map<string, string>();
  const videoLessonIds = new Set(EPACK_VIDEO_SERIES.map((ep) => ep.lessonId));

  const insertLesson = db.prepare(
    `INSERT OR IGNORE INTO lessons (id, module_id, course_id, slug, title, summary, learning_objectives_json, key_points_json, definitions_json, transcript, visual_asset_keys_json, sequence_order, lesson_type, completion_criteria_json, xp_reward, estimated_minutes, approval_status, is_published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const l of masterSeed.lessons) {
    lessonModuleMap.set(l.id, l.module_id);
    const hasLessonVideo = videoLessonIds.has(l.id);
    const enrichedCriteria = {
      ...(l.completion_criteria ?? {}),
      require_video: hasLessonVideo,
      next_activity_slug: primaryActivityByLesson.get(l.id) ?? null,
      approval_badge_text: l.approval_badge_text,
      source_documents: l.source_documents,
      video_requirement: l.video_requirement,
      external_lesson_id: l.external_lesson_id,
    };

    insertLesson.run(
      l.id,
      l.module_id,
      l.course_id,
      l.slug,
      l.title,
      l.summary,
      JSON.stringify(l.learning_objectives ?? []),
      JSON.stringify(l.key_points ?? []),
      JSON.stringify(l.definitions ?? []),
      l.transcript,
      JSON.stringify(l.visual_asset_keys ?? []),
      l.sequence_order,
      l.lesson_type,
      JSON.stringify(enrichedCriteria),
      l.xp_reward ?? 60,
      l.estimated_minutes ?? 20,
      "pending_review", // Governance: pending_review by default
      l.is_published ?? 1,
      now,
      now
    );
  }

  // 8. EPACK EPS Beginner Video Series (All 14 real Hindi animated episodes in private storage/videos/series/)
  const insertVideo = db.prepare(
    `INSERT OR IGNORE INTO videos (id, lesson_id, title, description, file_path, mime_type, file_size_bytes, duration_seconds, subtitle_vtt_path, thumbnail_key, min_watch_percent, require_uninterrupted, uploaded_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'video/mp4', ?, ?, ?, ?, ?, 0, ?, ?, ?)`
  );
  for (const ep of EPACK_VIDEO_SERIES) {
    const absPath = path.join(process.cwd(), ep.filePath);
    const size = fs.existsSync(absPath) ? fs.statSync(absPath).size : 30 * 1024 * 1024;
    insertVideo.run(
      ep.id,
      ep.lessonId,
      ep.title,
      ep.description,
      ep.filePath,
      size,
      ep.durationSeconds,
      null,
      ep.thumbnailKey,
      ep.minWatchPercent,
      seedActorId,
      now,
      now
    );
  }

  // 9. Interactive Activities (All 12: ACTIVITY01–ACTIVITY12 mapped to playable engine configs)
  const insertActivity = db.prepare(
    `INSERT OR IGNORE INTO activities (id, lesson_id, course_id, slug, title, instructions, activity_type, config_json, passing_score, time_limit_seconds, xp_reward, is_demo, approval_status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending_review', ?, ?, ?)`
  );
  for (const a of masterSeed.activities) {
    const fullConfig = buildActivityConfig({
      id: a.id,
      external_activity_id: a.external_activity_id,
      slug: a.slug,
      activity_type: a.activity_type,
      config: a.config as Record<string, unknown>,
    });
    // Governance: safety activities never have countdown timers
    const timeLimit = a.course_id === "crs_lvl_07" ? null : (a.time_limit_seconds ?? null);
    insertActivity.run(
      a.id,
      a.lesson_id ?? null,
      a.course_id ?? null,
      a.slug,
      a.title,
      a.instructions,
      a.activity_type,
      JSON.stringify(fullConfig),
      a.passing_score ?? 80,
      timeLimit,
      a.xp_reward ?? 75,
      seedActorId,
      now,
      now
    );
  }

  // 10. Quizzes (All 9 Level Quizzes) & Questions (All 54 Questions Q01–Q54)
  const insertQuiz = db.prepare(
    `INSERT OR IGNORE INTO quizzes (id, course_id, lesson_id, slug, title, description, is_final_assessment, passing_score, max_attempts, time_limit_seconds, randomize_questions, randomize_options, feedback_mode, xp_reward, approval_status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?, ?)`
  );
  for (const qz of masterSeed.quizzes) {
    // Governance: Level 07 EHS assessment strictly has NO countdown timer
    const timeLimit =
      qz.id === "quiz_lvl_07" || qz.course_id === "crs_lvl_07"
        ? null
        : (qz.time_limit_seconds ?? null);
    insertQuiz.run(
      qz.id,
      qz.course_id ?? null,
      qz.lesson_id ?? null,
      qz.slug,
      qz.title,
      qz.description,
      qz.is_final_assessment ?? 0,
      qz.passing_score ?? 75,
      qz.max_attempts ?? 3,
      timeLimit,
      qz.randomize_questions ?? 1,
      qz.randomize_options ?? 1,
      qz.feedback_mode ?? "end_of_test",
      qz.xp_reward ?? 100,
      seedActorId,
      now,
      now
    );
  }

  const insertQuestion = db.prepare(
    `INSERT OR IGNORE INTO questions (id, quiz_id, course_id, module_id, question_type, prompt, scenario_context, image_asset_key, correct_answer_json, explanation, reference_lesson_id, difficulty, points, sequence_order, pool_tag, approval_status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)`
  );
  const insertOption = db.prepare(
    `INSERT OR IGNORE INTO answer_options (id, question_id, option_key, label, match_target, is_correct, sequence_order) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  for (const q of masterSeed.questions) {
    const modId = q.reference_lesson_id ? (lessonModuleMap.get(q.reference_lesson_id) ?? null) : null;
    let correctAnswerPayload: unknown = q.correct_answer;
    let optionRows: ParsedOptionRow[] = (q.options ?? []).map((opt) => ({
      id: opt.id,
      option_key: opt.option_key,
      label: opt.label,
      match_target: opt.match_target ?? null,
      is_correct: opt.is_correct ?? 0,
      sequence_order: opt.sequence_order ?? 1,
    }));

    if (q.question_type === "matching") {
      const expanded = expandMatchingQuestion(q);
      correctAnswerPayload = expanded.correctAnswer;
      optionRows = expanded.options;
    } else if (q.question_type === "ordering" && Array.isArray(q.correct_answer)) {
      const keyToLabel = new Map(optionRows.map((o) => [String(o.option_key), o.label]));
      correctAnswerPayload = q.correct_answer.map((k) => keyToLabel.get(String(k)) ?? String(k));
    }

    insertQuestion.run(
      q.id,
      q.quiz_id,
      q.course_id,
      modId,
      q.question_type,
      q.prompt,
      q.scenario_context ?? null,
      null,
      JSON.stringify(correctAnswerPayload),
      q.explanation,
      q.reference_lesson_id ?? null,
      q.difficulty ?? "medium",
      q.points ?? 10,
      q.sequence_order ?? 1,
      q.pool_tag ?? null,
      now,
      now
    );

    for (const opt of optionRows) {
      insertOption.run(
        opt.id,
        q.id,
        opt.option_key,
        opt.label,
        opt.match_target,
        opt.is_correct,
        opt.sequence_order
      );
    }
  }

  // 11. Badges (All 8 Required — criteria slugs aligned to ACTIVITY01–ACTIVITY12)
  const badges = [
    ["bdg_first_step", "first_step", "First Step", "Completed Academy onboarding or finished your first lesson.", "sparkles", "onboarding", '{"trigger":"first_step"}', 40],
    ["bdg_eps_explorer", "eps_explorer", "EPS Explorer", "Completed Level 01: EPACK Company Introduction & EPS Foundation.", "compass", "foundation", '{"course_id":"crs_lvl_01"}', 75],
    ["bdg_material_master", "material_master", "Material Master", "Mastered interactive bead identification or polymer chain science.", "atom", "science", '{"activity_slug":"eps-bead-identifier"}', 80],
    ["bdg_process_nav", "process_navigator", "Process Navigator", "Successfully completed the Production Sequence or Factory Explorer challenge.", "factory", "process", '{"activity_slug":"production-sequence-challenge"}', 80],
    ["bdg_quality_det", "quality_detective", "Quality Detective", "Completed Defect Detective or Density Table Challenge inspection.", "search_check", "quality", '{"activity_slug":"defect-detective"}', 85],
    ["bdg_safety_champ", "safety_champion", "Safety Champion", "Completed Safety Mission with compliant workplace safety decisions.", "shield", "safety", '{"activity_slug":"safety-mission"}', 100],
    ["bdg_streak", "learning_streak", "Learning Streak", "Maintained 3 or more consecutive days of active academy learning.", "flame", "consistency", '{"streak_days":3}', 60],
    ["bdg_final_cert", "final_certification", "Final Certification", "Passed a certification assessment and earned an Academy Certificate.", "award", "certification", '{"certificate":true}', 150],
  ];
  const insertBadge = db.prepare(
    `INSERT OR IGNORE INTO badges (id, code, name, description, icon_key, category, criteria_json, xp_bonus, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const b of badges) insertBadge.run(...b, now);

  // 12. Enrolments, sample badges, XP, demo certificates & notifications
  const insertEnrol = db.prepare(
    `INSERT OR IGNORE INTO employee_enrolments (id, user_id, course_id, course_version, status, progress_percent, assigned_by, due_date, started_at, completed_at, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const allCourseIds = masterSeed.courses.map((c) => c.id);

  if (enableDemoAccounts) {
    // Demo employee 1 (Aarav Sharma): Level 1 unlocked, Levels 2-9 locked so true level unlocking works!
    allCourseIds.forEach((cid, idx) => {
      const status = idx === 0 ? "unlocked" : "locked";
      insertEnrol.run(`enr_emp1_${idx + 1}`, "usr_emp_1", cid, status, 0, seedActorId, deadline, idx === 0 ? now : null, null, now, now);
    });

    // Super admin, Trainer, HR, Manager: all unlocked for preview/review
    for (const uid of ["usr_admin", "usr_trainer", "usr_hr", "usr_mgr_prod"]) {
      allCourseIds.forEach((cid, idx) => {
        const done = uid === "usr_admin" && idx < 2;
        insertEnrol.run(
          `enr_${uid}_${idx + 1}`, uid, cid,
          done ? "completed" : "unlocked",
          done ? 100 : 0, seedActorId, deadline, now, done ? now : null, now, now
        );
      });
    }

    // Other demo employees with realistic varied completion for analytics & leaderboard
    const otherProgress: Array<[string, number]> = [
      ["usr_emp_2", 3],
      ["usr_emp_3", 4],
      ["usr_emp_4", 5],
      ["usr_emp_5", 2],
      ["usr_emp_6", 3],
    ];
    for (const [uid, lvl] of otherProgress) {
      allCourseIds.forEach((cid, idx) => {
        const levelNum = idx + 1;
        const status = levelNum < lvl ? "completed" : levelNum === lvl ? "in_progress" : "locked";
        const pct = status === "completed" ? 100 : status === "in_progress" ? 45 : 0;
        insertEnrol.run(
          `enr_${uid}_${levelNum}`, uid, cid, status, pct, seedActorId, deadline,
          status !== "locked" ? now : null, status === "completed" ? now : null, now, now
        );
      });
    }

    // Seed initial badges for demo learners & admin
    const insertEmpBadge = db.prepare(
      `INSERT OR IGNORE INTO employee_badges (id, user_id, badge_id, earned_at) VALUES (?, ?, ?, ?)`
    );
    insertEmpBadge.run("eb_1", "usr_emp_1", "bdg_first_step", now);
    insertEmpBadge.run("eb_2", "usr_emp_2", "bdg_first_step", now);
    insertEmpBadge.run("eb_3", "usr_emp_2", "bdg_eps_explorer", now);
    insertEmpBadge.run("eb_4", "usr_emp_2", "bdg_quality_det", now);
    insertEmpBadge.run("eb_5", "usr_emp_3", "bdg_first_step", now);
    insertEmpBadge.run("eb_6", "usr_emp_3", "bdg_eps_explorer", now);
    insertEmpBadge.run("eb_7", "usr_emp_3", "bdg_process_nav", now);
    insertEmpBadge.run("eb_8", "usr_emp_4", "bdg_first_step", now);
    insertEmpBadge.run("eb_9", "usr_emp_4", "bdg_safety_champ", now);
    insertEmpBadge.run("eb_10", "usr_emp_4", "bdg_streak", now);
    insertEmpBadge.run("eb_11", "usr_admin", "bdg_first_step", now);
    insertEmpBadge.run("eb_12", "usr_admin", "bdg_eps_explorer", now);
    insertEmpBadge.run("eb_13", "usr_admin", "bdg_final_cert", now);

    // Seed initial XP ledger entries for Aarav Sharma
    const insertXp = db.prepare(
      `INSERT OR IGNORE INTO xp_transactions (id, user_id, amount, source_type, source_id, description, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertXp.run("xp_seed_1", "usr_emp_1", 80, "onboarding", "welcome", "Academy Account Activation Bonus", "seed_welcome_usr_emp_1", now);
    insertXp.run("xp_seed_2", "usr_emp_1", 40, "badge", "bdg_first_step", "Badge Unlocked: First Step", "seed_badge_first_step_usr_emp_1", now);

    // Seed sample demo certificates (is_demo = 1 — SAMPLE / DEMO watermark remains active until approved)
    const validUntil = new Date(Date.now() + 365 * 86400 * 1000).toISOString();
    const insertCert = db.prepare(
      `INSERT OR IGNORE INTO certificates (id, certificate_code, user_id, course_id, course_version, course_title, employee_name, employee_code, assessment_score, issued_at, valid_until, status, signatory_placeholder, is_demo, verification_url, created_at) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'active', ?, 1, ?, ?)`
    );
    insertCert.run(
      "cert_demo_priya", "EPACK-DEMO-2026-0108", "usr_emp_2", "crs_lvl_01",
      "Level 01 - EPACK Company Introduction & EPS Foundation (Demo Course)", "Priya Nair", "EMP-2026-0108", 92,
      now, validUntil, "Head of Training & Development (Pending EPACK Approval)",
      "/verify/EPACK-DEMO-2026-0108", now
    );
    insertCert.run(
      "cert_demo_admin", "EPACK-DEMO-2026-0001", "usr_admin", "crs_lvl_01",
      "Level 01 - EPACK Company Introduction & EPS Foundation (Demo Course)", "Vikram Malhotra", "ADM-2026-0001", 98,
      now, validUntil, "Head of Training & Development (Pending EPACK Approval)",
      "/verify/EPACK-DEMO-2026-0001", now
    );

    // Seed notifications (updated to master seed slugs)
    const insertNotif = db.prepare(
      `INSERT OR IGNORE INTO notifications (id, user_id, type, title, message, action_url, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    );
    insertNotif.run("ntf_1", "usr_emp_1", "assignment", "New Module Assigned: Level 01 — EPACK Company Introduction & EPS Foundation", "Welcome to EPACK EPS Academy! Start with LESSON01 to begin your Production Learning Path.", "/courses/level-01-company-eps-foundation", now);
    insertNotif.run("ntf_2", "usr_emp_1", "assessment", "Assessment Pending: Level 01 Assessment", "Complete the 3 Level 01 lessons and pass the Level 01 assessment to unlock Level 02 and generate your sample certificate.", "/quizzes/level-01-assessment", now);
    insertNotif.run("ntf_3", "usr_emp_1", "deadline", "Training Deadline Approaching", `Your assigned onboarding training target date is ${deadline}. Maintain your daily streak to finish ahead of schedule.`, "/journey", now);
    insertNotif.run("ntf_4", "usr_admin", "system", "14 Open Technical Review Flags (TR-01 to TR-14)", "Review open QC, Production, and EHS technical flags in Admin Studio -> Courses before approving curriculum levels.", "/admin/courses", now);
  } else if (hasBootstrapAdmin) {
    allCourseIds.forEach((cid, idx) => {
      insertEnrol.run(
        `enr_bootstrap_${idx + 1}`,
        "usr_bootstrap_admin",
        cid,
        "unlocked",
        0,
        seedActorId,
        null,
        now,
        null,
        now,
        now
      );
    });
    db.prepare(
      `INSERT OR IGNORE INTO notifications (id, user_id, type, title, message, action_url, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(
      "ntf_bootstrap_tr",
      "usr_bootstrap_admin",
      "system",
      "14 Open Technical Review Flags (TR-01 to TR-14)",
      "Review open QC, Production, and EHS technical flags in Admin Studio -> Courses before approving curriculum levels.",
      "/admin/courses",
      now
    );
  }

  // Seed System Settings (official_epack_approved stays false until Admin approves)
  const settings: Array<[string, unknown]> = [
    ["leaderboard_enabled", { enabled: true }],
    ["video_completion_defaults", { min_watch_percent: 70, require_uninterrupted: false }],
    ["certificate_config", {
      min_passing_score: 70,
      max_retakes: 3,
      validity_days: 365,
      renewal_window_days: 30,
      mandatory_course_ids: ["crs_lvl_01"],
      signatory_placeholder: "Head of Training & Development (Pending EPACK Approval)",
      official_epack_approved: false,
      disclaimer_text: "SAMPLE / DEMO CERTIFICATE — Pending formal EPACK Petrochem certification wording and signatory approval."
    }],
    ["ai_companion_config", { enabled: true, hindi_enabled: true, strict_approved_only: true }],
    ["brand_config", {
      academy_name: "EPACK EPS ACADEMY",
      tagline: "Learn the Material. Master the Process. Shape the Future.",
      logo_status: "placeholder_awaiting_official_epack_logo"
    }],
  ];
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO system_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?)`
  );
  for (const [k, v] of settings) {
    insertSetting.run(k, JSON.stringify(v), seedActorId, now);
  }

  // Initial Audit Log
  db.prepare(
    `INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, metadata_json, ip_address, created_at) VALUES ('aud_init_1', ?, 'SYSTEM_SEED_COMPLETE', 'system', 'epack-eps-academy', ?, '127.0.0.1', ?)`
  ).run(
    seedActorId,
    JSON.stringify({
      courses: masterSeed.courses.length,
      modules: masterSeed.modules.length,
      lessons: masterSeed.lessons.length,
      activities: masterSeed.activities.length,
      quizzes: masterSeed.quizzes.length,
      questions: masterSeed.questions.length,
      departments: masterSeed.departments.length,
      technical_review_flags: masterSeed.technical_review_flags.length,
      demo_mode: enableDemoAccounts,
    }),
    now
  );
}

registerSeeder(seedDatabase);
