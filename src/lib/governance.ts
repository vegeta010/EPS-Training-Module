import "@/lib/db/seed";
import { dbGet, safeJsonParse } from "@/lib/db";
import { EPACK_VIDEO_SERIES } from "@/lib/videos/series-catalog";

export interface BannerState {
  show: boolean;
  pendingCourseCount: number;
  title: string;
  message: string;
}

/**
 * Returns curriculum banner state strictly from live database approval status.
 * Automatically clears when Admins mark all published courses as "approved"
 * (which sets is_demo = 0) or explicitly set demo_banner_enabled = false.
 */
export function getCurriculumBannerState(): BannerState {
  const overrideRow = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'demo_banner_enabled'`
  );
  if (overrideRow) {
    const parsed = safeJsonParse<{ enabled?: boolean }>(overrideRow.value_json, {});
    if (parsed.enabled === false) {
      return { show: false, pendingCourseCount: 0, title: "", message: "" };
    }
  }

  const pendingRow = dbGet<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM courses WHERE is_published = 1 AND is_archived = 0 AND is_demo = 1`
  );
  const pendingCount = pendingRow?.cnt ?? 0;

  if (pendingCount === 0) {
    return { show: false, pendingCourseCount: 0, title: "", message: "" };
  }

  return {
    show: true,
    pendingCourseCount: pendingCount,
    title: "CURRICULUM REVIEW ACTIVE",
    message:
      "EP01–EP14 animated Hindi videos are loaded (EP03–14 are review drafts). Official EPACK SOPs, approved technical limits, and sign-offs are pending review in Admin Studio.",
  };
}

/**
 * Checks whether an individual course is still unapproved / demo.
 */
export function isCourseDemo(courseId: string): boolean {
  const row = dbGet<{ is_demo: number }>(
    `SELECT is_demo FROM courses WHERE id = ?`,
    [courseId]
  );
  return Boolean(row?.is_demo);
}

/**
 * Checks whether certification wording/signatories are still awaiting formal EPACK approval.
 */
export function isCertificationDemo(): boolean {
  const row = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'certificate_config'`
  );
  const cfg = safeJsonParse<{ official_epack_approved?: boolean }>(row?.value_json, {
    official_epack_approved: false,
  });
  return cfg.official_epack_approved !== true;
}

/**
 * Checks whether any video series episode is still a draft review build.
 */
export function hasDraftVideoEpisodes(): boolean {
  return EPACK_VIDEO_SERIES.some((ep) => !ep.isRecordedFinal);
}
