import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] px-6 py-12 max-w-3xl mx-auto space-y-6">
      <Link href="/" className="text-xs text-[var(--accent-primary)] hover:underline">
        ← Back to SchoolOS
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Terms of Use</h1>
      <div className="bento-card p-6 space-y-3 text-sm text-[var(--text-secondary)]">
        <p>
          Access to SchoolOS is granted exclusively to authorized students, parents/guardians, teachers, and
          administrative staff of the enrolled school.
        </p>
        <p>
          Sharing credentials, attempting unauthorized access to other users&apos; records, or uploading
          prohibited files is logged in the immutable audit trail and subject to disciplinary action.
        </p>
      </div>
    </div>
  );
}
