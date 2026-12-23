import { requireAuth } from "@/lib/security/auth-guard";
import { ChildSwitcher, type LinkedChild } from "@/components/modules/child-switcher";
import { ParentFeesClient } from "./fees-client";

export default async function ParentFeesPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { supabase } = await requireAuth(["parent"]);
  const sp = await searchParams;

  const { data: linkedStudents } = await supabase
    .from("students")
    .select("id, first_name, last_name, admission_no")
    .is("deleted_at", null)
    .order("admission_no");

  const studentIds = (linkedStudents ?? []).map((s) => s.id);
  const { data: enrollments } =
    studentIds.length > 0
      ? await supabase
          .from("enrollments")
          .select("student_id, sections(name, classes(name))")
          .in("student_id", studentIds)
          .eq("status", "active")
          .is("deleted_at", null)
      : { data: [] };

  const enrMap = new Map((enrollments ?? []).map((e) => [e.student_id, e]));
  const childrenList: LinkedChild[] = (linkedStudents ?? []).map((s) => {
    const enr = enrMap.get(s.id);
    const sec = enr?.sections as { name?: string; classes?: { name?: string } } | null;
    return {
      id: s.id,
      name: `${s.first_name} ${s.last_name}`.trim(),
      admissionNo: s.admission_no,
      classSection: enr ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned",
    };
  });

  const activeChild = childrenList.find((c) => c.id === sp.child) || childrenList[0];
  if (!activeChild) return null;

  const [{ data: invoices }, { data: receipts }] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, invoice_no, title, due_date, subtotal_paise, concession_paise, total_paise, paid_paise, status")
      .eq("student_id", activeChild.id)
      .is("deleted_at", null)
      .order("due_date", { ascending: false }),
    supabase
      .from("receipts")
      .select("id, invoice_id, receipt_no, issued_at, payments(amount_paise, provider)")
      .eq("student_id", activeChild.id)
      .is("deleted_at", null)
      .order("issued_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-4">
      <ChildSwitcher childrenList={childrenList} selectedChildId={activeChild.id} />
      <ParentFeesClient
        childName={activeChild.name}
        invoices={invoices ?? []}
        receipts={(receipts ?? []).map((r) => {
          const pay = r.payments as { amount_paise?: number; provider?: string } | null;
          return {
            id: r.id,
            invoice_id: r.invoice_id,
            receipt_no: r.receipt_no,
            issued_at: r.issued_at,
            amount_paise: Number(pay?.amount_paise ?? 0),
            provider: pay?.provider ?? "online",
          };
        })}
      />
    </div>
  );
}
