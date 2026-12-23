-- ============================================================================
-- pgTAP Security & RLS Isolation Test Suite (Section 7E.1)
-- Verifies:
--   1. RLS ENABLED + FORCED on EVERY table in public schema
--   2. anon cannot read or write ANY domain table
--   3. Student A cannot read/write Student B's data or unpublished marks or escalate role
--   4. Parent A cannot read/write Child of Parent B's data or child's private wellbeing
--   5. Teacher of Class 10-A cannot read/write Class 9-A data, locked marks, or invoices
--   6. Audit logs are append-only even for Admin
--   7. Timetable clash detection rejects double-booked teachers
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(32);

-- Helper to impersonate a seeded Supabase Auth user inside pgTAP
CREATE OR REPLACE FUNCTION pg_temp.act_as(p_user_id uuid, p_role text DEFAULT 'authenticated')
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('role', p_role, true);
  IF p_user_id IS NULL THEN
    PERFORM set_config('request.jwt.claims', '{}', true);
  ELSE
    PERFORM set_config(
      'request.jwt.claims',
      json_build_object(
        'sub', p_user_id::text,
        'role', p_role,
        'aal', 'aal2'
      )::text,
      true
    );
  END IF;
END;
$$;

-- 1. Every table in public must have RLS ENABLED and FORCED
SELECT is(
  (
    SELECT count(*)::int
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND (c.relrowsecurity = false OR c.relforcerowsecurity = false)
  ),
  0,
  'All public tables have RLS enabled and forced'
);

-- 2. Anonymous role blocked from reading sensitive tables
SELECT pg_temp.act_as(NULL, 'anon');

SELECT throws_ok(
  $$SELECT count(*) FROM public.students$$,
  '42501',
  NULL,
  'anon is denied SELECT on public.students'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.profiles$$,
  '42501',
  NULL,
  'anon is denied SELECT on public.profiles'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.invoices$$,
  '42501',
  NULL,
  'anon is denied SELECT on public.invoices'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.wellbeing_checkins$$,
  '42501',
  NULL,
  'anon is denied SELECT on public.wellbeing_checkins'
);

-- 3. Student A (Student 1 in 10-A) vs Student B (Student 2 in 10-A & Student 12 in 9-A)
SELECT pg_temp.act_as('a2000000-0000-0000-0000-000000000001'::uuid);

SELECT is(
  (SELECT count(*)::int FROM public.students),
  1,
  'Student 1 sees ONLY their own student row'
);

SELECT is(
  (SELECT count(*)::int FROM public.students WHERE id = 'd2000000-0000-0000-0000-000000000002'::uuid),
  0,
  'Student 1 cannot see Student 2 row'
);

SELECT is(
  (SELECT count(*)::int FROM public.invoices),
  1,
  'Student 1 sees ONLY their own invoice'
);

SELECT is(
  (SELECT count(*)::int FROM public.invoices WHERE student_id = 'd2000000-0000-0000-0000-000000000002'::uuid),
  0,
  'Student 1 cannot see Student 2 invoices'
);

SELECT is(
  (SELECT count(*)::int FROM public.marks WHERE exam_subject_id = '77777777-7777-7777-7777-777777777711'::uuid),
  1,
  'Student 1 sees own published exam marks'
);

SELECT is(
  (SELECT count(*)::int FROM public.marks WHERE exam_subject_id = '77777777-7777-7777-7777-777777777713'::uuid),
  0,
  'Student 1 cannot see UNPUBLISHED draft exam marks'
);

SELECT is(
  (SELECT count(*)::int FROM public.counsellor_requests),
  0,
  'Student 1 cannot see Student 2 counsellor requests'
);

SELECT throws_ok(
  $$SELECT public.read_student_sensitive_record('d2000000-0000-0000-0000-000000000002'::uuid)$$,
  NULL,
  'Forbidden',
  'Student 1 cannot call sensitive record RPC for Student 2'
);

SELECT throws_ok(
  $$UPDATE public.profiles SET role = 'admin' WHERE user_id = 'a2000000-0000-0000-0000-000000000001'::uuid$$,
  NULL,
  'Forbidden profile privilege or gamification field modification',
  'Student 1 cannot escalate own role to admin'
);

SELECT throws_ok(
  $$INSERT INTO public.attendance (school_id, academic_year_id, student_id, section_id, attendance_date, status)
    VALUES ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222201', 'd2000000-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444410', CURRENT_DATE - 1, 'present')$$,
  '42501',
  NULL,
  'Student 1 cannot forge own attendance'
);

-- Column-level REVOKE check
SELECT throws_ok(
  $$SELECT govt_id_enc FROM public.students$$,
  '42501',
  NULL,
  'Column-level REVOKE blocks direct SELECT on students.govt_id_enc'
);

-- 4. Parent A (Parent 1 -> linked to Student 1 & Student 11) vs Child of Parent B (Student 2)
SELECT pg_temp.act_as('a3000000-0000-0000-0000-000000000001'::uuid);

SELECT is(
  (SELECT count(*)::int FROM public.students),
  2,
  'Parent 1 sees ONLY their 2 linked children'
);

SELECT is(
  (SELECT count(*)::int FROM public.students WHERE id = 'd2000000-0000-0000-0000-000000000002'::uuid),
  0,
  'Parent 1 cannot see Child of Parent 2'
);

SELECT is(
  (SELECT count(*)::int FROM public.invoices WHERE student_id = 'd2000000-0000-0000-0000-000000000002'::uuid),
  0,
  'Parent 1 cannot see invoices of Child of Parent 2'
);

SELECT is(
  (SELECT count(*)::int FROM public.wellbeing_checkins),
  0,
  'Parent 1 cannot read even own child private wellbeing_checkins'
);

SELECT is(
  (SELECT count(*)::int FROM public.counsellor_requests),
  0,
  'Parent 1 cannot read counsellor_requests'
);

-- 5. Teacher of Class 10-A (Teacher 2) vs Class 9-A
SELECT pg_temp.act_as('a1000000-0000-0000-0000-000000000002'::uuid);

SELECT is(
  (SELECT count(*)::int FROM public.students),
  10,
  'Teacher of 10-A sees ONLY the 10 students in 10-A (zero 9-A students)'
);

SELECT is(
  (SELECT count(*)::int FROM public.attendance WHERE section_id = '44444444-4444-4444-4444-444444444409'::uuid),
  0,
  'Teacher of 10-A cannot read attendance of 9-A'
);

SELECT throws_ok(
  $$INSERT INTO public.attendance (school_id, academic_year_id, student_id, section_id, attendance_date, status)
    VALUES ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222201', 'd2000000-0000-0000-0000-000000000011', '44444444-4444-4444-4444-444444444409', CURRENT_DATE - 1, 'present')$$,
  '42501',
  NULL,
  'Teacher of 10-A cannot mark attendance for 9-A'
);

SELECT is(
  (SELECT count(*)::int FROM public.invoices),
  0,
  'Teacher cannot read student fee invoices'
);

SELECT is(
  (SELECT count(*)::int FROM public.wellbeing_checkins),
  0,
  'Teacher cannot read student wellbeing_checkins'
);

SELECT is_empty(
  $$UPDATE public.marks SET marks_obtained = 99 WHERE student_id = 'd2000000-0000-0000-0000-000000000001'::uuid AND exam_subject_id = '77777777-7777-7777-7777-777777777711'::uuid RETURNING id$$,
  'Teacher cannot edit LOCKED marks (0 rows affected)'
);

-- 6. Counsellor can read wellbeing & counsellor_requests
SELECT pg_temp.act_as('a0000000-0000-0000-0000-000000000002'::uuid);

SELECT is(
  (SELECT count(*)::int FROM public.wellbeing_checkins),
  1,
  'Counsellor can read student wellbeing_checkins'
);

SELECT is(
  (SELECT count(*)::int FROM public.counsellor_requests),
  1,
  'Counsellor can read counsellor_requests'
);

-- 7. Admin & Audit Log Immutability & Timetable Clash Prevention
SELECT pg_temp.act_as('a0000000-0000-0000-0000-000000000001'::uuid);

SELECT is(
  (SELECT count(*)::int FROM public.students),
  20,
  'Admin sees all 20 students in school'
);

SELECT throws_ok(
  $$DELETE FROM public.audit_logs$$,
  NULL,
  'audit_logs is append-only and cannot be modified or deleted',
  'Admin cannot DELETE audit_logs (immutable trigger)'
);

SELECT throws_ok(
  $$INSERT INTO public.periods (school_id, academic_year_id, timetable_id, section_id, day_of_week, period_no, start_time, end_time, subject_id, staff_id, room_code)
    VALUES ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222201', '66666666-6666-6666-6666-666666666609', '44444444-4444-4444-4444-444444444409', 1, 1, '08:15', '09:00', '55555555-5555-5555-5555-555555555502', 'c1000000-0000-0000-0000-000000000001', 'Room 109')$$,
  '23505',
  NULL,
  'Timetable clash prevention rejects double-booking Teacher 1 in Day 1 Period 1'
);

SELECT * FROM finish();
ROLLBACK;
