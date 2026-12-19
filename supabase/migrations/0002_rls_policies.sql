-- ============================================================================
-- EPACK EPS ACADEMY — Production PostgreSQL / Supabase RLS Security Policies
-- Enforces strict employee data isolation, department-manager scoping,
-- and server-only mutations for XP, completions, scores, and certificates.
-- ============================================================================

CREATE OR REPLACE FUNCTION app_current_role() RETURNS TEXT AS $$
  SELECT r.code
  FROM users u
  JOIN roles r ON r.id = u.role_id
  WHERE u.id = auth.uid()::text
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION app_current_department() RETURNS TEXT AS $$
  SELECT e.department_id
  FROM employees e
  WHERE e.user_id = auth.uid()::text
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION app_is_admin() RETURNS BOOLEAN AS $$
  SELECT app_current_role() IN ('super_admin','hr_admin','training_admin');
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Enable RLS across all sensitive tables
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_enrolments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

-- Employees: self read, department manager read for own dept, admin full read
CREATE POLICY employees_select_scoped ON employees
  FOR SELECT USING (
    user_id = auth.uid()::text
    OR app_is_admin()
    OR (app_current_role() = 'department_manager' AND department_id = app_current_department())
  );

-- Employees cannot alter XP, level, streak, or department directly (server service-role only)
CREATE POLICY employees_update_admin_only ON employees
  FOR UPDATE USING (app_is_admin());

-- Enrolments & Progress: read-only for learner; mutations via authenticated server API / service_role only
CREATE POLICY enrolments_select_scoped ON employee_enrolments
  FOR SELECT USING (
    user_id = auth.uid()::text
    OR app_is_admin()
    OR (app_current_role() = 'department_manager' AND EXISTS (
      SELECT 1 FROM employees e WHERE e.user_id = employee_enrolments.user_id AND e.department_id = app_current_department()
    ))
  );

CREATE POLICY lesson_progress_select_own ON lesson_progress
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY video_progress_select_own ON video_progress
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

-- Personal lesson notes: learners may read/write their own notes
CREATE POLICY lesson_notes_own_all ON lesson_notes
  FOR ALL USING (user_id = auth.uid()::text)
  WITH CHECK (user_id = auth.uid()::text);

-- Attempts, XP, Badges, Certificates: strictly read-only for owning learner (never self-mutated)
CREATE POLICY activity_attempts_select_own ON activity_attempts
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY quiz_attempts_select_own ON quiz_attempts
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY quiz_answers_select_own ON quiz_answers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM quiz_attempts qa WHERE qa.id = quiz_answers.attempt_id AND (qa.user_id = auth.uid()::text OR app_is_admin()))
  );

CREATE POLICY xp_transactions_select_own ON xp_transactions
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY employee_badges_select_own ON employee_badges
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY certificates_select_own ON certificates
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY notifications_own_read_update ON notifications
  FOR SELECT USING (user_id = auth.uid()::text OR app_is_admin());

CREATE POLICY notifications_own_mark_read ON notifications
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY support_tickets_own_all ON support_tickets
  FOR ALL USING (user_id = auth.uid()::text OR app_is_admin() OR app_current_role() = 'trainer')
  WITH CHECK (user_id = auth.uid()::text);

-- Audit logs: Super Admin & HR/Training Admin read only; server inserts via service_role
CREATE POLICY audit_logs_admin_read ON audit_logs
  FOR SELECT USING (app_is_admin());

-- Published curriculum readable by authenticated employees
CREATE POLICY courses_authenticated_read ON courses
  FOR SELECT USING (is_published = TRUE OR app_is_admin() OR app_current_role() = 'trainer');

CREATE POLICY lessons_authenticated_read ON lessons
  FOR SELECT USING (is_published = TRUE OR app_is_admin() OR app_current_role() = 'trainer');

CREATE POLICY videos_authenticated_read ON videos
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Supabase Private Storage Buckets (videos, subtitles, uploads, certificates)
-- Run in Supabase Dashboard / CLI to guarantee training media is NEVER public:
-- INSERT INTO storage.buckets (id, name, public) VALUES
--   ('training-videos', 'training-videos', FALSE),
--   ('training-subtitles', 'training-subtitles', FALSE),
--   ('training-assets', 'training-assets', FALSE),
--   ('certificates', 'certificates', FALSE)
-- ON CONFLICT (id) DO NOTHING;
