-- ============================================================================
-- SchoolOS Demo Seed Data
-- 1 School, 2 Classes (9-A & 10-A), 20 Students, 5 Teachers, 10 Parents,
-- plus Admin, Accountant, Counsellor, Timetable, Attendance, Homework, Exams, Fees
-- Demo password for all seeded auth users: DemoPass#2026
-- ============================================================================

DO $$
DECLARE
  v_school_id uuid := '11111111-1111-1111-1111-111111111111';
  v_ay_id uuid := '22222222-2222-2222-2222-222222222201';
  v_term1_id uuid := '22222222-2222-2222-2222-222222222211';
  v_term2_id uuid := '22222222-2222-2222-2222-222222222212';
  v_class9_id uuid := '33333333-3333-3333-3333-333333333309';
  v_class10_id uuid := '33333333-3333-3333-3333-333333333310';
  v_sec9a_id uuid := '44444444-4444-4444-4444-444444444409';
  v_sec10a_id uuid := '44444444-4444-4444-4444-444444444410';

  v_sub_math uuid := '55555555-5555-5555-5555-555555555501';
  v_sub_phys uuid := '55555555-5555-5555-5555-555555555502';
  v_sub_chem uuid := '55555555-5555-5555-5555-555555555503';
  v_sub_eng  uuid := '55555555-5555-5555-5555-555555555504';
  v_sub_cs   uuid := '55555555-5555-5555-5555-555555555505';

  v_tt_9a uuid := '66666666-6666-6666-6666-666666666609';
  v_tt_10a uuid := '66666666-6666-6666-6666-666666666610';

  v_pw_hash text := extensions.crypt('DemoPass#2026', extensions.gen_salt('bf'));

  v_admin_uid uuid := 'a0000000-0000-0000-0000-000000000001';
  v_admin_pid uuid := 'b0000000-0000-0000-0000-000000000001';
  v_couns_uid uuid := 'a0000000-0000-0000-0000-000000000002';
  v_couns_pid uuid := 'b0000000-0000-0000-0000-000000000002';
  v_acct_uid  uuid := 'a0000000-0000-0000-0000-000000000003';
  v_acct_pid  uuid := 'b0000000-0000-0000-0000-000000000003';

  v_t_uids uuid[] := ARRAY[
    'a1000000-0000-0000-0000-000000000001'::uuid,
    'a1000000-0000-0000-0000-000000000002'::uuid,
    'a1000000-0000-0000-0000-000000000003'::uuid,
    'a1000000-0000-0000-0000-000000000004'::uuid,
    'a1000000-0000-0000-0000-000000000005'::uuid
  ];
  v_t_pids uuid[] := ARRAY[
    'b1000000-0000-0000-0000-000000000001'::uuid,
    'b1000000-0000-0000-0000-000000000002'::uuid,
    'b1000000-0000-0000-0000-000000000003'::uuid,
    'b1000000-0000-0000-0000-000000000004'::uuid,
    'b1000000-0000-0000-0000-000000000005'::uuid
  ];
  v_t_sids uuid[] := ARRAY[
    'c1000000-0000-0000-0000-000000000001'::uuid,
    'c1000000-0000-0000-0000-000000000002'::uuid,
    'c1000000-0000-0000-0000-000000000003'::uuid,
    'c1000000-0000-0000-0000-000000000004'::uuid,
    'c1000000-0000-0000-0000-000000000005'::uuid
  ];
  v_t_names text[] := ARRAY['Meera Nair', 'Rajesh Rao', 'Ananya Verma', 'Vikram Sen', 'Priya Iyer'];
  v_t_emails text[] := ARRAY[
    'teacher1@svps.edu.in', 'teacher2@svps.edu.in', 'teacher3@svps.edu.in',
    'teacher4@svps.edu.in', 'teacher5@svps.edu.in'
  ];

  i integer;
  v_uid uuid;
  v_pid uuid;
  v_sid uuid;
  v_gid uuid;
  v_sec uuid;
  v_cls uuid;
  v_exam_pub uuid := '77777777-7777-7777-7777-777777777701';
  v_exam_draft uuid := '77777777-7777-7777-7777-777777777702';
  v_es_10_math uuid := '77777777-7777-7777-7777-777777777711';
  v_es_9_math  uuid := '77777777-7777-7777-7777-777777777712';
  v_es_10_draft uuid := '77777777-7777-7777-7777-777777777713';
  v_assign_10 uuid := '88888888-8888-8888-8888-888888888810';
  v_assign_9  uuid := '88888888-8888-8888-8888-888888888809';
  v_fs_10 uuid := '99999999-9999-9999-9999-999999999910';
  v_inv_1 uuid := '99999999-9999-9999-9999-999999999921';
  v_inv_2 uuid := '99999999-9999-9999-9999-999999999922';
  v_pay_1 uuid := '99999999-9999-9999-9999-999999999931';
  v_route_1 uuid := 'aaaaaaaa-1111-1111-1111-111111111101';
  v_stop_1 uuid := 'aaaaaaaa-1111-1111-1111-111111111111';
  v_book_1 uuid := 'bbbbbbbb-1111-1111-1111-111111111101';
  v_ach_1 uuid := 'cccccccc-1111-1111-1111-111111111101';
  v_notice_1 uuid := 'dddddddd-1111-1111-1111-111111111101';
  v_event_1 uuid := 'eeeeeeee-1111-1111-1111-111111111101';
  v_first_names text[] := ARRAY[
    'Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sanya', 'Vivaan', 'Anika', 'Arjun', 'Tara',
    'Ishaan', 'Kiara', 'Dev', 'Nisha', 'Reyansh', 'Zoya', 'Aditya', 'Riya', 'Karan', 'Maya'
  ];
BEGIN
  -- Idempotency check
  IF EXISTS (SELECT 1 FROM public.schools WHERE id = v_school_id) THEN
    RETURN;
  END IF;

  -- 1. School
  INSERT INTO public.schools (id, name, code, board, timezone, currency_code)
  VALUES (v_school_id, 'Sunrise Valley Public School', 'SVPS', 'CBSE', 'Asia/Kolkata', 'INR');

  -- 2. Roles metadata
  INSERT INTO public.roles (school_id, role_key, display_name, requires_mfa, description)
  VALUES
    (v_school_id, 'super_admin', 'Super Admin', true, 'Full platform control'),
    (v_school_id, 'admin', 'Principal / Office Admin', true, 'School-wide administration'),
    (v_school_id, 'class_teacher', 'Class Teacher', true, 'Homeroom & subject teaching'),
    (v_school_id, 'teacher', 'Subject Teacher', true, 'Assigned classes and marks'),
    (v_school_id, 'accountant', 'Accountant', true, 'Fees, invoices & receipts'),
    (v_school_id, 'librarian', 'Librarian', false, 'Library inventory & issues'),
    (v_school_id, 'transport_manager', 'Transport Manager', false, 'Routes, stops & allocations'),
    (v_school_id, 'counsellor', 'School Counsellor', true, 'Student wellbeing & confidential support'),
    (v_school_id, 'student', 'Student', false, 'Student learning & bento portal'),
    (v_school_id, 'parent', 'Parent / Guardian', false, 'Child tracking & fees');

  -- 3. Settings
  INSERT INTO public.settings (school_id, key, value, is_public)
  VALUES
    (v_school_id, 'school_branding', '{"tagline":"Learn Boldly. Stay Curious.","primaryColor":"#6366F1"}'::jsonb, true),
    (v_school_id, 'school_hours', '{"start":"08:00","end":"16:00","messagingWindowOnly":true}'::jsonb, false),
    (v_school_id, 'ai_feature_flags', '{"enabled":false,"zeroPii":true}'::jsonb, false);

  -- 4. Auth Users + Profiles for Admin, Counsellor, Accountant
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new, created_at, updated_at)
  VALUES
    (v_admin_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@svps.edu.in', v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now()),
    (v_couns_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'counsellor@svps.edu.in', v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now()),
    (v_acct_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'accounts@svps.edu.in', v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now());

  INSERT INTO public.profiles (id, school_id, user_id, role, full_name, email)
  VALUES
    (v_admin_pid, v_school_id, v_admin_uid, 'admin', 'Dr. Kavita Sharma', 'admin@svps.edu.in'),
    (v_couns_pid, v_school_id, v_couns_uid, 'counsellor', 'Dr. Sneha Kulkarni', 'counsellor@svps.edu.in'),
    (v_acct_pid,  v_school_id, v_acct_uid,  'accountant', 'Suresh Menon', 'accounts@svps.edu.in');

  INSERT INTO public.staff (id, school_id, profile_id, employee_code, designation, department)
  VALUES
    ('c0000000-0000-0000-0000-000000000001', v_school_id, v_admin_pid, 'EMP-001', 'Principal', 'Administration'),
    ('c0000000-0000-0000-0000-000000000002', v_school_id, v_couns_pid, 'EMP-002', 'School Counsellor', 'Wellbeing'),
    ('c0000000-0000-0000-0000-000000000003', v_school_id, v_acct_pid,  'EMP-003', 'Senior Accountant', 'Finance');

  -- 5. 5 Teachers (Teachers 1,2,3 teach 10-A; Teachers 4,5 teach 9-A)
  FOR i IN 1..5 LOOP
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new, created_at, updated_at)
    VALUES (
      v_t_uids[i], '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      v_t_emails[i], v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now()
    );

    INSERT INTO public.profiles (id, school_id, user_id, role, full_name, email)
    VALUES (
      v_t_pids[i], v_school_id, v_t_uids[i],
      CASE WHEN i IN (1, 4) THEN 'class_teacher'::public.app_role ELSE 'teacher'::public.app_role END,
      v_t_names[i], v_t_emails[i]
    );

    INSERT INTO public.staff (id, school_id, profile_id, employee_code, designation, department)
    VALUES (
      v_t_sids[i], v_school_id, v_t_pids[i], 'TCH-0' || i::text,
      CASE WHEN i IN (1, 4) THEN 'Class Teacher' ELSE 'Senior Educator' END,
      'Academics'
    );
  END LOOP;

  -- 6. Academic Year, Terms, Classes, Sections, Subjects
  INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, is_current)
  VALUES (v_ay_id, v_school_id, '2026-2027', '2026-04-01', '2027-03-31', true);

  INSERT INTO public.terms (id, school_id, academic_year_id, name, start_date, end_date, weightage_pct)
  VALUES
    (v_term1_id, v_school_id, v_ay_id, 'Term 1', '2026-04-01', '2026-09-30', 50.00),
    (v_term2_id, v_school_id, v_ay_id, 'Term 2', '2026-10-01', '2027-03-31', 50.00);

  INSERT INTO public.classes (id, school_id, academic_year_id, name, grade_level, sort_order)
  VALUES
    (v_class9_id, v_school_id, v_ay_id, 'Class 9', 9, 9),
    (v_class10_id, v_school_id, v_ay_id, 'Class 10', 10, 10);

  INSERT INTO public.sections (id, school_id, class_id, name, room_code, capacity, class_teacher_id)
  VALUES
    (v_sec9a_id,  v_school_id, v_class9_id,  'A', 'Room 101', 35, v_t_sids[4]),
    (v_sec10a_id, v_school_id, v_class10_id, 'A', 'Room 204', 35, v_t_sids[1]);

  INSERT INTO public.subjects (id, school_id, code, name, color_token)
  VALUES
    (v_sub_math, v_school_id, 'MATH', 'Mathematics', 'indigo'),
    (v_sub_phys, v_school_id, 'PHYS', 'Physics', 'cyan'),
    (v_sub_chem, v_school_id, 'CHEM', 'Chemistry', 'emerald'),
    (v_sub_eng,  v_school_id, 'ENG',  'English', 'amber'),
    (v_sub_cs,   v_school_id, 'CS',   'Computer Science', 'rose');

  INSERT INTO public.class_subjects (school_id, class_id, subject_id, periods_per_week, syllabus_total_units)
  VALUES
    (v_school_id, v_class10_id, v_sub_math, 6, 12),
    (v_school_id, v_class10_id, v_sub_phys, 5, 10),
    (v_school_id, v_class10_id, v_sub_cs,   4, 8),
    (v_school_id, v_class9_id,  v_sub_math, 6, 12),
    (v_school_id, v_class9_id,  v_sub_eng,  5, 10);

  -- Teacher Assignments (Non-overlapping sections for clean teacher RLS isolation!)
  INSERT INTO public.teacher_assignments (school_id, academic_year_id, section_id, subject_id, staff_id, is_class_teacher)
  VALUES
    (v_school_id, v_ay_id, v_sec10a_id, v_sub_phys, v_t_sids[1], true),
    (v_school_id, v_ay_id, v_sec10a_id, v_sub_math, v_t_sids[2], false),
    (v_school_id, v_ay_id, v_sec10a_id, v_sub_cs,   v_t_sids[3], false),
    (v_school_id, v_ay_id, v_sec9a_id,  v_sub_math, v_t_sids[4], true),
    (v_school_id, v_ay_id, v_sec9a_id,  v_sub_eng,  v_t_sids[5], false);

  -- Timetables & Periods
  INSERT INTO public.timetables (id, school_id, academic_year_id, term_id, section_id, name)
  VALUES
    (v_tt_10a, v_school_id, v_ay_id, v_term2_id, v_sec10a_id, '10-A Regular'),
    (v_tt_9a,  v_school_id, v_ay_id, v_term2_id, v_sec9a_id,  '9-A Regular');

  INSERT INTO public.periods (school_id, academic_year_id, timetable_id, section_id, day_of_week, period_no, start_time, end_time, subject_id, staff_id, room_code)
  VALUES
    (v_school_id, v_ay_id, v_tt_10a, v_sec10a_id, 1, 1, '08:15', '09:00', v_sub_phys, v_t_sids[1], 'Room 204'),
    (v_school_id, v_ay_id, v_tt_10a, v_sec10a_id, 1, 2, '09:05', '09:50', v_sub_math, v_t_sids[2], 'Room 204'),
    (v_school_id, v_ay_id, v_tt_9a,  v_sec9a_id,  1, 1, '08:15', '09:00', v_sub_math, v_t_sids[4], 'Room 101'),
    (v_school_id, v_ay_id, v_tt_9a,  v_sec9a_id,  1, 2, '09:05', '09:50', v_sub_eng,  v_t_sids[5], 'Room 101');

  -- 7. 20 Students (1..10 in 10-A, 11..20 in 9-A)
  FOR i IN 1..20 LOOP
    v_uid := ('a2000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_pid := ('b2000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_sid := ('d2000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_sec := CASE WHEN i <= 10 THEN v_sec10a_id ELSE v_sec9a_id END;
    v_cls := CASE WHEN i <= 10 THEN v_class10_id ELSE v_class9_id END;

    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new, created_at, updated_at)
    VALUES (
      v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'student' || i::text || '@svps.edu.in', v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now()
    );

    INSERT INTO public.profiles (id, school_id, user_id, role, full_name, email, leaderboard_opt_in, xp_points, current_streak, best_streak)
    VALUES (
      v_pid, v_school_id, v_uid, 'student',
      v_first_names[i] || ' Sharma', 'student' || i::text || '@svps.edu.in',
      (i % 2 = 1), 1000 + (21 - i) * 35, 14 - (i % 5), 18
    );

    INSERT INTO public.students (id, school_id, profile_id, admission_no, first_name, last_name, date_of_birth, gender, blood_group, house_name)
    VALUES (
      v_sid, v_school_id, v_pid, 'SVPS-2026-' || lpad(i::text, 3, '0'),
      v_first_names[i], 'Sharma', ('2010-05-15'::date + (i * 15)),
      CASE WHEN i % 2 = 0 THEN 'female'::public.gender_type ELSE 'male'::public.gender_type END,
      'O+', CASE WHEN i % 2 = 0 THEN 'Orion' ELSE 'Phoenix' END
    );

    INSERT INTO public.enrollments (school_id, academic_year_id, student_id, class_id, section_id, roll_no)
    VALUES (v_school_id, v_ay_id, v_sid, v_cls, v_sec, CASE WHEN i <= 10 THEN i ELSE i - 10 END);
  END LOOP;

  -- 8. 10 Parents (Parent i linked to Student i AND Parent 1 also linked to Student 11 for multi-child switcher!)
  FOR i IN 1..10 LOOP
    v_uid := ('a3000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_pid := ('b3000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_gid := ('e3000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_sid := ('d2000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;

    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new, created_at, updated_at)
    VALUES (
      v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'parent' || i::text || '@svps.edu.in', v_pw_hash, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, '', '', '', '', now(), now()
    );

    INSERT INTO public.profiles (id, school_id, user_id, role, full_name, email)
    VALUES (v_pid, v_school_id, v_uid, 'parent', 'Parent ' || i::text || ' Sharma', 'parent' || i::text || '@svps.edu.in');

    INSERT INTO public.guardians (id, school_id, profile_id, full_name, email, occupation)
    VALUES (v_gid, v_school_id, v_pid, 'Parent ' || i::text || ' Sharma', 'parent' || i::text || '@svps.edu.in', 'Engineer');

    INSERT INTO public.student_guardians (school_id, student_id, guardian_id, relationship, is_primary)
    VALUES (v_school_id, v_sid, v_gid, 'mother', true);

    INSERT INTO public.consents (school_id, student_id, guardian_id, consent_type, granted, granted_at)
    VALUES (v_school_id, v_sid, v_gid, 'dpdp_account', true, now());
  END LOOP;

  -- Link Parent 1 to Student 11 (Class 9-A) as well for multi-child UX
  INSERT INTO public.student_guardians (school_id, student_id, guardian_id, relationship, is_primary)
  VALUES (v_school_id, 'd2000000-0000-0000-0000-000000000011'::uuid, 'e3000000-0000-0000-0000-000000000001'::uuid, 'mother', true);

  -- Populate auth.identities for GoTrue email login
  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  SELECT
    gen_random_uuid(),
    u.id,
    u.id::text,
    jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
    'email',
    now(),
    now(),
    now()
  FROM auth.users u
  WHERE u.email LIKE '%@svps.edu.in'
    AND NOT EXISTS (
      SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider = 'email'
    );

  -- 9. Attendance, Homework, Exams, Marks, Grade Scale
  INSERT INTO public.attendance (school_id, academic_year_id, student_id, section_id, attendance_date, status, marked_by)
  VALUES
    (v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000001'::uuid, v_sec10a_id, CURRENT_DATE, 'present', v_t_pids[1]),
    (v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000002'::uuid, v_sec10a_id, CURRENT_DATE, 'absent',  v_t_pids[1]),
    (v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000011'::uuid, v_sec9a_id,  CURRENT_DATE, 'present', v_t_pids[4]);

  INSERT INTO public.assignments (id, school_id, academic_year_id, section_id, subject_id, teacher_id, title, description, due_at, max_marks, status)
  VALUES
    (v_assign_10, v_school_id, v_ay_id, v_sec10a_id, v_sub_phys, v_t_sids[1], 'Optics Ray Diagrams', 'Draw concave & convex mirror ray diagrams.', now() + interval '2 days', 20, 'published'),
    (v_assign_9,  v_school_id, v_ay_id, v_sec9a_id,  v_sub_math, v_t_sids[4], 'Polynomials Ex 2.3', 'Solve Q1 through Q8 neatly.', now() + interval '3 days', 20, 'published');

  INSERT INTO public.submissions (school_id, assignment_id, student_id, note, marks_obtained, feedback, graded_by, status)
  VALUES
    (v_school_id, v_assign_10, 'd2000000-0000-0000-0000-000000000001'::uuid, 'Attached neat scan', 19, 'Great precision!', v_t_sids[1], 'graded');

  INSERT INTO public.grade_scales (school_id, name, min_pct, max_pct, grade_letter, grade_point)
  VALUES
    (v_school_id, 'CBSE 9-Point', 91, 100, 'A1', 10.0),
    (v_school_id, 'CBSE 9-Point', 81, 90.99, 'A2', 9.0),
    (v_school_id, 'CBSE 9-Point', 71, 80.99, 'B1', 8.0),
    (v_school_id, 'CBSE 9-Point', 33, 70.99, 'B2', 7.0),
    (v_school_id, 'CBSE 9-Point', 0,  32.99, 'E', 0.0);

  INSERT INTO public.exams (id, school_id, academic_year_id, term_id, name, exam_type, start_date, end_date, is_published, is_locked)
  VALUES
    (v_exam_pub,   v_school_id, v_ay_id, v_term1_id, 'Term 1 Mid-Term', 'midterm', '2026-08-10', '2026-08-18', true, true),
    (v_exam_draft, v_school_id, v_ay_id, v_term2_id, 'Term 2 Unit Test', 'unit_test', '2026-12-15', '2026-12-20', false, false);

  INSERT INTO public.exam_subjects (id, school_id, exam_id, class_id, subject_id, exam_date, max_marks, pass_marks)
  VALUES
    (v_es_10_math,  v_school_id, v_exam_pub,   v_class10_id, v_sub_math, '2026-08-11', 100, 33),
    (v_es_9_math,   v_school_id, v_exam_pub,   v_class9_id,  v_sub_math, '2026-08-11', 100, 33),
    (v_es_10_draft, v_school_id, v_exam_draft, v_class10_id, v_sub_math, '2026-12-16', 50,  17);

  INSERT INTO public.marks (school_id, exam_subject_id, student_id, section_id, marks_obtained, grade_letter, status, entered_by)
  VALUES
    (v_school_id, v_es_10_math,  'd2000000-0000-0000-0000-000000000001'::uuid, v_sec10a_id, 95, 'A1', 'locked', v_t_sids[2]),
    (v_school_id, v_es_10_math,  'd2000000-0000-0000-0000-000000000002'::uuid, v_sec10a_id, 84, 'A2', 'locked', v_t_sids[2]),
    (v_school_id, v_es_9_math,   'd2000000-0000-0000-0000-000000000012'::uuid, v_sec9a_id,  78, 'B1', 'locked', v_t_sids[4]),
    (v_school_id, v_es_10_draft, 'd2000000-0000-0000-0000-000000000001'::uuid, v_sec10a_id, 47, 'A1', 'draft',  v_t_sids[2]);

  -- 10. Fees, Invoices, Payments, Receipts
  INSERT INTO public.fee_structures (id, school_id, academic_year_id, class_id, name, frequency)
  VALUES (v_fs_10, v_school_id, v_ay_id, v_class10_id, 'Class 10 Quarterly Tuition', 'quarterly');

  INSERT INTO public.fee_items (school_id, fee_structure_id, name, amount_paise)
  VALUES (v_school_id, v_fs_10, 'Tuition Fee', 1850000);

  INSERT INTO public.invoices (id, school_id, academic_year_id, student_id, invoice_no, title, due_date, subtotal_paise, concession_paise, total_paise, paid_paise, status)
  VALUES
    (v_inv_1, v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000001'::uuid, 'INV-2026-0001', 'Term 2 Tuition Fee', '2026-12-31', 1850000, 0, 1850000, 0, 'pending'),
    (v_inv_2, v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000002'::uuid, 'INV-2026-0002', 'Term 2 Tuition Fee', '2026-12-31', 1850000, 0, 1850000, 0, 'pending');

  INSERT INTO public.payments (id, school_id, invoice_id, student_id, amount_paise, provider, provider_payment_id, idempotency_key, status, paid_at)
  VALUES (v_pay_1, v_school_id, v_inv_2, 'd2000000-0000-0000-0000-000000000002'::uuid, 1850000, 'razorpay', 'pay_test_002', 'idem_seed_002', 'captured', now());

  INSERT INTO public.receipts (school_id, payment_id, invoice_id, student_id, receipt_no, verification_hash)
  VALUES (v_school_id, v_pay_1, v_inv_2, 'd2000000-0000-0000-0000-000000000002'::uuid, 'RCPT-2026-0002', 'sha256_demo_receipt_002');

  -- 11. Notices, Events, Library, Transport, Gamification & Private Wellbeing
  INSERT INTO public.notices (id, school_id, title, body, category, is_pinned, reaction_counts)
  VALUES (v_notice_1, v_school_id, 'Annual Science & Tech Fair', 'Submit project teams by 10 January via the Student Clubs corner!', 'event', true, '{"🔥":24,"👏":12}'::jsonb);

  INSERT INTO public.events (id, school_id, title, description, event_type, starts_at, ends_at, location, max_participants, is_club)
  VALUES (v_event_1, v_school_id, 'Robotics & AI Maker Club', 'Weekly hands-on electronics and coding meetup.', 'club', now() + interval '5 days', now() + interval '5 days 2 hours', 'STEM Lab', 30, true);

  INSERT INTO public.library_books (id, school_id, isbn, title, author, category, shelf_code, total_copies, available_copies)
  VALUES (v_book_1, v_school_id, '978-0132350884', 'Clean Code', 'Robert C. Martin', 'Computer Science', 'CS-A2', 4, 4);

  INSERT INTO public.transport_routes (id, school_id, route_code, name, vehicle_no, driver_name, capacity)
  VALUES (v_route_1, v_school_id, 'R-04', 'Oak Park Express', 'MH-12-AB-4021', 'Ramesh Yadav', 40);

  INSERT INTO public.transport_stops (id, school_id, route_id, stop_order, stop_name, morning_eta, afternoon_eta)
  VALUES (v_stop_1, v_school_id, v_route_1, 1, 'Oak Park Gate', '07:35', '15:15');

  INSERT INTO public.transport_assignments (school_id, academic_year_id, student_id, route_id, stop_id)
  VALUES (v_school_id, v_ay_id, 'd2000000-0000-0000-0000-000000000001'::uuid, v_route_1, v_stop_1);

  INSERT INTO public.achievements (id, school_id, code, name, description, icon, xp_reward, category)
  VALUES (v_ach_1, v_school_id, 'STREAK_14', '14-Day Streak', 'Attended school 14 consecutive days!', 'flame', 150, 'streak');

  INSERT INTO public.user_badges (school_id, profile_id, achievement_id, context_note)
  VALUES (v_school_id, 'b2000000-0000-0000-0000-000000000001'::uuid, v_ach_1, 'December streak');

  INSERT INTO public.wellbeing_checkins (school_id, student_id, mood_score, mood_tag, is_anonymous)
  VALUES (v_school_id, 'd2000000-0000-0000-0000-000000000001'::uuid, 4, 'focused', false);

  INSERT INTO public.counsellor_requests (school_id, student_id, urgency, topic, preferred_slot, status)
  VALUES (v_school_id, 'd2000000-0000-0000-0000-000000000002'::uuid, 'normal', 'Exam Stress Tips', 'Wednesday 11:30 AM', 'open');
END;
$$;
