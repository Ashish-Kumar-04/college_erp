-- ============================================================================
-- Migration 0001: Extensions & Domain Enums
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- Roles (stored in profiles + synced to JWT app_metadata)
CREATE TYPE public.app_role AS ENUM (
  'super_admin',
  'admin',
  'class_teacher',
  'teacher',
  'accountant',
  'librarian',
  'transport_manager',
  'counsellor',
  'student',
  'parent'
);

CREATE TYPE public.gender_type AS ENUM (
  'female',
  'male',
  'non_binary',
  'prefer_not_to_say'
);

CREATE TYPE public.enrollment_status AS ENUM (
  'active',
  'promoted',
  'transferred',
  'graduated',
  'withdrawn'
);

CREATE TYPE public.admission_status AS ENUM (
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'waitlisted'
);

CREATE TYPE public.attendance_status AS ENUM (
  'present',
  'absent',
  'late',
  'excused'
);

CREATE TYPE public.leave_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'cancelled'
);

CREATE TYPE public.assignment_status AS ENUM (
  'draft',
  'published',
  'closed'
);

CREATE TYPE public.submission_status AS ENUM (
  'submitted',
  'graded',
  'returned'
);

CREATE TYPE public.marks_status AS ENUM (
  'draft',
  'submitted',
  'locked'
);

CREATE TYPE public.concession_type AS ENUM (
  'percent',
  'fixed'
);

CREATE TYPE public.invoice_status AS ENUM (
  'pending',
  'partial',
  'paid',
  'overdue',
  'void'
);

CREATE TYPE public.payment_provider AS ENUM (
  'razorpay',
  'stripe',
  'offline_cash',
  'offline_cheque',
  'offline_upi'
);

CREATE TYPE public.payment_status AS ENUM (
  'initiated',
  'captured',
  'failed',
  'refunded'
);

CREATE TYPE public.material_type AS ENUM (
  'notes',
  'video_link',
  'prev_paper',
  'syllabus'
);

CREATE TYPE public.library_issue_status AS ENUM (
  'issued',
  'returned',
  'overdue',
  'lost'
);

CREATE TYPE public.thread_type AS ENUM (
  'parent_teacher',
  'student_doubt',
  'counsellor_escalation'
);

CREATE TYPE public.notification_channel AS ENUM (
  'in_app',
  'push',
  'email'
);

CREATE TYPE public.consent_type AS ENUM (
  'dpdp_account',
  'field_trip',
  'photo_media',
  'ai_helper'
);

CREATE TYPE public.audit_action AS ENUM (
  'INSERT',
  'UPDATE',
  'DELETE',
  'READ_SENSITIVE',
  'AUTH',
  'EXPORT'
);

CREATE TYPE public.counsellor_urgency AS ENUM (
  'normal',
  'soon',
  'urgent'
);

CREATE TYPE public.counsellor_status AS ENUM (
  'open',
  'scheduled',
  'resolved'
);

CREATE TYPE public.remark_category AS ENUM (
  'praise',
  'effort',
  'conduct',
  'improvement'
);

CREATE TYPE public.lesson_status AS ENUM (
  'planned',
  'in_progress',
  'completed'
);

CREATE TYPE public.ptm_status AS ENUM (
  'available',
  'booked',
  'cancelled'
);
