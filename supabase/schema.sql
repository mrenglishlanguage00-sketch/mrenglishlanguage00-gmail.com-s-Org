-- Exam Store — Complete Supabase PostgreSQL Schema, Idempotent Migrations, RLS Policies, Storage Buckets & Seeds
-- Run this safely in Supabase SQL Editor on either a fresh or existing database.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'admin')) DEFAULT 'teacher',
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  preferred_language TEXT NOT NULL CHECK (preferred_language IN ('ar', 'en')) DEFAULT 'ar',
  avatar_url TEXT,
  session_version INTEGER NOT NULL DEFAULT 1,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Teachers
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  specialization TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'banned')) DEFAULT 'pending',
  status_reason TEXT,
  id_image_url TEXT NOT NULL,
  plan_id TEXT NOT NULL DEFAULT 'plan_free',
  subscription_status TEXT NOT NULL CHECK (subscription_status IN ('active', 'trial', 'expired')) DEFAULT 'active',
  exam_credits INTEGER NOT NULL DEFAULT 0,
  admin_notes TEXT,
  installed_libraries TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Admin Users
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  permissions JSONB NOT NULL DEFAULT '{"all": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Teacher Applications
CREATE TABLE IF NOT EXISTS public.teacher_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  institution TEXT NOT NULL,
  specialization TEXT NOT NULL,
  id_image_url TEXT NOT NULL,
  human_verified BOOLEAN NOT NULL DEFAULT TRUE,
  review_status TEXT NOT NULL CHECK (review_status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.profiles(id),
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- 5. Plans
CREATE TABLE IF NOT EXISTS public.plans (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  price_monthly NUMERIC(10, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  max_exams INTEGER NOT NULL DEFAULT 10,
  max_questions INTEGER NOT NULL DEFAULT 150,
  max_question_banks INTEGER NOT NULL DEFAULT 10,
  max_versions_per_exam INTEGER NOT NULL DEFAULT 4,
  allow_docx_export BOOLEAN NOT NULL DEFAULT TRUE,
  allow_custom_watermark BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS max_question_banks INTEGER NOT NULL DEFAULT 10;

-- 6. Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.plans(id),
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'expired')) DEFAULT 'active',
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ
);

-- 7. Purchases
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL,
  plan_name TEXT,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid', 'pending', 'refunded')) DEFAULT 'paid',
  is_mock_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  invoice_number TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS plan_name TEXT;

-- 8. Exam Templates
CREATE TABLE IF NOT EXISTS public.exam_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  language TEXT NOT NULL CHECK (language IN ('ar', 'en')) DEFAULT 'ar',
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exam_templates
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'ar';

-- 9. Exams (Folders)
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.exam_templates(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 90,
  total_marks NUMERIC(6, 2) NOT NULL DEFAULT 50,
  language TEXT NOT NULL CHECK (language IN ('ar', 'en')) DEFAULT 'ar',
  description TEXT,
  folder_color TEXT DEFAULT '#1d4ed8',
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  template_config JSONB NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS sections JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 10. Exam Sections
CREATE TABLE IF NOT EXISTS public.exam_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  instructions TEXT,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- 11. Dedicated Question Banks (Subject / Chapter Repositories)
CREATE TABLE IF NOT EXISTS public.question_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  grade_level TEXT NOT NULL DEFAULT '',
  institution TEXT,
  chapter TEXT,
  description TEXT,
  language TEXT NOT NULL CHECK (language IN ('ar', 'en')) DEFAULT 'ar',
  bank_color TEXT NOT NULL DEFAULT '#1d4ed8',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Questions (26+ Question Types + Rich Media + Geometry & Physics Scenes)
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  bank_id UUID REFERENCES public.question_banks(id) ON DELETE SET NULL,
  source_bank_question_id UUID,
  type TEXT NOT NULL,
  stem_html TEXT NOT NULL,
  image_url TEXT,
  image_size TEXT CHECK (image_size IN ('large', 'medium', 'compact', 'tiny')) DEFAULT 'medium',
  geometry_shape_id UUID,
  geometry_placement TEXT CHECK (geometry_placement IN ('below', 'side_end', 'side_start')) DEFAULT 'below',
  geometry_scene JSONB,
  physics_shape_id UUID,
  physics_placement TEXT CHECK (physics_placement IN ('below', 'side_end', 'side_start')) DEFAULT 'below',
  physics_scene JSONB,
  chemistry_shape_id UUID,
  chemistry_placement TEXT CHECK (chemistry_placement IN ('below', 'side_end', 'side_start')) DEFAULT 'below',
  chemistry_scene JSONB,
  algebra_shape_id UUID,
  algebra_placement TEXT CHECK (algebra_placement IN ('below', 'side_end', 'side_start')) DEFAULT 'below',
  algebra_scale_pct INTEGER DEFAULT 60,
  algebra_scene JSONB,
  marks NUMERIC(6, 2) NOT NULL DEFAULT 1,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  bloom_level TEXT NOT NULL DEFAULT 'understand',
  subject TEXT,
  grade_level TEXT,
  language TEXT NOT NULL CHECK (language IN ('ar', 'en')) DEFAULT 'ar',
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  learning_objective TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb, -- options, matchingPairs, orderingItems, classificationItems, wordBankWords, calloutCount, subQuestions, tableData
  model_answer_html TEXT NOT NULL,
  rubric_html TEXT,
  answer_space_lines INTEGER DEFAULT 0,
  drawing_box_height_mm INTEGER DEFAULT 0,
  force_new_page_before BOOLEAN DEFAULT FALSE,
  isolate_on_own_page BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS section_id TEXT,
  ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bank_id UUID REFERENCES public.question_banks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_bank_question_id UUID,
  ADD COLUMN IF NOT EXISTS image_size TEXT DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS geometry_placement TEXT DEFAULT 'below',
  ADD COLUMN IF NOT EXISTS physics_shape_id UUID,
  ADD COLUMN IF NOT EXISTS physics_placement TEXT DEFAULT 'below',
  ADD COLUMN IF NOT EXISTS physics_scene JSONB,
  ADD COLUMN IF NOT EXISTS chemistry_shape_id UUID,
  ADD COLUMN IF NOT EXISTS chemistry_placement TEXT DEFAULT 'below',
  ADD COLUMN IF NOT EXISTS chemistry_scene JSONB,
  ADD COLUMN IF NOT EXISTS algebra_shape_id UUID,
  ADD COLUMN IF NOT EXISTS algebra_placement TEXT DEFAULT 'below',
  ADD COLUMN IF NOT EXISTS algebra_scale_pct INTEGER DEFAULT 60,
  ADD COLUMN IF NOT EXISTS algebra_scene JSONB,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- 13. Question Tags
CREATE TABLE IF NOT EXISTS public.question_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  tag TEXT NOT NULL
);

-- 14. Exam Questions Join
CREATE TABLE IF NOT EXISTS public.exam_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.exam_sections(id) ON DELETE SET NULL,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- 15. Exam Versions
CREATE TABLE IF NOT EXISTS public.exam_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL,
  seed BIGINT NOT NULL,
  integrity_hash TEXT,
  strategy TEXT NOT NULL,
  questions_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  answer_key JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_marks NUMERIC(6, 2) NOT NULL,
  difficulty_breakdown JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exam_versions
  ADD COLUMN IF NOT EXISTS integrity_hash TEXT,
  ADD COLUMN IF NOT EXISTS questions_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS answer_key JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 16. Version Questions
CREATE TABLE IF NOT EXISTS public.version_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES public.exam_versions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  display_number INTEGER NOT NULL,
  snapshot JSONB NOT NULL
);

-- 17. Answer Keys
CREATE TABLE IF NOT EXISTS public.answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID UNIQUE NOT NULL REFERENCES public.exam_versions(id) ON DELETE CASCADE,
  entries JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Platform Settings
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Add-on Libraries Store Catalog
CREATE TABLE IF NOT EXISTS public.addon_libraries (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  tagline_ar TEXT NOT NULL,
  tagline_en TEXT NOT NULL,
  usage_guide_ar TEXT NOT NULL,
  usage_guide_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('math', 'science', 'languages', 'publishing')) DEFAULT 'math',
  target_audience_ar TEXT NOT NULL,
  target_audience_en TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'Compass',
  is_available BOOLEAN NOT NULL DEFAULT FALSE,
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  price_monthly NUMERIC(10, 2) NOT NULL DEFAULT 0,
  version TEXT NOT NULL DEFAULT '1.0.0',
  features_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
  features_en JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- Fix legacy category CHECK constraint if upgrading an older database
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'addon_libraries_category_check'
  ) THEN
    ALTER TABLE public.addon_libraries DROP CONSTRAINT addon_libraries_category_check;
  END IF;
  ALTER TABLE public.addon_libraries
    ADD CONSTRAINT addon_libraries_category_check
    CHECK (category IN ('math', 'science', 'languages', 'publishing'));
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 21. Teacher Installed Libraries
CREATE TABLE IF NOT EXISTS public.teacher_installed_libraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  library_slug TEXT NOT NULL,
  installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, library_slug)
);

-- 22. Plane Geometry Shapes Personal Bank
CREATE TABLE IF NOT EXISTS public.geometry_shapes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  grade_band TEXT NOT NULL CHECK (grade_band IN ('primary', 'preparatory', 'secondary', 'general')) DEFAULT 'preparatory',
  category TEXT,
  preset_key TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  scene JSONB NOT NULL,
  preview_png_url TEXT,
  preview_image_url TEXT,
  linked_question_id UUID,
  linked_exam_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.geometry_shapes
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS preview_image_url TEXT,
  ADD COLUMN IF NOT EXISTS linked_exam_id UUID;

-- 23. Physics Circuits, Optics & Mechanics Diagrams Personal Bank
CREATE TABLE IF NOT EXISTS public.physics_shapes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  domain TEXT NOT NULL CHECK (domain IN ('dc_circuits', 'ac_kirchhoff_bridges', 'logic_gates', 'optics_rays', 'mechanics_forces', 'em_waves')) DEFAULT 'dc_circuits',
  grade_band TEXT NOT NULL CHECK (grade_band IN ('preparatory', 'secondary', 'university', 'general')) DEFAULT 'secondary',
  category TEXT,
  preset_key TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  scene JSONB NOT NULL,
  preview_png_url TEXT,
  linked_question_id UUID,
  linked_exam_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23b. Chemistry & Reactions Studio Shapes Personal Bank
CREATE TABLE IF NOT EXISTS public.chemistry_shapes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  domain TEXT NOT NULL CHECK (domain IN ('organic_structures', 'reactions_stoichiometry', 'electrochemistry_labs', 'atomic_bonding', 'thermodynamics_kinetics')) DEFAULT 'organic_structures',
  grade_band TEXT NOT NULL CHECK (grade_band IN ('preparatory', 'secondary', 'university', 'general')) DEFAULT 'secondary',
  category TEXT,
  preset_key TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  scene JSONB NOT NULL,
  preview_png_url TEXT,
  linked_question_id UUID,
  linked_exam_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23c. Algebra Studio Personal Bank
CREATE TABLE IF NOT EXISTS public.algebra_shapes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  domain TEXT NOT NULL CHECK (domain IN ('foundations_arithmetic', 'linear_equations_systems', 'inequalities_intervals', 'polynomials_functions', 'complex_numbers_argand', 'matrices_determinants', 'sequences_conics')) DEFAULT 'polynomials_functions',
  grade_band TEXT NOT NULL CHECK (grade_band IN ('primary', 'preparatory', 'secondary', 'university', 'general')) DEFAULT 'secondary',
  category TEXT,
  preset_key TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  scene JSONB NOT NULL,
  preview_png_url TEXT,
  linked_question_id UUID,
  linked_exam_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23d. Archived Exported Exam Papers Inside Folders
CREATE TABLE IF NOT EXISTS public.exam_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  version_label TEXT NOT NULL,
  export_format TEXT NOT NULL CHECK (export_format IN ('pdf', 'docx', 'print', 'snapshot')) DEFAULT 'pdf',
  template_name TEXT NOT NULL DEFAULT '',
  template_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  exam_language TEXT NOT NULL CHECK (exam_language IN ('ar', 'en')) DEFAULT 'ar',
  duration_minutes INTEGER NOT NULL DEFAULT 90,
  total_marks NUMERIC(6, 2) NOT NULL DEFAULT 50,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  answer_key JSONB DEFAULT '[]'::jsonb,
  seed BIGINT,
  integrity_digest TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. Teacher Saved Custom Official Templates
CREATE TABLE IF NOT EXISTS public.custom_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  language TEXT NOT NULL CHECK (language IN ('ar', 'en')) DEFAULT 'ar',
  template JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. Objective OMR Auto-Graded & Essay-Hybrid Student Submissions
CREATE TABLE IF NOT EXISTS public.graded_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  version_id TEXT NOT NULL,
  version_label TEXT NOT NULL,
  student_name TEXT NOT NULL,
  seat_number TEXT,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  item_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  earned_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  objective_total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  manual_essay_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  manual_essay_max NUMERIC(6, 2) NOT NULL DEFAULT 0,
  total_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  total_max NUMERIC(6, 2) NOT NULL DEFAULT 0,
  percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  graded_by_mode TEXT NOT NULL CHECK (graded_by_mode IN ('omr_scan', 'quick_tap')) DEFAULT 'omr_scan',
  flagged_review_count INTEGER NOT NULL DEFAULT 0,
  essay_status TEXT NOT NULL CHECK (essay_status IN ('not_applicable', 'graded', 'pending_manual')) DEFAULT 'not_applicable',
  graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.graded_submissions
  ADD COLUMN IF NOT EXISTS item_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS manual_essay_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS manual_essay_max NUMERIC(6, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_max NUMERIC(6, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS graded_by_mode TEXT NOT NULL DEFAULT 'omr_scan',
  ADD COLUMN IF NOT EXISTS flagged_review_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS essay_status TEXT NOT NULL DEFAULT 'not_applicable',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 26. Active Security Shield — Banned Devices Registry
CREATE TABLE IF NOT EXISTS public.banned_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT UNIQUE NOT NULL,
  ip_address TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  reason TEXT NOT NULL,
  trigger_category TEXT NOT NULL,
  threat_score INTEGER NOT NULL DEFAULT 100,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  banned_by TEXT NOT NULL CHECK (banned_by IN ('auto_shield', 'admin')) DEFAULT 'auto_shield',
  expires_at TIMESTAMPTZ,
  blocked_attempts_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. Active Security Shield — Intrusion & Threat Events Telemetry
CREATE TABLE IF NOT EXISTS public.threat_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  category TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  points_added INTEGER NOT NULL DEFAULT 0,
  cumulative_score INTEGER NOT NULL DEFAULT 0,
  path TEXT NOT NULL,
  method TEXT NOT NULL,
  details TEXT NOT NULL,
  action_taken TEXT NOT NULL CHECK (action_taken IN ('logged', 'terminated_session', 'device_banned')) DEFAULT 'logged',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper functions for RLS (hardened search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_approved_teacher()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.teachers
    WHERE id = auth.uid() AND status = 'approved'
  );
$$;

-- Enable RLS on all 27 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.version_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addon_libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_installed_libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geometry_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.physics_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chemistry_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.algebra_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.graded_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banned_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.threat_events ENABLE ROW LEVEL SECURITY;

-- Strict RLS Policies (Idempotent Drop & Recreate)
DO $$
BEGIN
  DROP POLICY IF EXISTS "Users read own profile or admin" ON public.profiles;
  DROP POLICY IF EXISTS "Admins manage profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Teachers read own record or admin" ON public.teachers;
  DROP POLICY IF EXISTS "Admins manage teachers" ON public.teachers;
  DROP POLICY IF EXISTS "Admins only admin_users" ON public.admin_users;
  DROP POLICY IF EXISTS "Teachers read own application or admin" ON public.teacher_applications;
  DROP POLICY IF EXISTS "Admins manage teacher_applications" ON public.teacher_applications;
  DROP POLICY IF EXISTS "Public reads active plans" ON public.plans;
  DROP POLICY IF EXISTS "Admins manage plans" ON public.plans;
  DROP POLICY IF EXISTS "Teachers read own subscriptions or admin" ON public.subscriptions;
  DROP POLICY IF EXISTS "Admins manage subscriptions" ON public.subscriptions;
  DROP POLICY IF EXISTS "Teachers read own purchases or admin" ON public.purchases;
  DROP POLICY IF EXISTS "Admins manage purchases" ON public.purchases;
  DROP POLICY IF EXISTS "Approved teachers manage own templates" ON public.exam_templates;
  DROP POLICY IF EXISTS "Approved teachers manage own exams" ON public.exams;
  DROP POLICY IF EXISTS "Approved teachers manage own exam sections" ON public.exam_sections;
  DROP POLICY IF EXISTS "Approved teachers manage own question banks" ON public.question_banks;
  DROP POLICY IF EXISTS "Approved teachers manage own questions" ON public.questions;
  DROP POLICY IF EXISTS "Approved teachers manage own question tags" ON public.question_tags;
  DROP POLICY IF EXISTS "Approved teachers manage own exam questions" ON public.exam_questions;
  DROP POLICY IF EXISTS "Approved teachers manage own exam versions" ON public.exam_versions;
  DROP POLICY IF EXISTS "Approved teachers manage own version questions" ON public.version_questions;
  DROP POLICY IF EXISTS "Approved teachers manage own answer keys" ON public.answer_keys;
  DROP POLICY IF EXISTS "Admins manage audit logs" ON public.audit_logs;
  DROP POLICY IF EXISTS "Public reads platform settings" ON public.settings;
  DROP POLICY IF EXISTS "Admins update settings" ON public.settings;
  DROP POLICY IF EXISTS "Public reads addon libraries" ON public.addon_libraries;
  DROP POLICY IF EXISTS "Admins manage addon libraries" ON public.addon_libraries;
  DROP POLICY IF EXISTS "Teachers manage installed libraries" ON public.teacher_installed_libraries;
  DROP POLICY IF EXISTS "Teachers manage own geometry shapes" ON public.geometry_shapes;
  DROP POLICY IF EXISTS "Teachers manage own physics shapes" ON public.physics_shapes;
  DROP POLICY IF EXISTS "Teachers manage own chemistry shapes" ON public.chemistry_shapes;
  DROP POLICY IF EXISTS "Teachers manage own algebra shapes" ON public.algebra_shapes;
  DROP POLICY IF EXISTS "Teachers manage own exam exports" ON public.exam_exports;
  DROP POLICY IF EXISTS "Teachers manage own custom templates" ON public.custom_templates;
  DROP POLICY IF EXISTS "Teachers manage own graded submissions" ON public.graded_submissions;
  DROP POLICY IF EXISTS "Admins only banned_devices" ON public.banned_devices;
  DROP POLICY IF EXISTS "Admins only threat_events" ON public.threat_events;
END $$;

CREATE POLICY "Users read own profile or admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Teachers read own record or admin" ON public.teachers
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage teachers" ON public.teachers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins only admin_users" ON public.admin_users
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Teachers read own application or admin" ON public.teacher_applications
  FOR SELECT USING (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage teacher_applications" ON public.teacher_applications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads active plans" ON public.plans
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins manage plans" ON public.plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Teachers read own subscriptions or admin" ON public.subscriptions
  FOR SELECT USING (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage subscriptions" ON public.subscriptions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Teachers read own purchases or admin" ON public.purchases
  FOR SELECT USING (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage purchases" ON public.purchases
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Approved teachers manage own templates" ON public.exam_templates
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Approved teachers manage own exams" ON public.exams
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Approved teachers manage own exam sections" ON public.exam_sections
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.exams e
      WHERE e.id = exam_id AND ((e.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exams e
      WHERE e.id = exam_id AND ((e.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  );

CREATE POLICY "Approved teachers manage own question banks" ON public.question_banks
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Approved teachers manage own questions" ON public.questions
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Approved teachers manage own question tags" ON public.question_tags
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_id AND ((q.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_id AND ((q.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  );

CREATE POLICY "Approved teachers manage own exam questions" ON public.exam_questions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.exams e
      WHERE e.id = exam_id AND ((e.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exams e
      WHERE e.id = exam_id AND ((e.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  );

CREATE POLICY "Approved teachers manage own exam versions" ON public.exam_versions
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Approved teachers manage own version questions" ON public.version_questions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.exam_versions v
      WHERE v.id = version_id AND ((v.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exam_versions v
      WHERE v.id = version_id AND ((v.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  );

CREATE POLICY "Approved teachers manage own answer keys" ON public.answer_keys
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.exam_versions v
      WHERE v.id = version_id AND ((v.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exam_versions v
      WHERE v.id = version_id AND ((v.teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
    )
  );

CREATE POLICY "Admins manage audit logs" ON public.audit_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads platform settings" ON public.settings
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins update settings" ON public.settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads addon libraries" ON public.addon_libraries
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage addon libraries" ON public.addon_libraries
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Teachers manage installed libraries" ON public.teacher_installed_libraries
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own geometry shapes" ON public.geometry_shapes
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own physics shapes" ON public.physics_shapes
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own chemistry shapes" ON public.chemistry_shapes
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own algebra shapes" ON public.algebra_shapes
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own exam exports" ON public.exam_exports
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own custom templates" ON public.custom_templates
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Teachers manage own graded submissions" ON public.graded_submissions
  FOR ALL
  USING ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin())
  WITH CHECK ((teacher_id = auth.uid() AND public.is_approved_teacher()) OR public.is_admin());

CREATE POLICY "Admins only banned_devices" ON public.banned_devices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins only threat_events" ON public.threat_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Storage Buckets & Policies (Private Asset Isolation)
INSERT INTO storage.buckets (id, name, public)
VALUES ('exam-assets', 'exam-assets', FALSE), ('teacher-ids', 'teacher-ids', FALSE)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Authenticated teachers upload own exam assets" ON storage.objects;
  DROP POLICY IF EXISTS "Owners or admins read exam assets" ON storage.objects;
  DROP POLICY IF EXISTS "Owners or admins delete exam assets" ON storage.objects;
  DROP POLICY IF EXISTS "Teachers upload own ID document" ON storage.objects;
  DROP POLICY IF EXISTS "Owners or admins read IDs" ON storage.objects;
  DROP POLICY IF EXISTS "Admins manage ID documents" ON storage.objects;
END $$;

CREATE POLICY "Authenticated teachers upload own exam assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'exam-assets'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Owners or admins read exam assets" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'exam-assets'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "Owners or admins delete exam assets" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'exam-assets'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "Teachers upload own ID document" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'teacher-ids'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Owners or admins read IDs" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'teacher-ids'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "Admins manage ID documents" ON storage.objects
  FOR DELETE USING (bucket_id = 'teacher-ids' AND public.is_admin());

-- Initial Plans, Libraries & Settings Seeds
INSERT INTO public.plans (id, name_ar, name_en, description_ar, description_en, price_monthly, max_exams, max_questions, max_question_banks, max_versions_per_exam)
VALUES
  ('plan_free', 'الخطة التأسيسية (مجاناً)', 'Starter Free', 'بداية مجانية كاملة للمعلمين', 'Free launch tier for educators', 0, 10, 150, 10, 4),
  ('plan_pro', 'الخطة الأكاديمية المتقدمة', 'Academic Pro', 'لبنوك الأسئلة والنماذج المتعددة', 'For large banks & multiple versions', 19, 250, 5000, 150, 12),
  ('plan_inst', 'خطة المؤسسات المتكاملة', 'Institutional', 'للمؤسسات والهيئات الكبرى', 'For large educational organizations', 79, 9999, 50000, 9999, 20)
ON CONFLICT (id) DO UPDATE SET max_question_banks = EXCLUDED.max_question_banks;

INSERT INTO public.addon_libraries (
  id, slug, name_ar, name_en, tagline_ar, tagline_en, usage_guide_ar, usage_guide_en,
  category, target_audience_ar, target_audience_en, icon_name, is_available, is_free, price_monthly, version
)
VALUES
  (
    'lib_plane_geometry', 'plane_geometry',
    'مكتبة الهندسة المستوية والأشكال الرياضية', 'Plane Geometry & Math Diagrams Lab',
    'بيئة رسم هندسي تفاعلية بالرموز والأرقام العربية (أ، ب، جـ، ٠١٢٣) مع ربط مباشر بأسئلة الامتحان.',
    'Interactive CAD & curriculum geometry presets with Arabic/English symbols and direct exam insertion.',
    'تنويه هام: هذه المكتبة مخصصة لمعلمي الرياضيات والهندسة.', 'Intended for Mathematics & Geometry teachers.',
    'math', 'معلمو الرياضيات والهندسة (ابتدائي · إعدادي · ثانوي)', 'Math & Geometry Teachers (Grades 4–12)', 'Compass', TRUE, TRUE, 0, '1.0.0'
  ),
  (
    'lib_solid_geometry_3d', 'solid_geometry_3d',
    'مكتبة الهندسة الفراغية والمجسمات ثلاثية الأبعاد', '3D Solid Geometry & Stereometry',
    'مكعبات، مخاريط، أهرامات، أسطوانات، ومقاطع مستوية ثلاثية الأبعاد للمرحلة الثانوية.',
    'Prisms, pyramids, cones, spheres, and cross-sections for high school geometry.',
    'مخصصة لمعلمي الرياضيات في المرحلة الثانوية (الهندسة الفراغية).', 'Intended for Secondary Solid Geometry educators.',
    'math', 'معلمو الرياضيات — المرحلة الثانوية', 'High School Math Teachers', 'Box', FALSE, FALSE, 6, '0.9.0-beta'
  ),
  (
    'lib_chemistry_organic', 'chemistry_organic',
    'مكتبة الكيمياء العضوية والمعادلات والأدوات المخبرية', 'Organic Chemistry, Reactions & Lab Module',
    'مختبر كيمياء متكامل: حلقات البنزين والهيدروكربونات، موازن معادلات وحاسبة الكتلة المولية، خلايا جلفانية ومنحنيات الطاقة.',
    'Complete Chemistry CAD: benzene & cyclic structures, equation balancer, molar mass calculator, galvanic cells, and enthalpy diagrams.',
    'مخصصة لمعلمي الكيمياء والعلوم والجامعات.', 'Built for Chemistry and Science educators.',
    'science', 'معلمو الكيمياء والعلوم (إعدادي · ثانوي · جامعي)', 'Chemistry & Science Educators', 'FlaskConical', TRUE, TRUE, 0, '2.0.0'
  ),
  (
    'lib_physics_circuits', 'physics_circuits',
    'مكتبة الفيزياء المتقدمة والدوائر الكهربائية والبصريات', 'Advanced Physics, Circuits & Optics Lab',
    'مختبر فيزيائي وهندسي متكامل: دوائر تيار مستمر ومتردد، كيرشوف، بوابات منطقية، عدسات ومرايا، وميكانيكا القوى مع محلل قياسات لحظي.',
    'Full Physics & Electrical CAD lab: DC/AC/Kirchhoff circuits, logic gates, optics ray tracing, mechanics FBD, and live circuit solver.',
    'مخصصة لمعلمي الفيزياء والعلوم والهندسة الكهربائية.', 'Built for Physics, Science, and Electrical Engineering educators.',
    'science', 'معلمو الفيزياء والهندسة الكهربائية', 'Physics & Electrical Engineering Educators', 'Cpu', TRUE, FALSE, 9, '2.0.0'
  ),
  (
    'lib_algebra_studio', 'algebra_studio',
    'مكتبة الجبر الشاملة (من الابتدائي للجامعي)', 'Complete Algebra Lab (Primary to University)',
    'مختبر متخصص بالكامل في الجبر فقط: خط الأعداد، الدوال، المتباينات، الأعداد المركبة ومستوى أرجاند، والمصفوفات والمحددات.',
    '100% Pure Algebra lab: number lines, polynomials, inequalities, complex Argand plane, and matrices & determinants.',
    'مخصصة حصرياً لمعلمي الرياضيات والجبر عبر جميع المراحل.', 'Dedicated exclusively to Algebra educators across all levels.',
    'math', 'معلمو الرياضيات والجبر (ابتدائي · إعدادي · ثانوي · جامعي)', 'Algebra Educators (Grades 1–12 & University)', 'Calculator', TRUE, TRUE, 0, '3.0.0'
  ),
  (
    'lib_calculus_analysis', 'calculus_analysis',
    'مكتبة التفاضل والتكامل والتحليل الرياضي', 'Calculus & Mathematical Analysis Lab',
    'مكتبة متخصصة مستقلة للنهايات، المشتقات، المماسات والعموديات، التقعر ونقاط الانقلاب، والتكامل المحدد والمساحات المحصورة.',
    'Dedicated Calculus library for limits, derivatives, tangents & normals, concavity, definite integrals, and solids of revolution.',
    'مخصصة لمعلمي الرياضيات في المرحلة الثانوية والجامعية.', 'Dedicated to Secondary & University Calculus educators.',
    'math', 'معلمو التفاضل والتكامل (ثانوي · جامعي)', 'Calculus Educators (High School & University)', 'TrendingUp', FALSE, FALSE, 8, '0.9.0-beta'
  ),
  (
    'lib_statistics_probability', 'statistics_probability',
    'مكتبة الإحصاء والاحتمالات والتمثيل البياني', 'Statistics, Probability & Data Lab',
    'مكتبة متخصصة مستقلة للمدرجات التكرارية، منحنى التوزيع الطبيعي (جاوس)، الصندوق وطرفيه، أشجار الاحتمالات، وأشكال فن والارتباط.',
    'Dedicated Statistics & Probability lab for histograms, normal bell curves, box plots, probability trees, Venn diagrams, and regression.',
    'مخصصة لمعلمي الإحصاء والاحتمالات.', 'Dedicated to Statistics & Probability educators.',
    'math', 'معلمو الإحصاء والاحتمالات (إعدادي · ثانوي · جامعي)', 'Statistics & Probability Educators', 'BarChart3', FALSE, FALSE, 7, '0.9.0-beta'
  ),
  (
    'lib_booklets_studio', 'booklets_studio',
    'مكتبة المذكرات والملازم والعروض الاحترافية', 'Booklets, Study Guides & Slides Studio',
    'استوديو نشر تعليمي متكامل لتصميم المذكرات والملازم الدراسية والعروض التقديمية بـ 64 غلافاً و36 هوية تحريرية وترقيم آلي وحماية من القرصنة.',
    'Full educational publishing studio for printable booklets, study guides, textbooks, and 16:9 slide decks with 64 covers, 36 themes, auto-TOC, and anti-piracy protection.',
    'مخصصة لجميع المعلمين وأعضاء هيئة التدريس والمدربين في كافة التخصصات واللغات والمراحل.', 'Built for educators and trainers across all subjects, languages, and grade levels.',
    'publishing', 'جميع المعلمين والدكاترة والمدربين (ابتدائي · إعدادي · ثانوي · جامعي · فني)', 'All Educators, Professors & Trainers (K-12, University, Vocational)', 'BookOpen', TRUE, FALSE, 14, '1.0.0'
  )
ON CONFLICT (id) DO UPDATE SET
  name_ar = EXCLUDED.name_ar,
  name_en = EXCLUDED.name_en,
  tagline_ar = EXCLUDED.tagline_ar,
  tagline_en = EXCLUDED.tagline_en,
  icon_name = EXCLUDED.icon_name,
  is_available = EXCLUDED.is_available,
  is_free = EXCLUDED.is_free,
  price_monthly = EXCLUDED.price_monthly,
  version = EXCLUDED.version;

INSERT INTO public.settings (key, value)
VALUES (
  'platform',
  '{"platformName": "Exam Store", "registrationOpen": true, "requireAdminApproval": true, "defaultPlanId": "plan_free", "defaultPresetKey": "arabic_school", "defaultPaperGradingMode": "in_paper", "monetizationEnabled": false, "freeLaunchMode": true, "payPerExamPrice": 2}'::jsonb
)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

-- 28. Auth Tokens (Hashed 6-digit OTPs for Email Verification & Password Reset)
CREATE TABLE IF NOT EXISTS public.auth_tokens (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('password_reset', 'email_verify')),
  token_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 29. Cloud Snapshot Sync State (Atomic Node-to-Supabase Continuity Mirror)
CREATE TABLE IF NOT EXISTS public.app_cloud_snapshots (
  id TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL DEFAULT '1.4',
  payload JSONB NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_cloud_snapshots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Admins only auth_tokens" ON public.auth_tokens;
  DROP POLICY IF EXISTS "Admins only app_cloud_snapshots" ON public.app_cloud_snapshots;
END $$;

CREATE POLICY "Admins only auth_tokens" ON public.auth_tokens
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins only app_cloud_snapshots" ON public.app_cloud_snapshots
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Performance & Isolation Indexes
CREATE INDEX IF NOT EXISTS idx_exams_teacher_id ON public.exams(teacher_id);
CREATE INDEX IF NOT EXISTS idx_question_banks_teacher_id ON public.question_banks(teacher_id);
CREATE INDEX IF NOT EXISTS idx_questions_teacher_id ON public.questions(teacher_id);
CREATE INDEX IF NOT EXISTS idx_questions_exam_id ON public.questions(exam_id);
CREATE INDEX IF NOT EXISTS idx_questions_bank_id ON public.questions(bank_id);
CREATE INDEX IF NOT EXISTS idx_exam_questions_exam_order ON public.exam_questions(exam_id, order_index);
CREATE INDEX IF NOT EXISTS idx_exam_versions_exam_id ON public.exam_versions(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_exports_exam_id ON public.exam_exports(exam_id);
CREATE INDEX IF NOT EXISTS idx_graded_submissions_exam_id ON public.graded_submissions(exam_id);
CREATE INDEX IF NOT EXISTS idx_graded_submissions_essay_status ON public.graded_submissions(teacher_id, essay_status);
CREATE INDEX IF NOT EXISTS idx_geometry_shapes_teacher_id ON public.geometry_shapes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_physics_shapes_teacher_id ON public.physics_shapes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_chemistry_shapes_teacher_id ON public.chemistry_shapes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_algebra_shapes_teacher_id ON public.algebra_shapes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_banned_devices_device_id ON public.banned_devices(device_id);
CREATE INDEX IF NOT EXISTS idx_threat_events_created_at ON public.threat_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_email_purpose ON public.auth_tokens(email, purpose, created_at DESC);

-- 30. Educational Booklets, Study Guides & Slides Studio (Paid Add-on Library)
CREATE TABLE IF NOT EXISTS public.booklets (
  id TEXT PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'math',
  stage TEXT NOT NULL DEFAULT 'secondary',
  grade_level TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'ar' CHECK (language IN ('ar', 'en')),
  description TEXT,
  page_count_estimate INTEGER NOT NULL DEFAULT 1,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booklet_chapters (
  id TEXT PRIMARY KEY,
  booklet_id TEXT NOT NULL REFERENCES public.booklets(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  number_label TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  objectives_html TEXT,
  show_divider_page BOOLEAN NOT NULL DEFAULT FALSE,
  accent_color TEXT,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booklet_exports (
  id TEXT PRIMARY KEY,
  booklet_id TEXT NOT NULL REFERENCES public.booklets(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  format TEXT NOT NULL DEFAULT 'a4_portrait',
  file_type TEXT NOT NULL DEFAULT 'pdf' CHECK (file_type IN ('pdf', 'docx', 'json')),
  page_count INTEGER NOT NULL DEFAULT 1,
  recipient_stamp TEXT,
  verification_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.booklets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booklet_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booklet_exports ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Teachers isolate own booklets" ON public.booklets;
  DROP POLICY IF EXISTS "Teachers isolate own booklet_chapters" ON public.booklet_chapters;
  DROP POLICY IF EXISTS "Teachers isolate own booklet_exports" ON public.booklet_exports;
END $$;

CREATE POLICY "Teachers isolate own booklets" ON public.booklets
  FOR ALL
  USING (teacher_id = auth.uid() OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "Teachers isolate own booklet_chapters" ON public.booklet_chapters
  FOR ALL
  USING (teacher_id = auth.uid() OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid() OR public.is_admin());

CREATE POLICY "Teachers isolate own booklet_exports" ON public.booklet_exports
  FOR ALL
  USING (teacher_id = auth.uid() OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid() OR public.is_admin());

CREATE INDEX IF NOT EXISTS idx_booklets_teacher_id ON public.booklets(teacher_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_booklet_chapters_booklet_id ON public.booklet_chapters(booklet_id, order_index);
CREATE INDEX IF NOT EXISTS idx_booklet_exports_booklet_id ON public.booklet_exports(booklet_id, created_at DESC);


