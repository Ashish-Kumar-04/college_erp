-- ============================================================================
-- Migration 0003: Attendance, Leave, Homework, Exams, Marks, Fees & Teaching
-- ============================================================================

-- 21. Attendance (supports both daily & period-wise + offline sync idempotency)
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  attendance_date date NOT NULL,
  period_id uuid NULL REFERENCES public.periods(id) ON DELETE SET NULL,
  status public.attendance_status NOT NULL DEFAULT 'present',
  remarks text NULL,
  marked_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  synced_from_offline boolean NOT NULL DEFAULT false,
  client_temp_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 22. Leave Requests (Student leave by parent OR Staff leave)
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  requester_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id uuid NULL REFERENCES public.students(id) ON DELETE CASCADE,
  staff_id uuid NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  section_id uuid NULL REFERENCES public.sections(id) ON DELETE SET NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 3),
  status public.leave_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  review_note text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_leave_target CHECK (
    (student_id IS NOT NULL AND staff_id IS NULL) OR
    (staff_id IS NOT NULL AND student_id IS NULL)
  )
);

-- 23. Assignments (Homework)
CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text NOT NULL DEFAULT '',
  due_at timestamptz NOT NULL,
  max_marks numeric(6,2) NOT NULL DEFAULT 10.00 CHECK (max_marks >= 0),
  attachment_file_ids uuid[] NOT NULL DEFAULT '{}',
  status public.assignment_status NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 24. Submissions
CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  is_late boolean NOT NULL DEFAULT false,
  note text NULL,
  file_ids uuid[] NOT NULL DEFAULT '{}',
  marks_obtained numeric(6,2) NULL CHECK (marks_obtained IS NULL OR marks_obtained >= 0),
  feedback text NULL,
  graded_by uuid NULL REFERENCES public.staff(id) ON DELETE SET NULL,
  graded_at timestamptz NULL,
  status public.submission_status NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_submission_assignment_student UNIQUE (school_id, assignment_id, student_id)
);

-- 25. Exams
CREATE TABLE public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  term_id uuid NOT NULL REFERENCES public.terms(id) ON DELETE CASCADE,
  name text NOT NULL,
  exam_type text NOT NULL DEFAULT 'unit_test' CHECK (exam_type IN ('unit_test', 'midterm', 'final', 'practical')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_exam_dates CHECK (end_date >= start_date)
);

-- 26. Exam Subjects
CREATE TABLE public.exam_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_date date NOT NULL,
  start_time time NOT NULL DEFAULT '09:00',
  max_marks numeric(6,2) NOT NULL DEFAULT 100.00 CHECK (max_marks > 0),
  pass_marks numeric(6,2) NOT NULL DEFAULT 33.00 CHECK (pass_marks >= 0),
  room_code text NULL,
  syllabus_notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_pass_le_max CHECK (pass_marks <= max_marks),
  CONSTRAINT uq_exam_class_subject UNIQUE (school_id, exam_id, class_id, subject_id)
);

-- 27. Marks
CREATE TABLE public.marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  exam_subject_id uuid NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  marks_obtained numeric(6,2) NULL CHECK (marks_obtained IS NULL OR marks_obtained >= 0),
  is_absent boolean NOT NULL DEFAULT false,
  grade_letter text NULL,
  remarks text NULL,
  status public.marks_status NOT NULL DEFAULT 'draft',
  entered_by uuid NULL REFERENCES public.staff(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_marks_exam_subj_student UNIQUE (school_id, exam_subject_id, student_id)
);

-- 28. Grade Scales
CREATE TABLE public.grade_scales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'CBSE 9-Point',
  min_pct numeric(5,2) NOT NULL CHECK (min_pct >= 0 AND min_pct <= 100),
  max_pct numeric(5,2) NOT NULL CHECK (max_pct >= 0 AND max_pct <= 100),
  grade_letter text NOT NULL,
  grade_point numeric(4,2) NOT NULL CHECK (grade_point >= 0 AND grade_point <= 10),
  description text NULL,
  is_default boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_grade_range CHECK (max_pct >= min_pct)
);

-- 29. Report Cards
CREATE TABLE public.report_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  total_marks numeric(8,2) NOT NULL DEFAULT 0 CHECK (total_marks >= 0),
  max_total numeric(8,2) NOT NULL DEFAULT 0 CHECK (max_total >= 0),
  percentage numeric(5,2) NOT NULL DEFAULT 0 CHECK (percentage >= 0 AND percentage <= 100),
  cgpa numeric(4,2) NULL,
  overall_grade text NULL,
  class_teacher_remark text NULL,
  published_at timestamptz NULL,
  verification_hash text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_report_card UNIQUE (school_id, exam_id, student_id)
);

-- 30. Fee Structures
CREATE TABLE public.fee_structures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name text NOT NULL,
  frequency text NOT NULL DEFAULT 'quarterly' CHECK (frequency IN ('monthly', 'quarterly', 'annual', 'one_time')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 31. Fee Items
CREATE TABLE public.fee_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  fee_structure_id uuid NOT NULL REFERENCES public.fee_structures(id) ON DELETE CASCADE,
  name text NOT NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise >= 0),
  due_day smallint NOT NULL DEFAULT 10 CHECK (due_day BETWEEN 1 AND 28),
  is_mandatory boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 32. Concessions
CREATE TABLE public.concessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  fee_item_id uuid NULL REFERENCES public.fee_items(id) ON DELETE SET NULL,
  concession_type public.concession_type NOT NULL DEFAULT 'percent',
  value_amount bigint NOT NULL CHECK (value_amount > 0),
  reason text NOT NULL,
  approved_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 33. Invoices
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  invoice_no text NOT NULL,
  title text NOT NULL,
  due_date date NOT NULL,
  subtotal_paise bigint NOT NULL CHECK (subtotal_paise >= 0),
  concession_paise bigint NOT NULL DEFAULT 0 CHECK (concession_paise >= 0),
  total_paise bigint NOT NULL CHECK (total_paise >= 0),
  paid_paise bigint NOT NULL DEFAULT 0 CHECK (paid_paise >= 0),
  status public.invoice_status NOT NULL DEFAULT 'pending',
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_invoice_no UNIQUE (school_id, invoice_no),
  CONSTRAINT chk_invoice_totals CHECK (total_paise = GREATEST(0, subtotal_paise - concession_paise))
);

-- 34. Payments (idempotent gateway + offline tracking)
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  provider public.payment_provider NOT NULL,
  provider_order_id text NULL,
  provider_payment_id text NULL,
  idempotency_key text NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'initiated',
  paid_at timestamptz NULL,
  recorded_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_payment_idempotency UNIQUE (school_id, idempotency_key)
);

-- 35. Receipts
CREATE TABLE public.receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE RESTRICT,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  receipt_no text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  verification_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_receipt_no UNIQUE (school_id, receipt_no)
);

-- 36. Study Materials
CREATE TABLE public.study_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  section_id uuid NULL REFERENCES public.sections(id) ON DELETE SET NULL,
  teacher_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  material_type public.material_type NOT NULL DEFAULT 'notes',
  external_url text NULL,
  file_id uuid NULL REFERENCES public.files(id) ON DELETE SET NULL,
  unit_name text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 37. Student Remarks (positive-first teacher notes)
CREATE TABLE public.student_remarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  category public.remark_category NOT NULL DEFAULT 'praise',
  is_positive boolean NOT NULL DEFAULT true,
  remark text NOT NULL CHECK (char_length(trim(remark)) >= 3),
  visible_to_parent boolean NOT NULL DEFAULT true,
  visible_to_student boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 38. Lesson Plans / Syllabus Tracker
CREATE TABLE public.lesson_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_subject_id uuid NOT NULL REFERENCES public.class_subjects(id) ON DELETE CASCADE,
  section_id uuid NULL REFERENCES public.sections(id) ON DELETE SET NULL,
  teacher_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  unit_title text NOT NULL,
  planned_date date NOT NULL,
  completed_at timestamptz NULL,
  status public.lesson_status NOT NULL DEFAULT 'planned',
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 39. PTM Slots
CREATE TABLE public.ptm_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  slot_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  location_or_link text NOT NULL DEFAULT 'Classroom',
  booked_by_guardian_id uuid NULL REFERENCES public.guardians(id) ON DELETE SET NULL,
  student_id uuid NULL REFERENCES public.students(id) ON DELETE SET NULL,
  status public.ptm_status NOT NULL DEFAULT 'available',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_ptm_time CHECK (end_time > start_time)
);
