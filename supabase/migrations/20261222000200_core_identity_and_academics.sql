-- ============================================================================
-- Migration 0002: Core Identity, School Setup, Academics & Timetable
-- Every table includes: id, school_id, created_at, updated_at, deleted_at, created_by
-- ============================================================================

-- 1. Schools (single-tenant default, multi-school ready)
CREATE TABLE public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid GENERATED ALWAYS AS (id) STORED,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]{3,20}$'),
  board text NOT NULL DEFAULT 'CBSE',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  currency_code text NOT NULL DEFAULT 'INR' CHECK (char_length(currency_code) = 3),
  logo_file_id uuid NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 2. Roles metadata table (complements app_role enum for UI/permission display)
CREATE TABLE public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role_key public.app_role NOT NULL,
  display_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  requires_mfa boolean NOT NULL DEFAULT false,
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_roles_school_key UNIQUE (school_id, role_key)
);

-- 3. Profiles (1:1 with auth.users; authoritative role + school_id source)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email text NOT NULL,
  avatar_file_id uuid NULL,
  preferred_lang text NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en', 'hi')),
  theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  accent_color text NOT NULL DEFAULT 'indigo' CHECK (accent_color IN ('indigo', 'emerald', 'rose', 'amber', 'cyan')),
  must_reset_password boolean NOT NULL DEFAULT false,
  leaderboard_opt_in boolean NOT NULL DEFAULT false,
  xp_points integer NOT NULL DEFAULT 0 CHECK (xp_points >= 0),
  current_streak integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  best_streak integer NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 4. Staff
CREATE TABLE public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_code text NOT NULL,
  designation text NOT NULL,
  department text NOT NULL DEFAULT 'Academics',
  joining_date date NOT NULL DEFAULT CURRENT_DATE,
  qualification text NULL,
  base_salary_paise bigint NOT NULL DEFAULT 0 CHECK (base_salary_paise >= 0),
  annual_leave_balance numeric(4,1) NOT NULL DEFAULT 12.0 CHECK (annual_leave_balance >= 0),
  phone_enc text NULL,
  address_enc text NULL,
  govt_id_enc text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_staff_emp_code UNIQUE (school_id, employee_code)
);

-- 5. Students
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id uuid NULL UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  admission_no text NOT NULL,
  first_name text NOT NULL CHECK (char_length(trim(first_name)) >= 1),
  last_name text NOT NULL DEFAULT '',
  date_of_birth date NOT NULL,
  gender public.gender_type NOT NULL DEFAULT 'prefer_not_to_say',
  blood_group text NULL CHECK (blood_group IS NULL OR blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  house_name text NULL,
  status public.enrollment_status NOT NULL DEFAULT 'active',
  phone_enc text NULL,
  address_enc text NULL,
  govt_id_enc text NULL,
  medical_notes_enc text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_students_admission_no UNIQUE (school_id, admission_no)
);

-- 6. Guardians
CREATE TABLE public.guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id uuid NULL UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email text NOT NULL,
  occupation text NULL,
  phone_enc text NULL,
  address_enc text NULL,
  govt_id_enc text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 7. Student <-> Guardian Join
CREATE TABLE public.student_guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guardian_id uuid NOT NULL REFERENCES public.guardians(id) ON DELETE CASCADE,
  relationship text NOT NULL CHECK (relationship IN ('mother', 'father', 'guardian', 'grandparent', 'other')),
  is_primary boolean NOT NULL DEFAULT false,
  can_pickup boolean NOT NULL DEFAULT true,
  receive_alerts boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_student_guardian UNIQUE (school_id, student_id, guardian_id)
);

-- 8. Academic Years
CREATE TABLE public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_ay_dates CHECK (end_date > start_date),
  CONSTRAINT uq_ay_name UNIQUE (school_id, name)
);

-- 9. Terms
CREATE TABLE public.terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  weightage_pct numeric(5,2) NOT NULL DEFAULT 50.00 CHECK (weightage_pct > 0 AND weightage_pct <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_term_dates CHECK (end_date >= start_date),
  CONSTRAINT uq_term_ay_name UNIQUE (school_id, academic_year_id, name)
);

-- 10. Classes (Grades)
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name text NOT NULL,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN -2 AND 12),
  sort_order smallint NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_class_ay_name UNIQUE (school_id, academic_year_id, name)
);

-- 11. Sections
CREATE TABLE public.sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name text NOT NULL,
  room_code text NULL,
  capacity smallint NOT NULL DEFAULT 40 CHECK (capacity BETWEEN 1 AND 120),
  class_teacher_id uuid NULL REFERENCES public.staff(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_section_class_name UNIQUE (school_id, class_id, name)
);

-- 12. Subjects
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  is_elective boolean NOT NULL DEFAULT false,
  color_token text NOT NULL DEFAULT 'indigo',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_subject_code UNIQUE (school_id, code)
);

-- 13. Class <-> Subject mapping
CREATE TABLE public.class_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  periods_per_week smallint NOT NULL DEFAULT 5 CHECK (periods_per_week BETWEEN 1 AND 20),
  syllabus_total_units smallint NOT NULL DEFAULT 10 CHECK (syllabus_total_units >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_class_subject UNIQUE (school_id, class_id, subject_id)
);

-- 14. Teacher Assignments (drives teacher RLS!)
CREATE TABLE public.teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  subject_id uuid NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  is_class_teacher boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 15. Enrollments
CREATE TABLE public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  roll_no smallint NOT NULL CHECK (roll_no > 0),
  status public.enrollment_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_enrollment_student_ay UNIQUE (school_id, academic_year_id, student_id)
);

-- 16. Timetables
CREATE TABLE public.timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id uuid NULL REFERENCES public.terms(id) ON DELETE SET NULL,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Regular Schedule',
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 17. Periods (clash-safe via partial unique indexes in migration 0005)
CREATE TABLE public.periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  timetable_id uuid NOT NULL REFERENCES public.timetables(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  period_no smallint NOT NULL CHECK (period_no BETWEEN 1 AND 12),
  start_time time NOT NULL,
  end_time time NOT NULL,
  subject_id uuid NULL REFERENCES public.subjects(id) ON DELETE SET NULL,
  staff_id uuid NULL REFERENCES public.staff(id) ON DELETE SET NULL,
  room_code text NULL,
  is_break boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_period_times CHECK (end_time > start_time)
);

-- 18. Admissions (online applications -> approval workflow)
CREATE TABLE public.admissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  application_no text NOT NULL,
  applicant_name text NOT NULL,
  date_of_birth date NOT NULL,
  gender public.gender_type NOT NULL DEFAULT 'prefer_not_to_say',
  applying_for_class_id uuid NULL REFERENCES public.classes(id) ON DELETE SET NULL,
  guardian_name text NOT NULL,
  guardian_email text NOT NULL,
  guardian_phone_enc text NULL,
  address_enc text NULL,
  previous_school text NULL,
  status public.admission_status NOT NULL DEFAULT 'submitted',
  review_notes text NULL,
  reviewed_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  approved_student_id uuid NULL REFERENCES public.students(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_admission_no UNIQUE (school_id, application_no)
);

-- 19. Files metadata (private Storage object registry)
CREATE TABLE public.files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  bucket_id text NOT NULL CHECK (bucket_id IN ('student-docs', 'homework-submissions', 'study-materials', 'school-assets')),
  object_path text NOT NULL,
  original_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  sha256_checksum text NULL,
  entity_type text NOT NULL,
  entity_id uuid NULL,
  uploaded_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_files_bucket_path UNIQUE (bucket_id, object_path)
);

-- 20. School Settings
CREATE TABLE public.settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  key text NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_settings_school_key UNIQUE (school_id, key)
);
