-- ============================================================================
-- Migration 0004: Notices, Events, Messaging, Library, Transport, Gamification,
-- Wellbeing, Consents & Immutable Audit Logs
-- ============================================================================

-- 40. Notices
CREATE TABLE public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  body text NOT NULL,
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'academic', 'exam', 'fee', 'event', 'holiday', 'urgent', 'career')),
  is_pinned boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NULL,
  reaction_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 41. Notice Targets
CREATE TABLE public.notice_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  notice_id uuid NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  target_role public.app_role NULL,
  class_id uuid NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  section_id uuid NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 42. Events / Clubs / Holidays / Competitions
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_type text NOT NULL DEFAULT 'school' CHECK (event_type IN ('school', 'club', 'competition', 'holiday', 'ptm', 'scholarship')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  location text NULL,
  max_participants integer NULL CHECK (max_participants IS NULL OR max_participants > 0),
  registration_deadline timestamptz NULL,
  is_club boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT chk_event_dates CHECK (ends_at >= starts_at)
);

-- 43. Event Signups
CREATE TABLE public.event_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id uuid NULL REFERENCES public.students(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'waitlisted', 'cancelled')),
  attended boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_event_profile UNIQUE (school_id, event_id, profile_id)
);

-- 44. Threads (Moderated messaging & student Q&A doubts)
CREATE TABLE public.threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  thread_type public.thread_type NOT NULL,
  subject text NOT NULL,
  section_id uuid NULL REFERENCES public.sections(id) ON DELETE SET NULL,
  student_id uuid NULL REFERENCES public.students(id) ON DELETE CASCADE,
  participant_profile_ids uuid[] NOT NULL DEFAULT '{}',
  is_locked boolean NOT NULL DEFAULT false,
  moderation_status text NOT NULL DEFAULT 'clean' CHECK (moderation_status IN ('clean', 'flagged', 'reviewed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 45. Messages
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  thread_id uuid NOT NULL REFERENCES public.threads(id) ON DELETE CASCADE,
  sender_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) >= 1 AND char_length(body) <= 4000),
  attachment_file_id uuid NULL REFERENCES public.files(id) ON DELETE SET NULL,
  is_moderated_hidden boolean NOT NULL DEFAULT false,
  reported_at timestamptz NULL,
  reported_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 46. Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  recipient_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  channel public.notification_channel NOT NULL DEFAULT 'in_app',
  category text NOT NULL DEFAULT 'general',
  action_url text NULL,
  read_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 47. Push Subscriptions (Web Push VAPID)
CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth_secret text NOT NULL,
  user_agent text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_push_endpoint UNIQUE (school_id, endpoint)
);

-- 48. Library Books
CREATE TABLE public.library_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  isbn text NULL,
  title text NOT NULL,
  author text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  shelf_code text NULL,
  total_copies smallint NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
  available_copies smallint NOT NULL DEFAULT 1 CHECK (available_copies >= 0 AND available_copies <= total_copies),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 49. Library Issues
CREATE TABLE public.library_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.library_books(id) ON DELETE RESTRICT,
  borrower_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  issued_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  returned_at timestamptz NULL,
  fine_paise bigint NOT NULL DEFAULT 0 CHECK (fine_paise >= 0),
  fine_paid boolean NOT NULL DEFAULT false,
  status public.library_issue_status NOT NULL DEFAULT 'issued',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 50. Transport Routes
CREATE TABLE public.transport_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  route_code text NOT NULL,
  name text NOT NULL,
  vehicle_no text NOT NULL,
  driver_name text NOT NULL,
  driver_phone_enc text NULL,
  capacity smallint NOT NULL DEFAULT 40 CHECK (capacity > 0),
  status_note text NOT NULL DEFAULT 'On Schedule',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_transport_route_code UNIQUE (school_id, route_code)
);

-- 51. Transport Stops
CREATE TABLE public.transport_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  route_id uuid NOT NULL REFERENCES public.transport_routes(id) ON DELETE CASCADE,
  stop_order smallint NOT NULL CHECK (stop_order > 0),
  stop_name text NOT NULL,
  morning_eta time NOT NULL,
  afternoon_eta time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_route_stop_order UNIQUE (school_id, route_id, stop_order)
);

-- 52. Transport Assignments
CREATE TABLE public.transport_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  route_id uuid NOT NULL REFERENCES public.transport_routes(id) ON DELETE RESTRICT,
  stop_id uuid NOT NULL REFERENCES public.transport_stops(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_student_transport_ay UNIQUE (school_id, academic_year_id, student_id)
);

-- 53. Achievements (Badges catalog)
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL DEFAULT 'award',
  xp_reward integer NOT NULL DEFAULT 50 CHECK (xp_reward >= 0),
  category text NOT NULL DEFAULT 'streak' CHECK (category IN ('streak', 'homework', 'improvement', 'community')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_achievement_code UNIQUE (school_id, code)
);

-- 54. User Badges
CREATE TABLE public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  context_note text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL,
  CONSTRAINT uq_user_badge UNIQUE (school_id, profile_id, achievement_id)
);

-- 55. Wellbeing Check-ins (Strictly Private: Student + Counsellor only)
CREATE TABLE public.wellbeing_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mood_score smallint NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
  mood_tag text NULL,
  note_enc text NULL,
  is_anonymous boolean NOT NULL DEFAULT false,
  checkin_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 56. Counsellor Requests (Strictly Private: Student + Counsellor/Designated Admin)
CREATE TABLE public.counsellor_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  urgency public.counsellor_urgency NOT NULL DEFAULT 'normal',
  topic text NOT NULL,
  preferred_slot text NULL,
  message_enc text NULL,
  status public.counsellor_status NOT NULL DEFAULT 'open',
  assigned_counsellor_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  counsellor_notes_enc text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 57. Consents (DPDP / COPPA / GDPR verifiable parental & student consent)
CREATE TABLE public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guardian_id uuid NULL REFERENCES public.guardians(id) ON DELETE SET NULL,
  consent_type public.consent_type NOT NULL,
  reference_id uuid NULL,
  granted boolean NOT NULL DEFAULT false,
  granted_at timestamptz NULL,
  ip_hash text NULL,
  revoked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);

-- 58. Audit Logs (Append-only, hash-chained)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  actor_profile_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text NULL,
  action public.audit_action NOT NULL,
  table_name text NOT NULL,
  record_id uuid NULL,
  old_data jsonb NULL,
  new_data jsonb NULL,
  ip_hash text NULL,
  prev_hash text NOT NULL DEFAULT 'GENESIS',
  entry_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  created_by uuid NULL
);
