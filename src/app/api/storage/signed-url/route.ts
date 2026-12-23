import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";

const ALLOWED_MIME = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

const uploadRequestSchema = z.object({
  bucket: z.enum(["study-materials", "homework-submissions"]),
  filename: z.string().trim().min(1).max(120),
  mime_type: z.string(),
  size_bytes: z.coerce.number().int().positive().max(5 * 1024 * 1024),
  entity_type: z.string().trim().min(2).max(40),
  entity_id: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const { auth } = await requireAuth();
    const rl = await checkRateLimit("upload", auth.profileId);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Upload rate limit exceeded" }, { status: 429 });
    }

    const body = await request.json();
    const parsed = uploadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid file metadata" }, { status: 400 });
    }

    if (!ALLOWED_MIME.has(parsed.data.mime_type)) {
      return NextResponse.json({ error: "Unsupported file type (allowed: WebP, JPEG, PNG, PDF)" }, { status: 400 });
    }

    if (
      parsed.data.bucket === "study-materials" &&
      !["teacher", "class_teacher", "admin", "super_admin"].includes(auth.role)
    ) {
      return NextResponse.json({ error: "Only staff may upload study materials" }, { status: 403 });
    }

    const ext = parsed.data.filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const scopeFolder = auth.studentId || auth.staffId || auth.profileId;
    const objectPath = `${auth.schoolId}/${scopeFolder}/${crypto.randomUUID()}.${ext}`;

    const admin = createAdminClient();
    const { data: signed, error: signErr } = await admin.storage
      .from(parsed.data.bucket)
      .createSignedUploadUrl(objectPath);

    if (signErr || !signed) {
      return NextResponse.json({ error: signErr?.message || "Could not sign upload URL" }, { status: 500 });
    }

    const { data: fileRow, error: fileErr } = await admin
      .from("files")
      .insert({
        school_id: auth.schoolId,
        bucket_id: parsed.data.bucket,
        object_path: objectPath,
        original_name: parsed.data.filename,
        mime_type: parsed.data.mime_type,
        size_bytes: parsed.data.size_bytes,
        entity_type: parsed.data.entity_type,
        entity_id: parsed.data.entity_id ?? null,
        uploaded_by: auth.profileId,
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (fileErr || !fileRow) {
      return NextResponse.json({ error: "Failed to register file record" }, { status: 500 });
    }

    return NextResponse.json({
      fileId: fileRow.id,
      objectPath,
      signedUrl: signed.signedUrl,
      token: signed.token,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Upload signing failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { supabase, auth } = await requireAuth();
    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get("fileId");
    if (!fileId) {
      return NextResponse.json({ error: "fileId is required" }, { status: 400 });
    }

    // Use user-scoped client first OR verify school & role authorization strictly
    const admin = createAdminClient();
    const { data: fileRow } = await admin
      .from("files")
      .select("id, school_id, bucket_id, object_path, uploaded_by")
      .eq("id", fileId)
      .is("deleted_at", null)
      .single();

    if (!fileRow || fileRow.school_id !== auth.schoolId) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Authorize download per bucket
    if (fileRow.bucket_id === "homework-submissions") {
      const isAdmin = ["admin", "super_admin"].includes(auth.role);
      const isOwner = fileRow.uploaded_by === auth.profileId;
      let isAllowed = isAdmin || isOwner;

      if (!isAllowed && (auth.role === "teacher" || auth.role === "class_teacher")) {
        // RLS on students scopes teachers strictly to students in their assigned sections
        const { data: stu } = await supabase
          .from("students")
          .select("id")
          .eq("profile_id", fileRow.uploaded_by ?? "")
          .maybeSingle();
        isAllowed = Boolean(stu);
      } else if (!isAllowed && auth.role === "parent") {
        // RLS on students scopes parents strictly to their linked children
        const { data: stu } = await supabase
          .from("students")
          .select("id")
          .eq("profile_id", fileRow.uploaded_by ?? "")
          .maybeSingle();
        isAllowed = Boolean(stu);
      }
      if (!isAllowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const { data: signed, error } = await admin.storage
      .from(fileRow.bucket_id)
      .createSignedUrl(fileRow.object_path, 120);

    if (error || !signed) {
      return NextResponse.json({ error: "Could not sign download URL" }, { status: 500 });
    }

    return NextResponse.json({ url: signed.signedUrl });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Signed download failed" }, { status: 500 });
  }
}
