-- ============================================================================
-- Migration 0005: Indexes, Triggers, Safe Views, Dashboard & Retention RPCs
-- ============================================================================

-- 1. Clash-prevention & uniqueness partial indexes
CREATE UNIQUE INDEX uq_periods_section_slot
  ON public.periods (school_id, timetable_id, day_of_week, period_no)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX uq_periods_teacher_slot
  ON public.periods (school_id, academic_year_id, day_of_week, period_no, staff_id)
  WHERE deleted_at IS NULL AND staff_id IS NOT NULL;

CREATE UNIQUE INDEX uq_periods_room_slot
  ON public.periods (school_id, academic_year_id, day_of_week, period_no, room_code)
  WHERE deleted_at IS NULL AND room_code IS NOT NULL AND is_break = false;

CREATE UNIQUE INDEX uq_attendance_daily
  ON public.attendance (school_id, student_id, attendance_date)
  WHERE period_id IS NULL AND deleted_at IS NULL;

CREATE UNIQUE INDEX uq_attendance_period
  ON public.attendance (school_id, student_id, attendance_date, period_id)
  WHERE period_id IS NOT NULL AND deleted_at IS NULL;

CREATE UNIQUE INDEX uq_attendance_client_temp
  ON public.attendance (school_id, client_temp_id)
  WHERE client_temp_id IS NOT NULL;

CREATE UNIQUE INDEX uq_teacher_assignment_active
  ON public.teacher_assignments (school_id, academic_year_id, section_id, coalesce(subject_id, '00000000-0000-0000-0000-000000000000'::uuid), staff_id)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX uq_ay_single_current
  ON public.academic_years (school_id)
  WHERE is_current = true AND deleted_at IS NULL;

-- 2. Performance & RLS-predicate indexes
CREATE INDEX idx_profiles_school_role ON public.profiles (school_id, role) WHERE deleted_at IS NULL;
CREATE INDEX idx_profiles_user_id ON public.profiles (user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_staff_school_profile ON public.staff (school_id, profile_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_students_school_profile ON public.students (school_id, profile_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_guardians_school_profile ON public.guardians (school_id, profile_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_sg_guardian_student ON public.student_guardians (guardian_id, student_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_sg_student_guardian ON public.student_guardians (student_id, guardian_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_enrollments_student ON public.enrollments (student_id, academic_year_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_enrollments_section ON public.enrollments (section_id, academic_year_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_ta_staff_section ON public.teacher_assignments (staff_id, section_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_ta_section ON public.teacher_assignments (section_id, academic_year_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_attendance_student_date ON public.attendance (student_id, attendance_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_attendance_section_date ON public.attendance (section_id, attendance_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_assignments_section_due ON public.assignments (section_id, due_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_submissions_student ON public.submissions (student_id, assignment_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_marks_student ON public.marks (student_id, exam_subject_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_marks_section ON public.marks (section_id, exam_subject_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_invoices_student_status ON public.invoices (student_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_payments_invoice ON public.payments (invoice_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_notices_school_pub ON public.notices (school_id, published_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_notifications_recipient ON public.notifications (recipient_profile_id, read_at, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_messages_thread ON public.messages (thread_id, created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_wellbeing_student_date ON public.wellbeing_checkins (student_id, checkin_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_audit_school_created ON public.audit_logs (school_id, created_at DESC);
CREATE INDEX idx_audit_table_record ON public.audit_logs (table_name, record_id);

-- 3. Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename <> 'audit_logs'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON public.%I;', r.tablename);
    EXECUTE format(
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();',
      r.tablename
    );
  END LOOP;
END;
$$;

-- 4. Redact encrypted fields before writing audit JSONB snapshots
CREATE OR REPLACE FUNCTION public.fn_redact_sensitive_jsonb(p_row jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_key text;
  v_out jsonb := p_row;
BEGIN
  IF p_row IS NULL THEN
    RETURN NULL;
  END IF;
  FOR v_key IN SELECT jsonb_object_keys(p_row)
  LOOP
    IF v_key LIKE '%\_enc' ESCAPE '\' THEN
      v_out := jsonb_set(v_out, ARRAY[v_key], to_jsonb('[ENCRYPTED]'::text));
    END IF;
  END LOOP;
  RETURN v_out;
END;
$$;

-- 5. Tamper-evident hash-chained audit logging trigger
CREATE OR REPLACE FUNCTION public.fn_audit_log_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school_id uuid;
  v_record_id uuid;
  v_old jsonb;
  v_new jsonb;
  v_actor_profile_id uuid;
  v_actor_role text;
  v_prev_hash text;
  v_entry_hash text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_school_id := OLD.school_id;
    v_record_id := OLD.id;
    v_old := public.fn_redact_sensitive_jsonb(to_jsonb(OLD));
    v_new := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    v_school_id := NEW.school_id;
    v_record_id := NEW.id;
    v_old := NULL;
    v_new := public.fn_redact_sensitive_jsonb(to_jsonb(NEW));
  ELSE
    v_school_id := NEW.school_id;
    v_record_id := NEW.id;
    v_old := public.fn_redact_sensitive_jsonb(to_jsonb(OLD));
    v_new := public.fn_redact_sensitive_jsonb(to_jsonb(NEW));
  END IF;

  SELECT p.id, p.role::text
    INTO v_actor_profile_id, v_actor_role
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1;

  PERFORM pg_advisory_xact_lock(hashtext('audit_chain_' || v_school_id::text));

  SELECT al.entry_hash
    INTO v_prev_hash
  FROM public.audit_logs al
  WHERE al.school_id = v_school_id
  ORDER BY al.created_at DESC, al.id DESC
  LIMIT 1;

  v_prev_hash := coalesce(v_prev_hash, 'GENESIS');
  v_entry_hash := encode(
    extensions.digest(
      convert_to(
        concat_ws('|', v_prev_hash, v_school_id::text, TG_OP, TG_TABLE_NAME, v_record_id::text, clock_timestamp()::text, coalesce(v_new::text, '')),
        'UTF8'
      ),
      'sha256'
    ),
    'hex'
  );

  INSERT INTO public.audit_logs (
    school_id, actor_profile_id, actor_role, action, table_name, record_id,
    old_data, new_data, prev_hash, entry_hash, created_by
  )
  VALUES (
    v_school_id,
    v_actor_profile_id,
    coalesce(v_actor_role, current_user),
    TG_OP::public.audit_action,
    TG_TABLE_NAME,
    v_record_id,
    v_old,
    v_new,
    v_prev_hash,
    v_entry_hash,
    auth.uid()
  );

  RETURN coalesce(NEW, OLD);
END;
$$;

DO $$
DECLARE
  t text;
  audited_tables text[] := ARRAY[
    'profiles', 'staff', 'students', 'guardians', 'student_guardians',
    'admissions', 'enrollments', 'marks', 'report_cards',
    'invoices', 'payments', 'receipts', 'concessions',
    'consents', 'counsellor_requests', 'settings'
  ];
BEGIN
  FOREACH t IN ARRAY audited_tables
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_log ON public.%I;', t);
    EXECUTE format(
      'CREATE TRIGGER trg_audit_log AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log_write();',
      t
    );
  END LOOP;
END;
$$;

-- 6. Make audit_logs strictly append-only (no UPDATE or DELETE)
CREATE OR REPLACE FUNCTION public.fn_audit_logs_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION public.fn_audit_logs_immutable();

-- 6b. Prevent locked marks edits by non-admins even in direct SQL
CREATE OR REPLACE FUNCTION public.fn_prevent_locked_marks_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.status = 'locked' AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Locked marks cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_locked_marks_edit ON public.marks;
CREATE TRIGGER trg_prevent_locked_marks_edit
  BEFORE UPDATE ON public.marks
  FOR EACH ROW EXECUTE FUNCTION public.fn_prevent_locked_marks_edit();

-- 7. Keep invoices.paid_paise and status synchronized on captured/refunded payments
CREATE OR REPLACE FUNCTION public.fn_sync_invoice_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_paid bigint;
  v_total bigint;
  v_new_status public.invoice_status;
BEGIN
  SELECT coalesce(sum(p.amount_paise), 0)
    INTO v_paid
  FROM public.payments p
  WHERE p.invoice_id = NEW.invoice_id
    AND p.status = 'captured'
    AND p.deleted_at IS NULL;

  SELECT i.total_paise
    INTO v_total
  FROM public.invoices i
  WHERE i.id = NEW.invoice_id;

  IF v_paid >= v_total THEN
    v_new_status := 'paid';
  ELSIF v_paid > 0 THEN
    v_new_status := 'partial';
  ELSE
    v_new_status := 'pending';
  END IF;

  UPDATE public.invoices
  SET paid_paise = v_paid,
      status = CASE WHEN status = 'void' THEN 'void' ELSE v_new_status END
  WHERE id = NEW.invoice_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_invoice_payment ON public.payments;
CREATE TRIGGER trg_sync_invoice_payment
  AFTER INSERT OR UPDATE OF status, amount_paise ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.fn_sync_invoice_on_payment();

-- 8. Protect immutable profile columns from client self-escalation
CREATE OR REPLACE FUNCTION public.fn_protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Allow postgres / service_role / migrations
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Non-admins cannot mutate role, school_id, user_id, xp_points, streaks, or is_active
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid()
      AND p.role IN ('super_admin', 'admin')
      AND p.school_id = OLD.school_id
      AND p.deleted_at IS NULL
  ) THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.xp_points IS DISTINCT FROM OLD.xp_points
       OR NEW.current_streak IS DISTINCT FROM OLD.current_streak
       OR NEW.best_streak IS DISTINCT FROM OLD.best_streak
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Forbidden profile privilege or gamification field modification';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.fn_protect_profile_columns();

-- 9. Safe Public / Directory Views (SECURITY INVOKER so caller RLS always applies!)
CREATE OR REPLACE VIEW public.students_directory_v
WITH (security_invoker = true) AS
SELECT
  s.id,
  s.school_id,
  s.admission_no,
  s.first_name,
  s.last_name,
  s.status,
  e.class_id,
  e.section_id,
  e.roll_no,
  e.academic_year_id
FROM public.students s
LEFT JOIN public.enrollments e
  ON e.student_id = s.id
 AND e.deleted_at IS NULL
 AND e.status = 'active'
WHERE s.deleted_at IS NULL;

CREATE OR REPLACE VIEW public.staff_directory_v
WITH (security_invoker = true) AS
SELECT
  st.id,
  st.school_id,
  st.profile_id,
  p.full_name,
  st.employee_code,
  st.designation,
  st.department,
  st.is_active
FROM public.staff st
JOIN public.profiles p ON p.id = st.profile_id
WHERE st.deleted_at IS NULL AND p.deleted_at IS NULL;

CREATE OR REPLACE VIEW public.opt_in_effort_leaderboard_v
WITH (security_invoker = true) AS
SELECT
  p.school_id,
  e.section_id,
  p.id AS profile_id,
  p.full_name,
  p.xp_points,
  p.current_streak
FROM public.profiles p
JOIN public.students s ON s.profile_id = p.id AND s.deleted_at IS NULL
JOIN public.enrollments e ON e.student_id = s.id AND e.deleted_at IS NULL AND e.status = 'active'
WHERE p.deleted_at IS NULL
  AND p.role = 'student'
  AND p.leaderboard_opt_in = true
ORDER BY p.xp_points DESC, p.current_streak DESC;

-- 10. Dashboard Summary & Retention Functions
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_summary(p_school_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_students bigint;
  v_staff bigint;
  v_present_today bigint;
  v_marked_today bigint;
  v_fees_collected bigint;
  v_fees_pending bigint;
BEGIN
  SELECT count(*) INTO v_students
  FROM public.students WHERE school_id = p_school_id AND status = 'active' AND deleted_at IS NULL;

  SELECT count(*) INTO v_staff
  FROM public.staff WHERE school_id = p_school_id AND is_active = true AND deleted_at IS NULL;

  SELECT
    count(*) FILTER (WHERE status IN ('present', 'late')),
    count(*)
  INTO v_present_today, v_marked_today
  FROM public.attendance
  WHERE school_id = p_school_id
    AND attendance_date = CURRENT_DATE
    AND period_id IS NULL
    AND deleted_at IS NULL;

  SELECT
    coalesce(sum(paid_paise), 0),
    coalesce(sum(GREATEST(0, total_paise - paid_paise)), 0)
  INTO v_fees_collected, v_fees_pending
  FROM public.invoices
  WHERE school_id = p_school_id AND status <> 'void' AND deleted_at IS NULL;

  RETURN jsonb_build_object(
    'total_students', v_students,
    'total_staff', v_staff,
    'present_today', v_present_today,
    'marked_today', v_marked_today,
    'attendance_pct_today', CASE WHEN v_marked_today > 0 THEN round((v_present_today::numeric / v_marked_today) * 100, 1) ELSE 0 END,
    'fees_collected_paise', v_fees_collected,
    'fees_pending_paise', v_fees_pending
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.purge_expired_retention(p_school_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_notif_deleted integer := 0;
BEGIN
  IF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Only service_role may execute retention purge';
  END IF;

  DELETE FROM public.notifications
  WHERE school_id = p_school_id
    AND (
      (read_at IS NOT NULL AND read_at < now() - interval '60 days')
      OR (read_at IS NULL AND created_at < now() - interval '180 days')
    );
  GET DIAGNOSTICS v_notif_deleted = ROW_COUNT;

  RETURN jsonb_build_object('notifications_purged', v_notif_deleted);
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_retention(uuid) FROM PUBLIC, anon, authenticated;
