-- ============================================================================
-- EPACK EPS ACADEMY — Supabase / PostgreSQL Demo Seed Reference (0003)
-- Note: The application's TypeScript seeder (src/lib/db/seed.ts) automatically
-- seeds all roles, 9 departments, 9-level curriculum, demo courses, videos,
-- 10 activity types, 8 custom EPS games, quiz questions, badges, and demo
-- accounts idempotently on first boot for both SQLite and PostgreSQL.
-- ============================================================================

INSERT INTO roles (id, code, name, description, permissions_json) VALUES
  ('role_super_admin', 'super_admin', 'Super Administrator', 'Full platform, security, settings, and role administration', '["*"]'::jsonb),
  ('role_hr_admin', 'hr_admin', 'HR Administrator', 'Employee directory, onboarding, departments, certificates, and reports', '["employees:*","departments:*","reports:*","certificates:*","notifications:broadcast"]'::jsonb),
  ('role_training_admin', 'training_admin', 'Training Administrator', 'Courses, videos, question bank, activities, certificates, and analytics', '["courses:*","videos:*","quizzes:*","activities:*","reports:*","certificates:*","employees:read"]'::jsonb),
  ('role_dept_manager', 'department_manager', 'Department Manager', 'Department-scoped employee progress and reporting', '["department:reports:read","department:employees:read","learner:*"]'::jsonb),
  ('role_trainer', 'trainer', 'Trainer', 'Course content authoring, question bank, and learner support', '["courses:write","videos:write","quizzes:write","activities:write","support:manage","learner:*"]'::jsonb),
  ('role_employee', 'employee', 'Employee', 'Standard EPACK Academy learner portal access', '["learner:*"]'::jsonb)
ON CONFLICT (code) DO NOTHING;

INSERT INTO departments (id, code, name, description) VALUES
  ('dept_prod', 'PROD', 'Production', 'EPS bead expansion, moulding, and manufacturing line operations'),
  ('dept_qc', 'QC', 'Quality Control', 'Incoming material verification, dimensional inspection, and quality assurance'),
  ('dept_maint', 'MAINT', 'Maintenance', 'Industrial plant utilities, preventive maintenance, and equipment reliability'),
  ('dept_wh', 'WH', 'Warehouse', 'Raw bead storage, finished goods inventory, and dispatch logistics'),
  ('dept_pack', 'PACK', 'Packing', 'Product handling, protective packing, and shipment preparation'),
  ('dept_ehs', 'EHS', 'Safety & EHS', 'Workplace safety, fire prevention, environmental health, and compliance'),
  ('dept_sales', 'SALES', 'Sales', 'Customer technical engagement, EPS application guidance, and commercial operations'),
  ('dept_hr', 'HR', 'Human Resources', 'Employee onboarding, training compliance, and workforce development'),
  ('dept_admin', 'ADMIN', 'Administration', 'Corporate governance, IT systems, and academy operations')
ON CONFLICT (code) DO NOTHING;
