import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicAdmissionSchema } from "@/lib/validators/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { encryptPii } from "@/lib/security/crypto";
import { sanitizePlainText } from "@/lib/security/sanitize";

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rl = await checkRateLimit("admission", ip);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many applications from this IP. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = publicAdmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const turnstile = await verifyTurnstileToken(parsed.data.turnstile_token, ip);
    if (!turnstile.success) {
      return NextResponse.json({ error: turnstile.error || "Bot verification failed" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: school, error: schoolErr } = await admin
      .from("schools")
      .select("id")
      .eq("code", parsed.data.school_code)
      .is("deleted_at", null)
      .single();

    if (schoolErr || !school) {
      return NextResponse.json({ error: "School not found" }, { status: 404 });
    }

    const appNo = `ADM-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { error: insertErr } = await admin.from("admissions").insert({
      school_id: school.id,
      application_no: appNo,
      applicant_name: sanitizePlainText(parsed.data.applicant_name),
      date_of_birth: parsed.data.date_of_birth,
      gender: parsed.data.gender,
      applying_for_class_id: parsed.data.applying_for_class_id || null,
      guardian_name: sanitizePlainText(parsed.data.guardian_name),
      guardian_email: parsed.data.guardian_email.toLowerCase(),
      guardian_phone_enc: encryptPii(parsed.data.guardian_phone),
      address_enc: encryptPii(parsed.data.address),
      previous_school: parsed.data.previous_school ? sanitizePlainText(parsed.data.previous_school) : null,
      status: "submitted",
    });

    if (insertErr) {
      return NextResponse.json({ error: "Failed to save admission application" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, application_no: appNo }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
  }
}
