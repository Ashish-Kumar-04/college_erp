# SchoolOS — Product Requirements Document (PRD), Roles & User Flows

## 1. Product Vision & Goals
**SchoolOS** is a mobile-first, installable PWA K-12 School ERP built around a **"Zero Data Leak"** security posture for children's data and a **modern consumer-app UX** for students.
- **4 Core Role Panels:** Admin (`/admin`), Teacher (`/teacher`), Student (`/student`), Parent (`/parent`), plus specialized operational scopes (`accountant`, `librarian`, `transport_manager`, `counsellor`, `super_admin`).
- **Gen Z Student Principle:** Feels like Spotify/Duolingo/Linear—OLED dark mode default, bento-grid home, thumb-zone navigation, haptic micro-interactions, healthy opt-in gamification, and private wellbeing support.
- **Offline-Resilient Core:** Students can view cached timetables & digital ID cards offline; teachers can mark daily attendance offline and auto-sync when connectivity returns.

---

## 2. Role & Permission Matrix

Role source of truth: `profiles.role` + `school_id` synced into Supabase Auth JWT `app_metadata` claims via Postgres Auth Hook. **Client-supplied role or user/student IDs are never trusted.**

| Role | Scope & Access Boundary | MFA Policy | Key Capabilities |
| :--- | :--- | :--- | :--- |
| `super_admin` | Platform / multi-school bootstrap (`school_id` scoped by default, cross-school admin ops in v2) | **Required (TOTP)** | School provisioning, global feature flags, audit log oversight |
| `admin` | Whole `school_id` (Principal / Office Admin) | **Required (TOTP)** | Setup academics, admit/approve students, manage staff, timetable builder, fees, exams/publish results, notices, reports, settings, audit logs |
| `class_teacher` | Assigned `class_sections` (homeroom) + assigned `class_subjects` | **Required (TOTP)** | All `teacher` capabilities + daily homeroom attendance, leave approval for class students, PTM slots, class report-card remarks |
| `teacher` | Assigned `class_subjects` / `periods` only | **Required (TOTP)** | Period attendance, homework & grading, marks entry (draft -> submit), syllabus tracker, study materials, positive remarks, Q&A doubts, moderated parent/student chat |
| `accountant` | Finance module for `school_id` | **Required (TOTP)** | Fee structures, concessions, invoices, offline/online payment recording, receipts, defaulter list, reminders |
| `librarian` | Library module for `school_id` | **Optional / Recommended** | Book catalog, barcode/ISBN lookup, issue/return, overdue fine calculation |
| `transport_manager` | Transport module for `school_id` | **Optional / Recommended** | Routes, stops, vehicles, student route assignments, ETA status broadcasts |
| `student` | **Self only** (`student_id = auth_student_id()`) | Optional | Bento home, timetable, attendance heatmap, homework photo/PDF upload, marks/charts, study library, opt-in leaderboards, badges/streaks, clubs, Q&A, private wellbeing check-in, digital QR ID, privacy portal |
| `parent` | **Linked children only** (`is_parent_of(student_id)`) | Optional (Verified email/OTP) | Child switcher, per-child attendance/marks/homework/remarks/timetable, fee payment + receipts, PTM booking, leave requests, trip/photo consents, moderated teacher chat, alerts + weekly digest |

*(Note: Wellbeing check-ins and counsellor requests are strictly accessible only to the submitting student and authorized school counsellor/designated `admin`, never exposed to general teachers, parents, or classmates unless critical safety escalation is triggered offline by school policy.)*

---

## 3. User Stories by Panel

### A. Admin Panel (`/admin`)
1. **Academic Setup:** As an Admin, I can create academic years, terms, classes, sections, subjects, and map teachers to class-subjects so timetables and marksheets reflect exact assignments.
2. **Admissions & Onboarding:** As an Admin, I can review online admission applications (protected by Turnstile), verify uploaded documents, approve/reject, or bulk-import students via CSV with automatic parent-link onboarding and forced first-login password reset.
3. **Timetable Clash Prevention:** As an Admin, I can build class timetables with instant clash detection preventing double-booking a teacher, classroom, or section in the same period.
4. **Certificates & IDs:** As an Admin, I can generate QR-verified student ID cards, Transfer Certificates (TC), and Bonafide PDFs server-side.
5. **Exam & Result Lifecycle:** As an Admin, I can configure exams and grading schemes (Marks/Grades/CGPA), review submitted teacher marks, publish results, lock marks against edits, and generate report card PDFs.
6. **Governance & Audit:** As an Admin, I can inspect tamper-evident audit logs, manage role assignments, configure branding/logo/hours, and export CSV/PDF compliance reports.

### B. Teacher Panel (`/teacher`)
1. **Today View:** As a Teacher, I see my current/next period, homeroom alerts, ungraded submissions, and pending leave/substitution requests.
2. **10-Second Offline Attendance:** As a Teacher, I open a class roster defaulted to "All Present", tap only absent/late students, and submit in under 10 seconds—queued in IndexedDB if offline and synced automatically once online.
3. **Homework & Feedback:** As a Teacher, I create assignments with attachments and due dates, review student photo/PDF submissions, assign grades, and leave actionable feedback.
4. **Keyboard-First Marks Grid:** As a Teacher, I enter exam marks in a spreadsheet-like keyboard-navigable grid (`Tab`/`Enter`/`Arrow` keys), save drafts, and submit for Admin lock.
5. **Moderated Communication:** As a Teacher, I answer student Q&A doubts and message parents within configurable school hours with full moderation logging.

### C. Student Panel (`/student` — Gen Z Consumer Experience)
1. **Bento Home & Streaks:** As a Student, I open an OLED-dark bento home showing my next class, attendance streak, due homework pills, XP/badges, and quick actions without scrolling past clutter.
2. **Camera-Scan Homework Submission:** As a Student, I tap "Submit Homework", snap/upload pages (compressed client-side to WebP), preview in a bottom sheet, and see instant optimistic confirmation.
3. **Progress & Strengths:** As a Student, I inspect my subject-wise marks trend, strengths/focus areas, exam countdowns, and syllabus checklists.
4. **Healthy Gamification:** As a Student, I earn XP and badges for streaks, on-time submissions, and personal-best improvement, and can **opt in** to class effort leaderboards (no public bottom-rank shaming).
5. **Wellbeing & Privacy:** As a Student, I can log a private mood check-in, access exam-stress tips, request a confidential counsellor chat, and view/export all data held about me in "My Data & Privacy".

### D. Parent Panel (`/parent`)
1. **Multi-Child Switcher:** As a Parent with 2+ children at the school, I switch children with one tap in the header/bottom sheet and see each child's live attendance, homework, marks, and teacher remarks.
2. **Fee Checkout & Receipts:** As a Parent, I view pending fee invoices, pay online via Razorpay/Stripe test checkout (with idempotency), and download official PDF receipts immediately.
3. **Consents, Leave & PTM:** As a Parent, I apply for my child's leave, book a PTM slot with a teacher, and digitally sign trip/photo consents.
4. **Proactive Alerts & Digest:** As a Parent, I receive real-time push/email alerts when my child is marked absent, drops below attendance threshold, or receives new results, plus a weekly Sunday digest.

---

## 4. Key User Flow Diagrams

### Flow 1: Under-18 Student Admission, Parental Consent & Account Activation
```mermaid
flowchart TD
    A[Public Admission Form + Turnstile] -->|Zod Validate + Rate Limit| B[Create Pending Admission + Private Docs]
    B --> C{Admin Reviews Application}
    C -->|Reject| D[Send Status Email + Soft Archive]
    C -->|Approve| E[Create Student & Guardian Records]
    E --> F[Send Parent Verification & Consent Link]
    F --> G[Parent Verifies Email/OTP & Signs DPDP/COPPA Consent]
    G --> H[Activate Student Account with Temp Password]
    H --> I[Student First Login -> Forced Password Reset -> Bento Home]
```

### Flow 2: Teacher 10-Second Offline Attendance & Parent Alert
```mermaid
flowchart LR
    T[Teacher Opens Class Roster] --> D[Default All Present]
    D --> M[Tap Exceptions: Absent / Late]
    M --> N{Network Online?}
    N -->|Yes| API[POST /api/attendance -> Postgres RLS Check]
    N -->|No| IDB[Queue in IndexedDB + Optimistic UI Badge]
    IDB -->|Online Event / SW Sync| API
    API --> TRIG[Edge Function / Trigger: Detect Absent]
    TRIG --> PUSH[Web Push + In-App Alert to Linked Parents]
```

### Flow 3: Homework Lifecycle (Create -> Camera Scan -> Grade)
```mermaid
flowchart TD
    T1[Teacher Creates Assignment + Attachment] --> N1[Realtime + Push to Class Students]
    N1 --> S1[Student Opens Bottom Sheet]
    S1 --> S2[Capture Photo / Pick PDF -> Client WebP Compress < 150KB]
    S2 --> S3[Signed Upload URL -> Private Bucket + Submission Row]
    S3 --> T2[Teacher Views Inline Preview & Grades + Feedback]
    T2 --> XP[Award On-Time Badge / XP + Notify Student & Parent]
```

### Flow 4: Fee Invoice -> Idempotent Payment -> Receipt PDF
```mermaid
sequenceDiagram
    actor Parent
    participant UI as Parent Fee UI
    participant API as Next.js API (Zod + AuthZ)
    participant DB as Supabase Postgres
    participant PG as Razorpay/Stripe Test

    Parent->>UI: Click Pay Invoice (idempotency_key)
    UI->>API: POST /api/payments/create-order
    API->>DB: Verify is_parent_of(student) & unpaid invoice
    API->>PG: Create Test Order (amount from DB, never client)
    PG-->>UI: Checkout Modal
    Parent->>PG: Complete Test Payment
    PG->>API: Webhook POST (HMAC Signature Verified)
    API->>DB: Idempotent Insert payment + receipt, Mark invoice PAID
    API-->>Parent: Push/Email Receipt Ready + On-demand PDF Download
```
