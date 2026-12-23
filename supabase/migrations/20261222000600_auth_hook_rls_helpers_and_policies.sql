-- ============================================================================
-- Migration 0006: Auth Claims Hook, RLS Helpers, FORCED RLS Policies & Storage
-- ============================================================================

-- 1. Custom Access Token Hook (injects school_id & app_role into JWT app_metadata)
CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_claims jsonb;
  v_app_meta jsonb;
  v_user_id uuid;
  v_profile record;
  v_student_id uuid;
  v_staff_id uuid;
  v_guardian_id uuid;
BEGIN
  v_user_id := (event->>'user_id')::uuid;
  v_claims := event->'claims';
  v_app_meta := coalesce(v_claims->'app_metadata', '{}'::jsonb);

  SELECT p.id, p.school_id, p.role, p.must_reset_password
    INTO v_profile
  FROM public.profiles p
  WHERE p.user_id = v_user_id
    AND p.deleted_at IS NULL
    AND p.is_active = true
  LIMIT 1;

  IF FOUND THEN
    SELECT s.id INTO v_student_id FROM public.students s WHERE s.profile_id = v_profile.id AND s.deleted_at IS NULL LIMIT 1;
    SELECT st.id INTO v_staff_id FROM public.staff st WHERE st.profile_id = v_profile.id AND st.deleted_at IS NULL LIMIT 1;
    SELECT g.id INTO v_guardian_id FROM public.guardians g WHERE g.profile_id = v_profile.id AND g.deleted_at IS NULL LIMIT 1;

    v_app_meta := v_app_meta || jsonb_build_object(
      'school_id', v_profile.school_id,
      'app_role', v_profile.role::text,
      'profile_id', v_profile.id,
      'student_id', v_student_id,
      'staff_id', v_staff_id,
      'guardian_id', v_guardian_id,
      'must_reset_password', v_profile.must_reset_password
    );
    v_claims := jsonb_set(v_claims, '{app_metadata}', v_app_meta);
  END IF;

  RETURN jsonb_set(event, '{claims}', v_claims);
END;
$$;

REVOKE ALL ON FUNCTION public.custom_access_token_hook(jsonb) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb) TO supabase_auth_admin;

-- 2. Hardened SECURITY DEFINER RLS Helper Functions (fixed search_path)
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    NULLIF(auth.jwt()->'app_metadata'->>'profile_id', '')::uuid,
    (SELECT p.id FROM public.profiles p WHERE p.user_id = auth.uid() AND p.deleted_at IS NULL LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_school_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    NULLIF(auth.jwt()->'app_metadata'->>'school_id', '')::uuid,
    (SELECT p.school_id FROM public.profiles p WHERE p.user_id = auth.uid() AND p.deleted_at IS NULL LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    NULLIF(auth.jwt()->'app_metadata'->>'app_role', '')::public.app_role,
    (SELECT p.role FROM public.profiles p WHERE p.user_id = auth.uid() AND p.deleted_at IS NULL LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.current_student_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.id
  FROM public.students s
  WHERE s.profile_id = public.current_profile_id()
    AND s.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_staff_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT st.id
  FROM public.staff st
  WHERE st.profile_id = public.current_profile_id()
    AND st.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_guardian_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT g.id
  FROM public.guardians g
  WHERE g.profile_id = public.current_profile_id()
    AND g.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(public.current_app_role() IN ('super_admin', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    public.current_app_role() IN (
      'super_admin', 'admin', 'class_teacher', 'teacher',
      'accountant', 'librarian', 'transport_manager', 'counsellor'
    ),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_of(p_section_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teacher_assignments ta
    WHERE ta.section_id = p_section_id
      AND ta.staff_id = public.current_staff_id()
      AND ta.school_id = public.current_school_id()
      AND ta.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_class_teacher_of(p_section_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teacher_assignments ta
    WHERE ta.section_id = p_section_id
      AND ta.staff_id = public.current_staff_id()
      AND ta.school_id = public.current_school_id()
      AND ta.is_class_teacher = true
      AND ta.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_of_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.teacher_assignments ta ON ta.section_id = e.section_id
    WHERE e.student_id = p_student_id
      AND e.status = 'active'
      AND e.deleted_at IS NULL
      AND ta.staff_id = public.current_staff_id()
      AND ta.school_id = public.current_school_id()
      AND ta.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_of_class(p_class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sections sec
    JOIN public.teacher_assignments ta ON ta.section_id = sec.id
    WHERE sec.class_id = p_class_id
      AND sec.deleted_at IS NULL
      AND ta.staff_id = public.current_staff_id()
      AND ta.school_id = public.current_school_id()
      AND ta.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_parent_of(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_guardians sg
    WHERE sg.student_id = p_student_id
      AND sg.guardian_id = public.current_guardian_id()
      AND sg.school_id = public.current_school_id()
      AND sg.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_enrolled_in_section(p_section_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.section_id = p_section_id
      AND e.student_id = public.current_student_id()
      AND e.status = 'active'
      AND e.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_parent_of_section(p_section_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.student_guardians sg ON sg.student_id = e.student_id
    WHERE e.section_id = p_section_id
      AND e.status = 'active'
      AND e.deleted_at IS NULL
      AND sg.guardian_id = public.current_guardian_id()
      AND sg.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.has_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce((auth.jwt()->>'aal') = 'aal2', false);
$$;

GRANT EXECUTE ON FUNCTION
  public.current_profile_id(),
  public.current_school_id(),
  public.current_app_role(),
  public.current_student_id(),
  public.current_staff_id(),
  public.current_guardian_id(),
  public.is_admin(),
  public.is_staff_role(),
  public.is_teacher_of(uuid),
  public.is_class_teacher_of(uuid),
  public.is_teacher_of_student(uuid),
  public.is_teacher_of_class(uuid),
  public.is_parent_of(uuid),
  public.is_student_enrolled_in_section(uuid),
  public.is_parent_of_section(uuid),
  public.has_aal2()
TO authenticated;

-- 3. ENABLE + FORCE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', r.tablename);
  END LOOP;
END;
$$;

-- 4. Revoke ALL table privileges from anon + enforce strict column-level privileges
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

REVOKE SELECT ON TABLE public.students FROM authenticated, anon, PUBLIC;
GRANT SELECT (
  id, school_id, profile_id, admission_no, first_name, last_name,
  date_of_birth, gender, blood_group, house_name, status,
  phone_enc, address_enc, created_at, updated_at, deleted_at, created_by
) ON TABLE public.students TO authenticated;

REVOKE SELECT ON TABLE public.staff FROM authenticated, anon, PUBLIC;
GRANT SELECT (
  id, school_id, profile_id, employee_code, designation, department,
  joining_date, qualification, annual_leave_balance, is_active,
  created_at, updated_at, deleted_at, created_by
) ON TABLE public.staff TO authenticated;

REVOKE SELECT ON TABLE public.guardians FROM authenticated, anon, PUBLIC;
GRANT SELECT (
  id, school_id, profile_id, full_name, email, occupation,
  phone_enc, address_enc, created_at, updated_at, deleted_at, created_by
) ON TABLE public.guardians TO authenticated;

REVOKE SELECT ON TABLE public.counsellor_requests FROM authenticated, anon, PUBLIC;
GRANT SELECT (
  id, school_id, student_id, urgency, topic, preferred_slot,
  message_enc, status, assigned_counsellor_id,
  created_at, updated_at, deleted_at, created_by
) ON TABLE public.counsellor_requests TO authenticated;

-- Audited RPCs for reading sensitive fields (logs READ_SENSITIVE)
CREATE OR REPLACE FUNCTION public.read_student_sensitive_record(p_student_id uuid)
RETURNS TABLE (
  student_id uuid,
  phone_enc text,
  address_enc text,
  govt_id_enc text,
  medical_notes_enc text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school_id uuid;
  v_prev_hash text;
  v_entry_hash text;
BEGIN
  SELECT s.school_id INTO v_school_id FROM public.students s WHERE s.id = p_student_id AND s.deleted_at IS NULL;
  IF NOT FOUND OR v_school_id <> public.current_school_id() THEN
    RAISE EXCEPTION 'Not found';
  END IF;

  IF NOT (public.is_admin() OR public.is_parent_of(p_student_id) OR public.current_student_id() = p_student_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('audit_chain_' || v_school_id::text));
  SELECT al.entry_hash INTO v_prev_hash FROM public.audit_logs al WHERE al.school_id = v_school_id ORDER BY al.created_at DESC, al.id DESC LIMIT 1;
  v_prev_hash := coalesce(v_prev_hash, 'GENESIS');
  v_entry_hash := encode(extensions.digest(convert_to(concat_ws('|', v_prev_hash, v_school_id::text, 'READ_SENSITIVE', 'students', p_student_id::text, clock_timestamp()::text), 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.audit_logs (school_id, actor_profile_id, actor_role, action, table_name, record_id, prev_hash, entry_hash, created_by)
  VALUES (v_school_id, public.current_profile_id(), public.current_app_role()::text, 'READ_SENSITIVE', 'students', p_student_id, v_prev_hash, v_entry_hash, auth.uid());

  RETURN QUERY
  SELECT s.id, s.phone_enc, s.address_enc, s.govt_id_enc, s.medical_notes_enc
  FROM public.students s
  WHERE s.id = p_student_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.read_student_sensitive_record(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.read_counsellor_request(p_request_id uuid)
RETURNS TABLE (
  id uuid,
  student_id uuid,
  urgency public.counsellor_urgency,
  topic text,
  preferred_slot text,
  message_enc text,
  status public.counsellor_status,
  counsellor_notes_enc text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school_id uuid;
  v_student_id uuid;
  v_prev_hash text;
  v_entry_hash text;
BEGIN
  SELECT cr.school_id, cr.student_id INTO v_school_id, v_student_id
  FROM public.counsellor_requests cr WHERE cr.id = p_request_id AND cr.deleted_at IS NULL;

  IF NOT FOUND OR v_school_id <> public.current_school_id() THEN
    RAISE EXCEPTION 'Not found';
  END IF;

  IF NOT (public.current_app_role() = 'counsellor' OR public.is_admin() OR public.current_student_id() = v_student_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('audit_chain_' || v_school_id::text));
  SELECT al.entry_hash INTO v_prev_hash FROM public.audit_logs al WHERE al.school_id = v_school_id ORDER BY al.created_at DESC, al.id DESC LIMIT 1;
  v_prev_hash := coalesce(v_prev_hash, 'GENESIS');
  v_entry_hash := encode(extensions.digest(convert_to(concat_ws('|', v_prev_hash, v_school_id::text, 'READ_SENSITIVE', 'counsellor_requests', p_request_id::text, clock_timestamp()::text), 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.audit_logs (school_id, actor_profile_id, actor_role, action, table_name, record_id, prev_hash, entry_hash, created_by)
  VALUES (v_school_id, public.current_profile_id(), public.current_app_role()::text, 'READ_SENSITIVE', 'counsellor_requests', p_request_id, v_prev_hash, v_entry_hash, auth.uid());

  RETURN QUERY
  SELECT cr.id, cr.student_id, cr.urgency, cr.topic, cr.preferred_slot, cr.message_enc, cr.status,
         CASE WHEN public.current_app_role() IN ('counsellor', 'admin', 'super_admin') THEN cr.counsellor_notes_enc ELSE NULL END
  FROM public.counsellor_requests cr
  WHERE cr.id = p_request_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.read_counsellor_request(uuid) TO authenticated;

-- ============================================================================
-- 5. EXPLICIT PER-ROLE RLS POLICIES (ALL 58 TABLES)
-- ============================================================================

-- schools
CREATE POLICY schools_select ON public.schools FOR SELECT TO authenticated
  USING (id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY schools_admin_write ON public.schools FOR UPDATE TO authenticated
  USING (id = public.current_school_id() AND public.is_admin())
  WITH CHECK (id = public.current_school_id() AND public.is_admin());

-- roles
CREATE POLICY roles_select ON public.roles FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY roles_admin_all ON public.roles FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- profiles (strict isolation: self, admin, staff directory, or assigned students/children)
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      user_id = auth.uid()
      OR public.is_admin()
      OR role IN ('admin', 'super_admin', 'class_teacher', 'teacher', 'accountant', 'librarian', 'transport_manager', 'counsellor')
      OR (
        role = 'student' AND EXISTS (
          SELECT 1 FROM public.students s
          WHERE s.profile_id = profiles.id
            AND s.deleted_at IS NULL
            AND (public.is_parent_of(s.id) OR public.is_teacher_of_student(s.id))
        )
      )
    )
  );
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE TO authenticated
  USING (school_id = public.current_school_id() AND user_id = auth.uid() AND deleted_at IS NULL)
  WITH CHECK (school_id = public.current_school_id() AND user_id = auth.uid());
CREATE POLICY profiles_admin_all ON public.profiles FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- staff (PII & salary columns are REVOKEd at column level; directory info visible within school)
CREATE POLICY staff_select ON public.staff FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY staff_admin_all ON public.staff FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- students (strict zero-leak: self, linked parent, teacher of student's section, admin/accountant/librarian/transport/counsellor)
CREATE POLICY students_select ON public.students FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      id = public.current_student_id()
      OR public.is_parent_of(id)
      OR public.is_teacher_of_student(id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant', 'librarian', 'transport_manager', 'counsellor')
    )
  );
CREATE POLICY students_admin_all ON public.students FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- guardians
CREATE POLICY guardians_select ON public.guardians FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      profile_id = public.current_profile_id()
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.student_guardians sg
        WHERE sg.guardian_id = guardians.id
          AND sg.deleted_at IS NULL
          AND (sg.student_id = public.current_student_id() OR public.is_teacher_of_student(sg.student_id))
      )
    )
  );
CREATE POLICY guardians_self_update ON public.guardians FOR UPDATE TO authenticated
  USING (school_id = public.current_school_id() AND profile_id = public.current_profile_id() AND deleted_at IS NULL)
  WITH CHECK (school_id = public.current_school_id() AND profile_id = public.current_profile_id());
CREATE POLICY guardians_admin_all ON public.guardians FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- student_guardians
CREATE POLICY student_guardians_select ON public.student_guardians FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR guardian_id = public.current_guardian_id()
      OR public.is_teacher_of_student(student_id)
      OR public.is_admin()
    )
  );
CREATE POLICY student_guardians_admin_all ON public.student_guardians FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- Reference academic setup tables: read by school members, write by admin
DO $$
DECLARE
  t text;
  ref_tables text[] := ARRAY[
    'academic_years', 'terms', 'classes', 'sections', 'subjects',
    'class_subjects', 'grade_scales', 'achievements'
  ];
BEGIN
  FOREACH t IN ARRAY ref_tables
  LOOP
    EXECUTE format(
      'CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING (school_id = public.current_school_id() AND deleted_at IS NULL);',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY %I_admin_all ON public.%I FOR ALL TO authenticated USING (school_id = public.current_school_id() AND public.is_admin()) WITH CHECK (school_id = public.current_school_id() AND public.is_admin());',
      t, t
    );
  END LOOP;
END;
$$;

-- teacher_assignments
CREATE POLICY ta_select ON public.teacher_assignments FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR staff_id = public.current_staff_id()
      OR public.is_student_enrolled_in_section(section_id)
      OR public.is_parent_of_section(section_id)
    )
  );
CREATE POLICY ta_admin_all ON public.teacher_assignments FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- enrollments
CREATE POLICY enrollments_select ON public.enrollments FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.is_teacher_of(section_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant', 'counsellor')
    )
  );
CREATE POLICY enrollments_admin_all ON public.enrollments FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- timetables & periods
CREATE POLICY timetables_select ON public.timetables FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR public.is_teacher_of(section_id)
      OR public.is_student_enrolled_in_section(section_id)
      OR public.is_parent_of_section(section_id)
    )
  );
CREATE POLICY timetables_admin_all ON public.timetables FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

CREATE POLICY periods_select ON public.periods FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR staff_id = public.current_staff_id()
      OR public.is_teacher_of(section_id)
      OR public.is_student_enrolled_in_section(section_id)
      OR public.is_parent_of_section(section_id)
    )
  );
CREATE POLICY periods_admin_all ON public.periods FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- admissions (admin only; public insert happens via Turnstile-protected server route using service_role)
CREATE POLICY admissions_admin_all ON public.admissions FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- settings
CREATE POLICY settings_select ON public.settings FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL AND (is_public = true OR public.is_admin()));
CREATE POLICY settings_admin_all ON public.settings FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- files
CREATE POLICY files_select ON public.files FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      uploaded_by = public.current_profile_id()
      OR public.is_admin()
      OR (bucket_id = 'study-materials')
      OR (bucket_id = 'school-assets')
    )
  );
CREATE POLICY files_insert ON public.files FOR INSERT TO authenticated
  WITH CHECK (school_id = public.current_school_id() AND uploaded_by = public.current_profile_id());
CREATE POLICY files_admin_all ON public.files FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- attendance
CREATE POLICY attendance_select ON public.attendance FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.is_teacher_of(section_id)
      OR public.is_admin()
    )
  );
CREATE POLICY attendance_teacher_insert ON public.attendance FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND (public.is_teacher_of(section_id) OR public.is_admin())
  );
CREATE POLICY attendance_teacher_update ON public.attendance FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (public.is_teacher_of(section_id) OR public.is_admin())
  )
  WITH CHECK (
    school_id = public.current_school_id()
    AND (public.is_teacher_of(section_id) OR public.is_admin())
  );
CREATE POLICY attendance_admin_delete ON public.attendance FOR DELETE TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin());

-- leave_requests
CREATE POLICY leave_select ON public.leave_requests FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      requester_profile_id = public.current_profile_id()
      OR student_id = public.current_student_id()
      OR (student_id IS NOT NULL AND public.is_parent_of(student_id))
      OR (section_id IS NOT NULL AND public.is_class_teacher_of(section_id))
      OR public.is_admin()
    )
  );
CREATE POLICY leave_insert ON public.leave_requests FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND requester_profile_id = public.current_profile_id()
    AND (
      (student_id IS NOT NULL AND public.is_parent_of(student_id))
      OR (staff_id IS NOT NULL AND staff_id = public.current_staff_id())
      OR public.is_admin()
    )
  );
CREATE POLICY leave_review_update ON public.leave_requests FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR (student_id IS NOT NULL AND section_id IS NOT NULL AND public.is_class_teacher_of(section_id))
      OR (requester_profile_id = public.current_profile_id() AND status = 'pending')
    )
  )
  WITH CHECK (school_id = public.current_school_id());

-- assignments
CREATE POLICY assignments_select ON public.assignments FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR public.is_teacher_of(section_id)
      OR (status = 'published' AND (public.is_student_enrolled_in_section(section_id) OR public.is_parent_of_section(section_id)))
    )
  );
CREATE POLICY assignments_teacher_write ON public.assignments FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND (public.is_teacher_of(section_id) OR public.is_admin()))
  WITH CHECK (school_id = public.current_school_id() AND (public.is_teacher_of(section_id) OR public.is_admin()));

-- submissions
CREATE POLICY submissions_select ON public.submissions FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.assignments a
        WHERE a.id = submissions.assignment_id
          AND a.deleted_at IS NULL
          AND public.is_teacher_of(a.section_id)
      )
    )
  );
CREATE POLICY submissions_student_insert ON public.submissions FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND student_id = public.current_student_id()
    AND EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = submissions.assignment_id
        AND a.status = 'published'
        AND a.deleted_at IS NULL
        AND public.is_student_enrolled_in_section(a.section_id)
    )
  );
CREATE POLICY submissions_student_update ON public.submissions FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND student_id = public.current_student_id()
    AND status = 'submitted'
    AND deleted_at IS NULL
  )
  WITH CHECK (school_id = public.current_school_id() AND student_id = public.current_student_id());
CREATE POLICY submissions_teacher_grade ON public.submissions FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.assignments a
        WHERE a.id = submissions.assignment_id AND public.is_teacher_of(a.section_id)
      )
    )
  )
  WITH CHECK (school_id = public.current_school_id());

-- exams & exam_subjects
CREATE POLICY exams_select ON public.exams FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (is_published = true OR public.is_staff_role())
  );
CREATE POLICY exams_admin_all ON public.exams FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

CREATE POLICY exam_subjects_select ON public.exam_subjects FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY exam_subjects_admin_all ON public.exam_subjects FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- marks (teachers can read/write assigned sections while not locked; students/parents only when exam is published!)
CREATE POLICY marks_select ON public.marks FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR public.is_teacher_of(section_id)
      OR (
        (student_id = public.current_student_id() OR public.is_parent_of(student_id))
        AND EXISTS (
          SELECT 1
          FROM public.exam_subjects es
          JOIN public.exams ex ON ex.id = es.exam_id
          WHERE es.id = marks.exam_subject_id AND ex.is_published = true AND ex.deleted_at IS NULL
        )
      )
    )
  );
CREATE POLICY marks_teacher_insert ON public.marks FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND (public.is_admin() OR public.is_teacher_of(section_id))
  );
CREATE POLICY marks_teacher_update ON public.marks FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR (public.is_teacher_of(section_id) AND status <> 'locked')
    )
  )
  WITH CHECK (
    school_id = public.current_school_id()
    AND (public.is_admin() OR (public.is_teacher_of(section_id) AND status <> 'locked'))
  );

-- report_cards
CREATE POLICY report_cards_select ON public.report_cards FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR public.is_class_teacher_of(section_id)
      OR ((student_id = public.current_student_id() OR public.is_parent_of(student_id)) AND published_at IS NOT NULL)
    )
  );
CREATE POLICY report_cards_admin_all ON public.report_cards FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- Fees: fee_structures, fee_items, concessions, invoices, payments, receipts
CREATE POLICY fee_structures_select ON public.fee_structures FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY fee_structures_admin_acct ON public.fee_structures FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

CREATE POLICY fee_items_select ON public.fee_items FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY fee_items_admin_acct ON public.fee_items FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

CREATE POLICY concessions_select ON public.concessions FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant')
    )
  );
CREATE POLICY concessions_admin_acct ON public.concessions FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

CREATE POLICY invoices_select ON public.invoices FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant')
    )
  );
CREATE POLICY invoices_admin_acct ON public.invoices FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

CREATE POLICY payments_select ON public.payments FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant')
    )
  );
CREATE POLICY payments_admin_acct ON public.payments FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

CREATE POLICY receipts_select ON public.receipts FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'accountant')
    )
  );
CREATE POLICY receipts_admin_acct ON public.receipts FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'accountant'));

-- study_materials, student_remarks, lesson_plans, ptm_slots
CREATE POLICY study_materials_select ON public.study_materials FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY study_materials_teacher_write ON public.study_materials FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND (public.is_admin() OR public.is_teacher_of_class(class_id)))
  WITH CHECK (school_id = public.current_school_id() AND (public.is_admin() OR public.is_teacher_of_class(class_id)));

CREATE POLICY student_remarks_select ON public.student_remarks FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR public.is_teacher_of_student(student_id)
      OR (student_id = public.current_student_id() AND visible_to_student = true)
      OR (public.is_parent_of(student_id) AND visible_to_parent = true)
    )
  );
CREATE POLICY student_remarks_teacher_write ON public.student_remarks FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND (public.is_admin() OR public.is_teacher_of_student(student_id)))
  WITH CHECK (school_id = public.current_school_id() AND (public.is_admin() OR public.is_teacher_of_student(student_id)));

CREATE POLICY lesson_plans_select ON public.lesson_plans FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY lesson_plans_teacher_write ON public.lesson_plans FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND (public.is_admin() OR teacher_id = public.current_staff_id()))
  WITH CHECK (school_id = public.current_school_id() AND (public.is_admin() OR teacher_id = public.current_staff_id()));

CREATE POLICY ptm_slots_select ON public.ptm_slots FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR teacher_id = public.current_staff_id()
      OR status = 'available'
      OR booked_by_guardian_id = public.current_guardian_id()
    )
  );
CREATE POLICY ptm_slots_teacher_write ON public.ptm_slots FOR INSERT TO authenticated
  WITH CHECK (school_id = public.current_school_id() AND (public.is_admin() OR teacher_id = public.current_staff_id()));
CREATE POLICY ptm_slots_update ON public.ptm_slots FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR teacher_id = public.current_staff_id()
      OR (status = 'available' AND public.current_app_role() = 'parent')
      OR booked_by_guardian_id = public.current_guardian_id()
    )
  )
  WITH CHECK (school_id = public.current_school_id());

-- notices & notice_targets
CREATE POLICY notices_select ON public.notices FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR NOT EXISTS (SELECT 1 FROM public.notice_targets nt WHERE nt.notice_id = notices.id AND nt.deleted_at IS NULL)
      OR EXISTS (
        SELECT 1 FROM public.notice_targets nt
        WHERE nt.notice_id = notices.id
          AND nt.deleted_at IS NULL
          AND (nt.target_role IS NULL OR nt.target_role = public.current_app_role())
          AND (nt.section_id IS NULL OR public.is_student_enrolled_in_section(nt.section_id) OR public.is_parent_of_section(nt.section_id) OR public.is_teacher_of(nt.section_id))
      )
    )
  );
CREATE POLICY notices_admin_all ON public.notices FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

CREATE POLICY notice_targets_select ON public.notice_targets FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY notice_targets_admin_all ON public.notice_targets FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- events & event_signups
CREATE POLICY events_select ON public.events FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY events_admin_all ON public.events FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

CREATE POLICY event_signups_select ON public.event_signups FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      profile_id = public.current_profile_id()
      OR (student_id IS NOT NULL AND public.is_parent_of(student_id))
      OR public.is_admin()
    )
  );
CREATE POLICY event_signups_self_write ON public.event_signups FOR INSERT TO authenticated
  WITH CHECK (school_id = public.current_school_id() AND profile_id = public.current_profile_id());
CREATE POLICY event_signups_self_update ON public.event_signups FOR UPDATE TO authenticated
  USING (school_id = public.current_school_id() AND (profile_id = public.current_profile_id() OR public.is_admin()))
  WITH CHECK (school_id = public.current_school_id());

-- threads & messages (participants + admin moderation only)
CREATE POLICY threads_select ON public.threads FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.current_profile_id() = ANY(participant_profile_ids)
      OR public.is_admin()
    )
  );
CREATE POLICY threads_insert ON public.threads FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND public.current_profile_id() = ANY(participant_profile_ids)
  );
CREATE POLICY threads_admin_update ON public.threads FOR UPDATE TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.threads th
        WHERE th.id = messages.thread_id
          AND th.deleted_at IS NULL
          AND public.current_profile_id() = ANY(th.participant_profile_ids)
      )
    )
  );
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND sender_profile_id = public.current_profile_id()
    AND EXISTS (
      SELECT 1 FROM public.threads th
      WHERE th.id = messages.thread_id
        AND th.is_locked = false
        AND th.deleted_at IS NULL
        AND public.current_profile_id() = ANY(th.participant_profile_ids)
    )
  );

-- notifications & push_subscriptions
CREATE POLICY notifications_select ON public.notifications FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND recipient_profile_id = public.current_profile_id() AND deleted_at IS NULL);
CREATE POLICY notifications_update ON public.notifications FOR UPDATE TO authenticated
  USING (school_id = public.current_school_id() AND recipient_profile_id = public.current_profile_id() AND deleted_at IS NULL)
  WITH CHECK (school_id = public.current_school_id() AND recipient_profile_id = public.current_profile_id());

CREATE POLICY push_subs_self ON public.push_subscriptions FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND profile_id = public.current_profile_id())
  WITH CHECK (school_id = public.current_school_id() AND profile_id = public.current_profile_id());

-- library_books & library_issues
CREATE POLICY library_books_select ON public.library_books FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY library_books_write ON public.library_books FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'librarian'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'librarian'));

CREATE POLICY library_issues_select ON public.library_issues FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      borrower_profile_id = public.current_profile_id()
      OR public.current_app_role() IN ('super_admin', 'admin', 'librarian')
      OR EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.profile_id = library_issues.borrower_profile_id AND public.is_parent_of(s.id)
      )
    )
  );
CREATE POLICY library_issues_write ON public.library_issues FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'librarian'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'librarian'));

-- transport_routes, transport_stops, transport_assignments
CREATE POLICY transport_routes_select ON public.transport_routes FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY transport_routes_write ON public.transport_routes FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'));

CREATE POLICY transport_stops_select ON public.transport_stops FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND deleted_at IS NULL);
CREATE POLICY transport_stops_write ON public.transport_stops FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'));

CREATE POLICY transport_assign_select ON public.transport_assignments FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.current_app_role() IN ('super_admin', 'admin', 'transport_manager')
    )
  );
CREATE POLICY transport_assign_write ON public.transport_assignments FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'))
  WITH CHECK (school_id = public.current_school_id() AND public.current_app_role() IN ('super_admin', 'admin', 'transport_manager'));

-- user_badges
CREATE POLICY user_badges_select ON public.user_badges FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      profile_id = public.current_profile_id()
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.profile_id = user_badges.profile_id
          AND (public.is_parent_of(s.id) OR public.is_teacher_of_student(s.id))
      )
    )
  );
CREATE POLICY user_badges_admin_write ON public.user_badges FOR ALL TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin())
  WITH CHECK (school_id = public.current_school_id() AND public.is_admin());

-- wellbeing_checkins (ULTRA-PRIVATE: submitting student + counsellor ONLY; parents/teachers/admin denied by default!)
CREATE POLICY wellbeing_select ON public.wellbeing_checkins FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.current_app_role() = 'counsellor'
    )
  );
CREATE POLICY wellbeing_student_insert ON public.wellbeing_checkins FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND student_id = public.current_student_id()
  );

-- counsellor_requests (ULTRA-PRIVATE: submitting student + counsellor + designated admin ONLY; teachers & parents denied)
CREATE POLICY counsellor_select ON public.counsellor_requests FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.current_app_role() IN ('counsellor', 'super_admin', 'admin')
    )
  );
CREATE POLICY counsellor_student_insert ON public.counsellor_requests FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND student_id = public.current_student_id()
  );
CREATE POLICY counsellor_staff_update ON public.counsellor_requests FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND public.current_app_role() IN ('counsellor', 'super_admin', 'admin')
  )
  WITH CHECK (school_id = public.current_school_id());

-- consents
CREATE POLICY consents_select ON public.consents FOR SELECT TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (
      student_id = public.current_student_id()
      OR public.is_parent_of(student_id)
      OR public.is_admin()
    )
  );
CREATE POLICY consents_parent_write ON public.consents FOR INSERT TO authenticated
  WITH CHECK (
    school_id = public.current_school_id()
    AND (public.is_parent_of(student_id) OR public.is_admin())
  );
CREATE POLICY consents_parent_update ON public.consents FOR UPDATE TO authenticated
  USING (
    school_id = public.current_school_id()
    AND deleted_at IS NULL
    AND (public.is_parent_of(student_id) OR public.is_admin())
  )
  WITH CHECK (school_id = public.current_school_id());

-- audit_logs (Admin read-only within school; append-only enforced by trigger)
CREATE POLICY audit_logs_admin_select ON public.audit_logs FOR SELECT TO authenticated
  USING (school_id = public.current_school_id() AND public.is_admin());

-- ============================================================================
-- 6. PRIVATE STORAGE BUCKETS & PER-PATH RLS POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('student-docs', 'student-docs', false, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']),
  ('homework-submissions', 'homework-submissions', false, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']),
  ('study-materials', 'study-materials', false, 10485760, ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']),
  ('school-assets', 'school-assets', false, 2097152, ARRAY['image/webp', 'image/png', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Path format: <school_id>/<entity_id>/<filename>
CREATE POLICY storage_student_docs_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'student-docs'
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND (
      public.is_admin()
      OR (storage.foldername(name))[2] = public.current_student_id()::text
      OR (
        (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_parent_of(((storage.foldername(name))[2])::uuid)
      )
    )
  );

CREATE POLICY storage_homework_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'homework-submissions'
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND (
      public.is_admin()
      OR (storage.foldername(name))[2] = public.current_student_id()::text
      OR (
        (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND (
          public.is_parent_of(((storage.foldername(name))[2])::uuid)
          OR public.is_teacher_of_student(((storage.foldername(name))[2])::uuid)
        )
      )
    )
  );

CREATE POLICY storage_homework_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'homework-submissions'
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND (
      (storage.foldername(name))[2] = public.current_student_id()::text
      OR public.is_admin()
    )
  );

CREATE POLICY storage_study_materials_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('study-materials', 'school-assets')
    AND (storage.foldername(name))[1] = public.current_school_id()::text
  );

CREATE POLICY storage_staff_materials_write ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'study-materials'
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND public.is_staff_role()
  );

CREATE POLICY storage_admin_assets_write ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id IN ('student-docs', 'school-assets')
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('student-docs', 'school-assets')
    AND (storage.foldername(name))[1] = public.current_school_id()::text
    AND public.is_admin()
  );

-- Opt-in class effort leaderboard RPC (never exposes non-opted-in students or bottom ranks)
CREATE OR REPLACE FUNCTION public.get_opt_in_class_leaderboard(p_section_id uuid)
RETURNS TABLE (
  rank_position bigint,
  profile_id uuid,
  display_name text,
  xp_points integer,
  current_streak integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT (
    public.is_admin()
    OR public.is_teacher_of(p_section_id)
    OR public.is_student_enrolled_in_section(p_section_id)
  ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT
    row_number() OVER (ORDER BY p.xp_points DESC, p.current_streak DESC) AS rank_position,
    p.id AS profile_id,
    split_part(p.full_name, ' ', 1) AS display_name,
    p.xp_points,
    p.current_streak
  FROM public.profiles p
  JOIN public.students s ON s.profile_id = p.id AND s.deleted_at IS NULL
  JOIN public.enrollments e ON e.student_id = s.id AND e.deleted_at IS NULL AND e.status = 'active'
  WHERE e.section_id = p_section_id
    AND p.school_id = public.current_school_id()
    AND p.deleted_at IS NULL
    AND p.leaderboard_opt_in = true
  ORDER BY p.xp_points DESC, p.current_streak DESC
  LIMIT 15;
END;
$$;
GRANT EXECUTE ON FUNCTION public.get_opt_in_class_leaderboard(uuid) TO authenticated;
