# SchoolOS — Design System, Tokens & Wireframes

## 1. Gen Z / Modern Consumer UX Principles Applied
1. **OLED Dark Mode Default:** Deep obsidian surfaces (`#09090B`) reduce eye strain, save mobile battery, and make vibrant accent chips, streak flames, and progress rings pop.
2. **Bento-Grid Spatial Hierarchy:** Modular, asymmetrical cards let students scan Today's Next Class, Attendance Streak, Homework Due, and Quick Actions in < 2 seconds without vertical scroll fatigue.
3. **Thumb-Reachable Mobile Navigation:** Bottom 5-tab bar (height `64px` + safe-area inset) + **Bottom Sheets** (`vaul` / Drawer) instead of cramped center modals for homework upload, mood check-in, and child switching.
4. **Healthy, Non-Shaming Gamification:** Streaks, XP bars, effort badges, personal-best improvements, and **opt-in** class effort leaderboards. Bottom ranks are never exposed.
5. **Performance & Motion Budget:**
   - Target **LCP < 2.5s** on mid-range Android 4G: Server Components for initial HTML, `next/font` self-hosted fonts, client JS initial route budget `< 180 KB` gzipped, lazy-loaded charts (`recharts`) & Framer Motion `LazyMotion`.
   - Skeleton loaders matching exact bento card geometry + optimistic UI updates on attendance taps and emoji reactions.

---

## 2. Design Tokens (`tailwind` / CSS Variables)

### Color Palette (Dark Default + Light Mode + 5 Selectable Accents)
```css
:root.dark, :root {
  /* Surfaces (OLED-friendly Zinc/Obsidian scale) */
  --bg-canvas: #09090B;        /* App background */
  --bg-surface: #111115;       /* Bento card base */
  --bg-elevated: #18181F;      /* Hover / sheet / popover */
  --bg-glass: rgba(24, 24, 31, 0.72);

  /* Text */
  --text-primary: #FAFAFA;     /* 18.4:1 contrast on canvas */
  --text-secondary: #A1A1AA;   /* 7.5:1 contrast */
  --text-muted: #71717A;       /* >= 4.5:1 on surface */

  /* Borders */
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);

  /* Semantic Status */
  --status-success: #22C55E;   /* Present / Paid / On-time */
  --status-warning: #F59E0B;   /* Late / Due Soon */
  --status-danger: #EF4444;    /* Absent / Overdue / Clash */
  --status-info: #38BDF8;      /* Notice / Info */

  /* Default Accent: Electric Indigo (User-selectable in Student/User prefs) */
  --accent-primary: #6366F1;
  --accent-glow: rgba(99, 102, 241, 0.24);
  --accent-foreground: #FFFFFF;
}

/* Selectable Accent Presets */
[data-accent="indigo"]  { --accent-primary: #6366F1; --accent-glow: rgba(99, 102, 241, 0.24); }
[data-accent="emerald"] { --accent-primary: #10B981; --accent-glow: rgba(16, 185, 129, 0.24); }
[data-accent="rose"]    { --accent-primary: #F43F5E; --accent-glow: rgba(244, 63, 94, 0.24); }
[data-accent="amber"]   { --accent-primary: #F59E0B; --accent-glow: rgba(245, 158, 11, 0.24); }
[data-accent="cyan"]    { --accent-primary: #06B6D4; --accent-glow: rgba(6, 182, 212, 0.24); }

/* Light Mode Override (WCAG AA compliant) */
:root.light {
  --bg-canvas: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-elevated: #F1F5F9;
  --text-primary: #09090B;
  --text-secondary: #475569;
  --border-subtle: rgba(15, 23, 42, 0.09);
}
```

### Typography, Spacing, Radii & Motion Tokens
- **Fonts:** `Plus Jakarta Sans` (display/headings), `Inter` (body/tables), `JetBrains Mono` (roll numbers, marks, fee amounts, countdowns — `tabular-nums`).
- **Radii:** Bento cards `20px` (`rounded-2xl`), nested tiles `14px` (`rounded-xl`), pills `9999px`, inputs `12px`.
- **Touch Targets:** Minimum `44x44px` (`min-h-11 min-w-11`) on all mobile interactive elements (WCAG 2.1 AA).
- **Motion Springs:**
  - Tap feedback: `scale: 0.97`, spring `{ stiffness: 450, damping: 30 }`
  - Bottom sheet entrance: `{ type: "spring", damping: 28, stiffness: 320 }`
  - Respect `@media (prefers-reduced-motion: reduce)` globally via Framer `<MotionConfig reducedMotion="user">`.

---

## 3. Component Library Inventory

### Base Primitives (`shadcn/ui` + Radix)
`Button`, `Card`, `Badge`, `Avatar`, `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`, `Tabs`, `Progress`, `Skeleton`, `Toast/Sonner`, `Tooltip`, `DropdownMenu`, `Dialog` (desktop), `Drawer/BottomSheet` (Vaul — mobile-first), `Command` (`Cmd/Ctrl+K` palette), `Calendar`, `Table` (TanStack Table for Admin/Teacher grids).

### Custom SchoolOS Domain Components
1. `BentoGrid` & `BentoCard` — responsive 2-col mobile / 4-col desktop grid with subtle glass border & hover glow.
2. `BottomNavBar` — role-aware thumb-zone nav with active pill indicator (`layoutId`).
3. `StreakPill` & `XpProgressRing` — animated attendance/homework streak counter & level progress.
4. `AttendanceHeatmap` — GitHub-style 16-week calendar heatmap for Student & Parent panels.
5. `QuickAttendanceList` — Teacher 10-second swipe/tap roster with "All Present" default & offline queue badge.
6. `MarksGridEditor` — Keyboard-navigable spreadsheet grid with draft/submit/lock states & auto-grade calc.
7. `TimetableClashBuilder` — Drag/select grid highlighting teacher/room/section conflicts in real time.
8. `HomeworkScanSheet` — Bottom sheet with camera capture / file picker + live client WebP compression preview.
9. `DigitalIdCard` — Flip-card (front photo/class/QR, back emergency/transport/rules) cached offline.
10. `ChildSwitcherPill` — Parent one-tap child selector bottom sheet.
11. `CommandPalette` — Global `Cmd/Ctrl+K` instant search scoped strictly by current role.
12. `WellbeingCheckinCard` — 5-mood emoji picker + private counsellor request sheet.

---

## 4. Screen Wireframes (Key Screens Across All 4 Panels)

### Screen 1: Student Panel — Bento Home (Mobile-First `390px`)
```text
+------------------------------------------+
| [SVPS]  Hey, Aarav! (10-A)    [🔔2] [⌘K] |
+------------------------------------------+
| +------------------+ +-----------------+ |
| | 🔥 14-Day Streak | | ⚡ Level 7      | |
| | 96% Attendance   | | 1,240 XP  ████░ | |
| +------------------+ +-----------------+ |
| +--------------------------------------+ |
| | ⏱ NEXT UP IN 12m • Room 204          | |
| | Physics — Ms. Nair (10:15 - 11:00)   | |
| | [ View Full Timetable -> ]           | |
| +--------------------------------------+ |
| +--------------------------------------+ |
| | 📚 Homework Due (2)                  | |
| | • Math Ch.4 Ex 4.2   [Due Today 6PM] | |
| | • English Essay      [Due Fri]       | |
| | [ 📸 Quick Submit ]                  | |
| +--------------------------------------+ |
| +------------------+ +-----------------+ |
| | 🧠 Mood Check-in | | 🪪 Digital ID   | |
| | 😊 😐 😔 😫 🔥   | | [QR] Tap to flip| |
| +------------------+ +-----------------+ |
| +--------------------------------------+ |
| | 📢 Notices                           | |
| | Science Fair Signups Open!           | |
| | Reactions: [🔥 24] [👏 12] [➕]      | |
| +--------------------------------------+ |
+------------------------------------------+
|  [🏠 Home] [📅 Sched] [📝 Work] [📊 Marks] [✨ Me] |
+------------------------------------------+
```

### Screen 2: Student — Homework Camera Scan Bottom Sheet + Marks Analytics
```text
Bottom Sheet (Quick Submit):               Marks & Strengths View:
+----------------------------------+       +----------------------------------+
|  ─────  Submit Math Ex 4.2       |       | Term 1 Summary • Avg 88.4% (+4%) |
|  [ 📷 Take Photo ] [ 📄 PDF ]    |       | [Recharts Line/Radar Trend]      |
|  ┌────────┐ ┌────────┐           |       | 💪 Strengths: Math (95), CS (92) |
|  │ Page 1 │ │ Page 2 │ [ + Add ] |       | 🎯 Focus: History (76)           |
|  │ 112 KB │ │  98 KB │           |       |                                  |
|  └────────┘ └────────┘           |       | [🏆 Class Effort Board (Opt-In)] |
|  Note: "Completed Q1 to Q10"     |       | Toggle: [ON] You're #4 in Effort |
|  [    Slide / Tap to Submit    ] |       | (Only top opt-in peers shown)    |
+----------------------------------+       +----------------------------------+
```

### Screen 3: Teacher Panel — Today View & 10-Second Offline Attendance
```text
Teacher Today:                             10-Second Attendance (Class 10-A):
+----------------------------------+       +----------------------------------+
| Morning, Ms. Nair!  [Offline OK] |       | 10-A • Period 1 • 22 Dec [⚡Sync] |
| +------------------------------+ |       | [ ✓ Mark All Present (32/32) ]   |
| | NOW: 10-A Physics (Rm 204)   | |       | Tap student only if Absent/Late: |
| | [ ✓ Take Attendance (10s) ]  | |       | ┌──────────────────────────────┐ |
| +------------------------------+ |       | │ 01 Aarav Sharma   [PRESENT]  │ |
| | 📥 8 Submissions to Grade    | |       | │ 02 Diya Verma     [ABSENT ]◄ │ |
| | 📝 Marks Draft: 10-B MidTerm | |       | │ 03 Kabir Singh    [LATE   ]◄ │ |
| +------------------------------+ |       | │ 04 Meera Patel    [PRESENT]  │ |
+----------------------------------+       | └──────────────────────────────┘ |
                                           | Summary: 30 P • 1 A • 1 L        |
                                           | [ Submit Attendance (Offline OK) ]|
                                           +----------------------------------+
```

### Screen 4: Admin Panel — Bento Command Center & Timetable Clash Builder
```text
+------------------------------------------------------------------------------+
| SchoolOS Admin | Sunrise Valley Public School | [AY 2026-27 ▾] | [⌘K Search] |
+----------+-------------------------------------------------------------------+
| Sidebar  | +---------------+ +---------------+ +-------------+ +-----------+ |
| • Home   | | Students      | | Today Attend. | | Fees Paid   | | Pending   | |
| • Admiss.| | 1,240 (+18)   | | 94.2%         | | ₹42.5L (82%)| | ₹9.2L     | |
| • Staff  | +---------------+ +---------------+ +-------------+ +-----------+ |
| • Acad.  | +-----------------------------------+ +-------------------------+ |
| • Timetbl| | Timetable Builder (Class 10-A)    | | Alerts & Approvals      | |
| • Fees   | |      P1      P2       P3          | | • 4 Admissions pending  | |
| • Exams  | | Mon [Math]  [Phys]   [⚠ CLASH!]   | | • 2 Staff leave reqs    | |
| • Notices| |     Ms.Rao  Ms.Nair  Mr.Dev (10-B)| | • 18 Fee defaulters >30d| |
| • Transp.| +-----------------------------------+ +-------------------------+ |
| • Library| +---------------------------------------------------------------+ |
| • Audit  | | Attendance & Fee Collection Trends (30-day Chart)             | |
+----------+ +---------------------------------------------------------------+
```

### Screen 5: Parent Panel — Child Switcher & Fee Payment
```text
+------------------------------------------+
| [👧 Ananya (6-B) ▾]  Switch Child  [🔔1] |
+------------------------------------------+
| +--------------------------------------+ |
| | Today: ✅ Checked In (08:05 AM)      | |
| | Bus Route R-04 • Stop: Oak Park      | |
| +--------------------------------------+ |
| +------------------+ +-----------------+ |
| | Attend: 95%      | | Term Avg: 91%   | |
| | Streak: 9 days   | | Remarks: 3 👍   | |
| +------------------+ +-----------------+ |
| +--------------------------------------+ |
| | 💳 Term 2 Tuition Due: ₹18,500       | |
| | Due: 31 Dec  [ Pay Now (Test Mode) ] | |
| +--------------------------------------+ |
| +--------------------------------------+ |
| | ✋ Pending Consent: Science Museum   | |
| | Trip on 15 Jan  [ Review & Approve ] | |
| +--------------------------------------+ |
+------------------------------------------+
| [🏠 Child] [💳 Fees] [💬 Teacher] [📅 PTM] |
+------------------------------------------+
```

### Screen 6: Global Command Palette (`Cmd/Ctrl+K`)
```text
+--------------------------------------------------+
| 🔍 Search students, classes, fees, pages...  ESC |
+--------------------------------------------------+
| Quick Actions (Role-Filtered)                    |
|  ⚡ Take Attendance — Class 10-A                 |
|  💳 View Unpaid Invoices                         |
|  📄 Download Term 1 Report Card                  |
| Results                                          |
|  👤 Aarav Sharma (10-A • Roll 01)                |
|  📚 Homework: Physics Lab Report                 |
+--------------------------------------------------+
```
