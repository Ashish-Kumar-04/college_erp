import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

const STUDENT_1_ID = "d2000000-0000-0000-0000-000000000001";
const STUDENT_2_ID = "d2000000-0000-0000-0000-000000000002";
const STUDENT_11_ID = "d2000000-0000-0000-0000-000000000011";
const SECTION_9A_ID = "44444444-4444-4444-4444-444444444409";
const INVOICE_2_ID = "99999999-9999-9999-9999-999999999922"; // belongs to Student 2

async function loginInBrowser(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email Address").fill(email);
  await page.getByLabel("Password").fill("DemoPass#2026");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

test.describe("Security Hardening, Headers & Pen-Test Attack Suite", () => {
  test("1. Enforces strict security headers and omits X-Powered-By", async ({ request }) => {
    const res = await request.get("/login");
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["permissions-policy"]).toContain("camera=(self)");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("2. Rejects unauthenticated access to all protected panels and APIs", async ({ request }) => {
    for (const pagePath of ["/admin", "/teacher", "/student", "/parent"]) {
      const r = await request.get(pagePath, { maxRedirects: 0 });
      expect([307, 308]).toContain(r.status());
      expect(r.headers()["location"]).toContain("/login");
    }

    const apiChecks: Array<[string, "get" | "post"]> = [
      ["/api/admin/export?type=students", "get"],
      ["/api/admin/students/import", "post"],
      ["/api/teacher/attendance", "post"],
      ["/api/payments/create-order", "post"],
      ["/api/notifications", "get"],
      ["/api/storage/signed-url?fileId=00000000-0000-0000-0000-000000000000", "get"],
      ["/api/pdf/student/" + STUDENT_1_ID, "get"],
    ];

    for (const [url, method] of apiChecks) {
      const r = method === "get" ? await request.get(url) : await request.post(url, { data: {} });
      expect(r.status()).toBe(401);
    }

    // Forged webhook & unauthorized cron
    const wh = await request.post("/api/webhooks/payments", {
      headers: { "x-razorpay-signature": "forged" },
      data: { order_id: "order_test_fake" },
    });
    expect(wh.status()).toBe(401);

    const cron = await request.post("/api/cron/weekly-digest");
    expect(cron.status()).toBe(401);
  });

  test("3. Student 1: blocks role escalation, cross-panel navigation, IDOR PDFs, and file guessing", async ({
    page,
  }) => {
    await loginInBrowser(page, "student1@svps.edu.in");
    await expect(page).toHaveURL(/\/student/);

    // Cannot navigate to Admin, Teacher, or Parent panels
    for (const forbidden of ["/admin", "/teacher", "/parent"]) {
      await page.goto(forbidden);
      await expect(page).toHaveURL(/\/student/);
    }

    const req: APIRequestContext = page.context().request;

    // IDOR: Student 1 cannot fetch Student 2's ID Card PDF
    const idorPdf = await req.get(`/api/pdf/student/${STUDENT_2_ID}?type=id_card`);
    expect(idorPdf.status()).toBe(404);

    // Privilege escalation: Student 1 cannot issue own Transfer Certificate (Admin only)
    const ownTc = await req.get(`/api/pdf/student/${STUDENT_1_ID}?type=tc`);
    expect(ownTc.status()).toBe(403);

    // Privilege escalation: Student 1 cannot export school CSV or mark attendance
    const csvRes = await req.get("/api/admin/export?type=students");
    expect(csvRes.status()).toBe(403);

    const attRes = await req.post("/api/teacher/attendance", {
      data: { section_id: SECTION_9A_ID, attendance_date: "2026-12-22", entries: [] },
    });
    expect(attRes.status()).toBe(403);

    // File guessing & unauthorized bucket upload
    const guessFile = await req.get("/api/storage/signed-url?fileId=00000000-0000-0000-0000-000000000000");
    expect(guessFile.status()).toBe(404);

    const badUpload = await req.post("/api/storage/signed-url", {
      data: {
        bucket: "study-materials",
        filename: "hack.pdf",
        mime_type: "application/pdf",
        size_bytes: 1024,
        entity_type: "study_material",
      },
    });
    expect(badUpload.status()).toBe(403);
  });

  test("4. Parent 1: multi-child switcher works, but Child of Parent 2 IDOR is blocked", async ({
    page,
  }) => {
    await loginInBrowser(page, "parent1@svps.edu.in");
    await expect(page).toHaveURL(/\/parent/);

    // Switch to linked second child (Student 11 in 9-A)
    await page.goto(`/parent?child=${STUDENT_11_ID}`);
    await expect(page.locator("body")).toContainText("Ishaan Sharma");

    // Attempt IDOR via ?child=<Student 2> -> RLS filters Student 2 out, falls back safely, never displays Student 2
    await page.goto(`/parent?child=${STUDENT_2_ID}`);
    await expect(page.locator("body")).not.toContainText("Diya Sharma");

    const req = page.context().request;
    // Parent 1 cannot initiate payment order for Student 2's invoice
    const idorPay = await req.post("/api/payments/create-order", {
      data: { invoice_id: INVOICE_2_ID, idempotency_key: "idor_attack_attempt_01" },
    });
    expect(idorPay.status()).toBe(404);

    // Parent 1 cannot download Student 2's ID Card PDF
    const idorPdf = await req.get(`/api/pdf/student/${STUDENT_2_ID}?type=id_card`);
    expect(idorPdf.status()).toBe(404);
  });

  test("5. Teacher 1 (10-A): cannot mark attendance for Class 9-A or access Admin/Wellbeing", async ({
    page,
  }) => {
    await loginInBrowser(page, "teacher1@svps.edu.in");
    await expect(page).toHaveURL(/\/teacher/);

    // Blocked from Admin Wellbeing Desk
    await page.goto("/admin/wellbeing");
    await expect(page).toHaveURL(/\/teacher/);

    const req = page.context().request;
    // Blocked from marking attendance in unassigned section 9-A
    const crossClassAtt = await req.post("/api/teacher/attendance", {
      data: {
        section_id: SECTION_9A_ID,
        attendance_date: "2026-12-22",
        entries: [{ student_id: STUDENT_11_ID, status: "present" }],
      },
    });
    expect(crossClassAtt.status()).toBe(403);
  });
});
