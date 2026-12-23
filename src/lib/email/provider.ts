import "server-only";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

export async function sendTransactionalEmail(
  msg: EmailMessage
): Promise<{ sent: boolean; provider: string; id?: string }> {
  const provider = process.env.EMAIL_PROVIDER === "brevo" ? "brevo" : "resend";
  const from = process.env.EMAIL_FROM || "SchoolOS <noreply@svps.edu.in>";

  if (provider === "resend" && process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { id?: string };
      return { sent: true, provider: "resend", id: data.id };
    }
  }

  if (provider === "brevo" && process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: "noreply@svps.edu.in", name: "SchoolOS" },
        to: [{ email: msg.to }],
        subject: msg.subject,
        htmlContent: msg.html,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { messageId?: string };
      return { sent: true, provider: "brevo", id: data.messageId };
    }
  }

  // Local dev dry-run without exposing PII
  return { sent: false, provider: `${provider}-dryrun` };
}
