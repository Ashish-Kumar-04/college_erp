import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] px-6 py-12 max-w-3xl mx-auto space-y-6">
      <Link href="/" className="text-xs text-[var(--accent-primary)] hover:underline">
        ← Back to SchoolOS
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Privacy, Children&apos;s Data & Retention Policy</h1>
      <p className="text-sm text-[var(--text-secondary)]">
        Aligned with the India Digital Personal Data Protection (DPDP) Act 2023, GDPR, and COPPA principles.
      </p>

      <section className="bento-card p-6 space-y-3 text-sm text-[var(--text-secondary)]">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">1. Zero Ad-Tracking & Data Minimization</h2>
        <p>
          SchoolOS never runs third-party ad networks, behavioral trackers, or analytics pixels on student pages.
          Student data is never sold or shared with advertisers.
        </p>

        <h2 className="text-base font-semibold text-[var(--text-primary)] pt-2">2. Parental Consent & Access</h2>
        <p>
          Accounts for students under 18 require verified parental/guardian consent or school-authorized enrollment.
          Parents and students may review, correct, export, or request erasure of eligible personal records.
        </p>

        <h2 className="text-base font-semibold text-[var(--text-primary)] pt-2">3. Encryption & Isolation</h2>
        <p>
          Sensitive fields (phone numbers, addresses, government ID digits, medical notes, and counsellor notes)
          are encrypted at rest with AES-256-GCM and protected by forced Postgres Row-Level Security.
        </p>

        <h2 className="text-base font-semibold text-[var(--text-primary)] pt-2">4. Retention Schedule</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Audit logs: 180 days hot retention + archival export.</li>
          <li>Read notifications: purged automatically after 60 days.</li>
          <li>Fee & financial ledgers: retained 8 years per statutory accounting rules.</li>
          <li>Wellbeing check-ins & counsellor notes: accessible only to the student and school counsellor; purged after graduation + 1 year.</li>
        </ul>
      </section>
    </div>
  );
}
