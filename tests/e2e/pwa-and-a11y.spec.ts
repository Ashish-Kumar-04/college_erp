import { test, expect } from "@playwright/test";

test.describe("PWA Installability, Offline Fallback & WCAG 2.1 AA Verification", () => {
  test("1. Serves valid Web App Manifest, PNG icons, Service Worker, and offline fallback", async ({ request }) => {
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe("SchoolOS");
    expect(manifest.display).toBe("standalone");
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status()).toBe(200);
      expect(iconRes.headers()["content-type"]).toContain("image/png");
    }

    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);
    expect(swRes.headers()["content-type"]).toContain("javascript");

    const offlineRes = await request.get("/~offline");
    expect(offlineRes.status()).toBe(200);
    expect(await offlineRes.text()).toContain("offline right now");
  });

  test("2. Student panel satisfies WCAG 2.1 AA landmarks, keyboard skip link, aria-current, and fast load", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("student1@svps.edu.in");
    await page.getByLabel("Password").fill("DemoPass#2026");

    const navStart = Date.now();
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL(/\/student/);
    await page.waitForSelector("#main-content");
    const elapsedMs = Date.now() - navStart;
    expect(elapsedMs).toBeLessThan(10_000);

    // Language and main landmark checks
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("#main-content")).toHaveCount(1);

    // Skip to content link works via Tab + Enter
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await skipLink.focus();
    await expect(skipLink).toBeFocused();
    await skipLink.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    // Active nav item marks aria-current="page"
    const currentNavLinks = page.locator('a[aria-current="page"]');
    expect(await currentNavLinks.count()).toBeGreaterThanOrEqual(1);

    // Language toggle switches <html lang="hi"> cleanly and back
    const langBtn = page.getByRole("button", { name: "Toggle language" });
    await langBtn.click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await langBtn.click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
