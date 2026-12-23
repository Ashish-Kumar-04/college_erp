import "server-only";

export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string | null
): Promise<{ success: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // In local non-production dev without Turnstile secret, allow explicit dev token or empty test mode
  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      return { success: true };
    }
    return { success: false, error: "Turnstile verification is not configured" };
  }

  if (!token || token.length < 10) {
    return { success: false, error: "Missing bot verification challenge token" };
  }

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) form.set("remoteip", remoteIp);

  const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
    cache: "no-store",
  });

  if (!resp.ok) {
    return { success: false, error: "Bot verification service unavailable" };
  }

  const data = (await resp.json()) as { success?: boolean; "error-codes"?: string[] };
  if (!data.success) {
    return { success: false, error: "Bot verification failed" };
  }
  return { success: true };
}
