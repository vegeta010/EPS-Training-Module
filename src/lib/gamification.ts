import "@/lib/db/seed";
import { dbAll, dbGet, dbRun, newId, nowIso, safeJsonParse } from "@/lib/db";

/**
 * Server-validated idempotent XP award.
 * Enforces UNIQUE(idempotency_key) to prevent XP farming via repeated clicks.
 */
export function awardXp(params: {
  userId: string;
  amount: number;
  sourceType: string;
  sourceId: string;
  description: string;
  idempotencyKey: string;
}): { awarded: boolean; amount: number; totalXp: number } {
  const safeAmount = Math.max(0, Math.min(1000, Math.round(params.amount)));
  if (safeAmount <= 0) {
    const emp = dbGet<{ total_xp: number }>(
      `SELECT total_xp FROM employees WHERE user_id = ?`,
      [params.userId]
    );
    return { awarded: false, amount: 0, totalXp: emp?.total_xp ?? 0 };
  }

  const existing = dbGet<{ id: string }>(
    `SELECT id FROM xp_transactions WHERE idempotency_key = ?`,
    [params.idempotencyKey]
  );

  if (existing) {
    const emp = dbGet<{ total_xp: number }>(
      `SELECT total_xp FROM employees WHERE user_id = ?`,
      [params.userId]
    );
    return { awarded: false, amount: 0, totalXp: emp?.total_xp ?? 0 };
  }

  const now = nowIso();
  dbRun(
    `INSERT INTO xp_transactions (id, user_id, amount, source_type, source_id, description, idempotency_key, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId("xp"),
      params.userId,
      safeAmount,
      params.sourceType,
      params.sourceId,
      params.description,
      params.idempotencyKey,
      now,
    ]
  );

  dbRun(
    `UPDATE employees SET total_xp = total_xp + ?, updated_at = ? WHERE user_id = ?`,
    [safeAmount, now, params.userId]
  );

  updateUserStreak(params.userId);

  const emp = dbGet<{ total_xp: number }>(
    `SELECT total_xp FROM employees WHERE user_id = ?`,
    [params.userId]
  );
  return { awarded: true, amount: safeAmount, totalXp: emp?.total_xp ?? safeAmount };
}

export function updateUserStreak(userId: string): {
  currentStreak: number;
  longestStreak: number;
} {
  const emp = dbGet<{
    current_streak: number;
    longest_streak: number;
    last_activity_date: string | null;
  }>(
    `SELECT current_streak, longest_streak, last_activity_date FROM employees WHERE user_id = ?`,
    [userId]
  );
  if (!emp) return { currentStreak: 0, longestStreak: 0 };

  const today = new Date().toISOString().slice(0, 10);
  if (emp.last_activity_date === today) {
    return { currentStreak: emp.current_streak, longestStreak: emp.longest_streak };
  }

  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
  const nextStreak = emp.last_activity_date === yesterday ? emp.current_streak + 1 : 1;
  const nextLongest = Math.max(emp.longest_streak, nextStreak);

  dbRun(
    `UPDATE employees SET current_streak = ?, longest_streak = ?, last_activity_date = ?, updated_at = ? WHERE user_id = ?`,
    [nextStreak, nextLongest, today, nowIso(), userId]
  );

  if (nextStreak >= 3) {
    unlockBadge(userId, "learning_streak");
  }

  return { currentStreak: nextStreak, longestStreak: nextLongest };
}

export function createNotification(params: {
  userId: string;
  type: "assignment" | "assessment" | "certificate" | "deadline" | "system" | "achievement";
  title: string;
  message: string;
  actionUrl?: string | null;
}) {
  dbRun(
    `INSERT INTO notifications (id, user_id, type, title, message, action_url, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      newId("ntf"),
      params.userId,
      params.type,
      params.title,
      params.message,
      params.actionUrl ?? null,
      nowIso(),
    ]
  );
}

export function unlockBadge(
  userId: string,
  badgeCode: string
): { unlocked: boolean; badgeName?: string } {
  const badge = dbGet<{
    id: string;
    name: string;
    xp_bonus: number;
  }>(`SELECT id, name, xp_bonus FROM badges WHERE code = ?`, [badgeCode]);
  if (!badge) return { unlocked: false };

  const already = dbGet<{ id: string }>(
    `SELECT id FROM employee_badges WHERE user_id = ? AND badge_id = ?`,
    [userId, badge.id]
  );
  if (already) return { unlocked: false };

  dbRun(
    `INSERT INTO employee_badges (id, user_id, badge_id, earned_at) VALUES (?, ?, ?, ?)`,
    [newId("eb"), userId, badge.id, nowIso()]
  );

  if (badge.xp_bonus > 0) {
    awardXp({
      userId,
      amount: badge.xp_bonus,
      sourceType: "badge",
      sourceId: badge.id,
      description: `Badge Unlocked: ${badge.name}`,
      idempotencyKey: `badge_unlock:${userId}:${badge.id}`,
    });
  }

  createNotification({
    userId,
    type: "achievement",
    title: `Badge Unlocked: ${badge.name}`,
    message: `Congratulations! You earned the "${badge.name}" achievement badge (+${badge.xp_bonus} XP).`,
    actionUrl: "/achievements",
  });

  return { unlocked: true, badgeName: badge.name };
}

export function recalculateCourseProgress(
  userId: string,
  courseId: string
): {
  progressPercent: number;
  completedCourse: boolean;
  unlockedNextCourseSlug: string | null;
} {
  const course = dbGet<{
    id: string;
    slug: string;
    title: string;
    level_number: number;
    version: number;
  }>(`SELECT id, slug, title, level_number, version FROM courses WHERE id = ?`, [courseId]);
  if (!course) {
    return { progressPercent: 0, completedCourse: false, unlockedNextCourseSlug: null };
  }

  const totalLessons =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM lessons WHERE course_id = ? AND is_published = 1`,
      [courseId]
    )?.cnt ?? 0;

  const completedLessons =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM lesson_progress WHERE user_id = ? AND course_id = ? AND status = 'completed'`,
      [userId, courseId]
    )?.cnt ?? 0;

  const finalQuiz = dbGet<{ id: string }>(
    `SELECT id FROM quizzes
     WHERE course_id = ? AND (is_final_assessment = 1 OR lesson_id IS NULL)
     ORDER BY is_final_assessment DESC, created_at ASC
     LIMIT 1`,
    [courseId]
  );

  const passedFinalQuiz = finalQuiz
    ? Boolean(
        dbGet<{ id: string }>(
          `SELECT id FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? AND passed = 1 LIMIT 1`,
          [userId, finalQuiz.id]
        )
      )
    : true;

  const totalUnits = totalLessons + (finalQuiz ? 1 : 0);
  const completedUnits = completedLessons + (finalQuiz && passedFinalQuiz ? 1 : 0);
  const progressPercent =
    totalUnits > 0 ? Math.min(100, Math.round((completedUnits / totalUnits) * 100)) : 0;

  const completedCourse =
    (totalLessons === 0 || completedLessons >= totalLessons) && passedFinalQuiz;

  const now = nowIso();
  const nextStatus = completedCourse
    ? "completed"
    : completedUnits > 0
      ? "in_progress"
      : "unlocked";

  const existing = dbGet<{ id: string; status: string }>(
    `SELECT id, status FROM employee_enrolments WHERE user_id = ? AND course_id = ?`,
    [userId, courseId]
  );

  if (existing) {
    dbRun(
      `UPDATE employee_enrolments
       SET status = ?, progress_percent = ?, course_version = ?,
           started_at = COALESCE(started_at, ?),
           completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, ?) ELSE completed_at END,
           updated_at = ?
       WHERE id = ?`,
      [nextStatus, progressPercent, course.version, now, nextStatus, now, now, existing.id]
    );
  } else {
    dbRun(
      `INSERT INTO employee_enrolments (id, user_id, course_id, course_version, status, progress_percent, started_at, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("enr"),
        userId,
        courseId,
        course.version,
        nextStatus,
        progressPercent,
        now,
        completedCourse ? now : null,
        now,
        now,
      ]
    );
  }

  let unlockedNextCourseSlug: string | null = null;

  if (completedCourse || passedFinalQuiz) {
    // Unlock any course whose prerequisite is this course
    const dependents = dbAll<{ id: string; slug: string; title: string; level_number: number }>(
      `SELECT id, slug, title, level_number FROM courses WHERE prerequisite_course_id = ? AND is_archived = 0`,
      [courseId]
    );

    for (const dep of dependents) {
      const depEnrol = dbGet<{ id: string; status: string }>(
        `SELECT id, status FROM employee_enrolments WHERE user_id = ? AND course_id = ?`,
        [userId, dep.id]
      );
      if (depEnrol && depEnrol.status === "locked") {
        dbRun(
          `UPDATE employee_enrolments SET status = 'unlocked', updated_at = ? WHERE id = ?`,
          [now, depEnrol.id]
        );
        unlockedNextCourseSlug = dep.slug;
        dbRun(
          `UPDATE employees SET current_level_number = MAX(current_level_number, ?), updated_at = ? WHERE user_id = ?`,
          [dep.level_number, now, userId]
        );
        createNotification({
          userId,
          type: "assignment",
          title: `Level ${String(dep.level_number).padStart(2, "0")} Unlocked: ${dep.title}`,
          message: `You completed ${course.title} and unlocked the next level of your EPACK EPS Academy journey!`,
          actionUrl: `/courses/${dep.slug}`,
        });
      }
    }

    if (courseId === "crs_lvl_01") {
      unlockBadge(userId, "eps_explorer");
    }
  }

  return { progressPercent, completedCourse, unlockedNextCourseSlug };
}

export function issueCourseCertificate(params: {
  userId: string;
  courseId: string;
  assessmentScore: number;
}): {
  certificateId: string;
  certificateCode: string;
  newlyIssued: boolean;
} | null {
  const emp = dbGet<{ full_name: string; employee_id: string }>(
    `SELECT full_name, employee_id FROM employees WHERE user_id = ?`,
    [params.userId]
  );
  const course = dbGet<{ id: string; title: string; version: number; is_demo: number }>(
    `SELECT id, title, version, is_demo FROM courses WHERE id = ?`,
    [params.courseId]
  );
  if (!emp || !course) return null;

  const existing = dbGet<{ id: string; certificate_code: string }>(
    `SELECT id, certificate_code FROM certificates WHERE user_id = ? AND course_id = ? AND status = 'active' LIMIT 1`,
    [params.userId, params.courseId]
  );

  if (existing) {
    // Update best assessment score if improved
    dbRun(
      `UPDATE certificates SET assessment_score = MAX(assessment_score, ?) WHERE id = ?`,
      [params.assessmentScore, existing.id]
    );
    return {
      certificateId: existing.id,
      certificateCode: existing.certificate_code,
      newlyIssued: false,
    };
  }

  const settingRow = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'certificate_config'`
  );
  const certConfig = safeJsonParse<{
    validity_days?: number;
    signatory_placeholder?: string;
    official_epack_approved?: boolean;
  }>(settingRow?.value_json, {});

  const validityDays = certConfig.validity_days ?? 365;
  const now = new Date();
  const validUntil = new Date(now.getTime() + validityDays * 86400 * 1000).toISOString();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const prefix = certConfig.official_epack_approved ? "EPACK-CERT" : "EPACK-DEMO";
  const certificateCode = `${prefix}-${now.getFullYear()}-${emp.employee_id.slice(-4)}-${suffix}`;
  const certificateId = newId("cert");

  dbRun(
    `INSERT INTO certificates (
      id, certificate_code, user_id, course_id, course_version, course_title,
      employee_name, employee_code, assessment_score, issued_at, valid_until,
      status, signatory_placeholder, is_demo, verification_url, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
    [
      certificateId,
      certificateCode,
      params.userId,
      course.id,
      course.version,
      course.is_demo ? `${course.title} (Demo Course)` : course.title,
      emp.full_name,
      emp.employee_id,
      params.assessmentScore,
      now.toISOString(),
      validUntil,
      certConfig.signatory_placeholder ??
        "Head of Training & Development (Pending EPACK Approval)",
      certConfig.official_epack_approved ? 0 : 1,
      `/verify/${certificateCode}`,
      now.toISOString(),
    ]
  );

  unlockBadge(params.userId, "final_certification");

  createNotification({
    userId: params.userId,
    type: "certificate",
    title: `Certificate Unlocked: ${course.title}`,
    message: `Your certificate (${certificateCode}) is ready to preview and download as PDF.`,
    actionUrl: "/certificates",
  });

  return { certificateId, certificateCode, newlyIssued: true };
}
