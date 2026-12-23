import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { runZeroPiiAssistant } from "@/lib/ai/zero-pii-helper";

const aiRequestSchema = z.object({
  mode: z.enum(["teacher_draft_homework", "student_concept_helper"]),
  prompt: z.string().trim().min(3).max(600),
});

export async function POST(request: Request) {
  try {
    const { auth } = await requireAuth(["student", "teacher", "class_teacher", "admin", "super_admin"]);
    const rl = await checkRateLimit("search", auth.profileId);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    const parsed = aiRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid prompt" }, { status: 400 });
    }

    if (parsed.data.mode === "teacher_draft_homework" && auth.role === "student") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await runZeroPiiAssistant(parsed.data);
    return NextResponse.json(result, { status: result.enabled ? 200 : 403 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "AI assistant error" }, { status: 500 });
  }
}
