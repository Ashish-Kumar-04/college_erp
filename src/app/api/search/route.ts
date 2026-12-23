import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  try {
    const { supabase, auth } = await requireAuth();
    const rl = await checkRateLimit("search", auth.profileId);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Search rate limit exceeded" }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().slice(0, 64);
    if (q.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const results: Array<{ id: string; title: string; subtitle: string; href: string; kind: string }> = [];

    // RLS on students_directory_v automatically scopes to caller's allowed students
    const { data: students } = await supabase
      .from("students_directory_v")
      .select("id, admission_no, first_name, last_name")
      .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,admission_no.ilike.%${q}%`)
      .limit(6);

    for (const s of students ?? []) {
      if (!s.id) continue;
      results.push({
        id: `stu-${s.id}`,
        title: `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim(),
        subtitle: s.admission_no ?? "",
        href:
          auth.role === "admin" || auth.role === "super_admin"
            ? `/admin/students?highlight=${s.id}`
            : `/${auth.role === "class_teacher" ? "teacher" : auth.role}`,
        kind: "student",
      });
    }

    const { data: notices } = await supabase
      .from("notices")
      .select("id, title, category")
      .ilike("title", `%${q}%`)
      .is("deleted_at", null)
      .limit(4);

    for (const n of notices ?? []) {
      results.push({
        id: `not-${n.id}`,
        title: n.title,
        subtitle: n.category,
        href: auth.role === "admin" || auth.role === "super_admin" ? "/admin" : `/${auth.role}`,
        kind: "notice",
      });
    }

    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
