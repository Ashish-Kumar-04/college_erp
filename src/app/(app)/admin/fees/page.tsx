import { requireAuth } from "@/lib/security/auth-guard";
import { AdminFeesClient } from "./fees-client";

export default async function AdminFeesPage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin", "accountant"]);

  const [{ data: feeStructures }, { data: invoices }, { data: receipts }, { data: sections }, { data: classes }] =
    await Promise.all([
      supabase
        .from("fee_structures")
        .select("id, name, frequency, classes(name), fee_items(name, amount_paise)")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null),
      supabase
        .from("invoices")
        .select("id, invoice_no, title, due_date, total_paise, paid_paise, status, student_id, students(first_name, last_name, admission_no)")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null)
        .order("due_date", { ascending: false })
        .limit(40),
      supabase
        .from("receipts")
        .select("id, invoice_id, receipt_no")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null),
      supabase
        .from("sections")
        .select("id, class_id, name")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null),
      supabase
        .from("classes")
        .select("id, name")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null),
    ]);

  const classMap = new Map((classes ?? []).map((c) => [c.id, c.name]));

  return (
    <AdminFeesClient
      feeStructures={(feeStructures ?? []).map((fs) => ({
        id: fs.id,
        name: fs.name,
        frequency: fs.frequency,
        className: (fs.classes as { name?: string } | null)?.name ?? "Class",
        items: (fs.fee_items as Array<{ name: string; amount_paise: number }> | null) ?? [],
      }))}
      invoices={(invoices ?? []).map((inv) => {
        const stu = inv.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
        return {
          id: inv.id,
          invoice_no: inv.invoice_no,
          title: inv.title,
          due_date: inv.due_date,
          total_paise: Number(inv.total_paise),
          paid_paise: Number(inv.paid_paise),
          status: inv.status,
          student_id: inv.student_id,
          studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          admissionNo: stu?.admission_no ?? "",
        };
      })}
      receipts={receipts ?? []}
      sections={(sections ?? []).map((s) => ({
        id: s.id,
        label: `${classMap.get(s.class_id) ?? "Class"} - ${s.name}`,
      }))}
    />
  );
}
