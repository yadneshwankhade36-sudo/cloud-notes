import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? "587"),
    secure: process.env.SMTP_PORT === "465",
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
  return transporter;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Sends the password-reset email when SMTP is configured.
 * Without SMTP_HOST (local development) it prints the link to the server
 * console instead, so no paid mail service is ever required to run the app.
 */
export async function sendPasswordResetEmail({
  email,
  url,
}: {
  email: string;
  url: string;
}): Promise<void> {
  if (!process.env.SMTP_HOST) {
    console.log(`\n[Cloud Notes] Password reset requested for ${email}`);
    console.log(`[Cloud Notes] Reset link: ${url}\n`);
    return;
  }

  const from = process.env.SMTP_FROM ?? "Cloud Notes <no-reply@example.com>";
  await getTransporter().sendMail({
    from,
    to: email,
    subject: "Reset your Cloud Notes password",
    text: `Reset your Cloud Notes password:\n${url}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Reset your Cloud Notes password:</p><p><a href="${escapeHtml(url)}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
