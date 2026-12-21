import 'server-only';

import nodemailer from 'nodemailer';

export type EmailProvider = 'resend' | 'smtp' | 'none';

let warnedNoEmail = false;

export function getEmailProvider(): EmailProvider {
  const from = process.env.EMAIL_FROM?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && from) return 'resend';

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = process.env.SMTP_PORT?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpPort && smtpUser && smtpPass && from) return 'smtp';

  return 'none';
}

/**
 * Forgot password is visible when email is configured (Resend or SMTP),
 * or in local development mode (where the reset link prints in the terminal).
 */
export function isForgotPasswordEnabled(): boolean {
  const provider = getEmailProvider();
  if (provider !== 'none') return true;
  if (process.env.NODE_ENV === 'development') return true;

  if (!warnedNoEmail) {
    warnedNoEmail = true;
    console.warn(
      '[Email] Password reset email is not configured (set EMAIL_FROM + RESEND_API_KEY or SMTP_*). Hiding "Forgot password?" link.',
    );
  }
  return false;
}

export function getAppUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (raw) return raw.replace(/\/+$/, '');
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/+$/, '')}`;
  return 'http://localhost:3000';
}

/**
 * Send a bilingual (Hindi + English) password reset email.
 * In development (NODE_ENV=development), prints the reset link in the server terminal
 * instead of sending an email. Never logs tokens in production.
 */
export async function sendPasswordResetEmail(input: {
  to: string;
  resetUrl: string;
  gymName: string;
}): Promise<{ ok: boolean }> {
  if (process.env.NODE_ENV === 'development') {
    console.info(`[Password Reset DEV] Link for ${input.to}: ${input.resetUrl}`);
    return { ok: true };
  }

  const provider = getEmailProvider();
  const from = process.env.EMAIL_FROM?.trim() || '';
  const subject = `${input.gymName} — Password Reset / पासवर्ड रीसेट`;

  const text = [
    `Hello,`,
    ``,
    `We received a request to reset your ${input.gymName} admin password.`,
    `Open this link within 30 minutes to set a new password:`,
    input.resetUrl,
    ``,
    `If you did not request this, you can safely ignore this email.`,
    ``,
    `---`,
    `नमस्ते,`,
    `${input.gymName} एडमिन पासवर्ड रीसेट करने का अनुरोध प्राप्त हुआ है।`,
    `नया पासवर्ड सेट करने के लिए 30 मिनट के भीतर यह लिंक खोलें:`,
    input.resetUrl,
  ].join('\n');

  const html = `
    <div style="font-family: system-ui, sans-serif; line-height: 1.6; color: #0f172a; max-width: 520px; margin: 0 auto;">
      <h2 style="color: #059669;">${input.gymName} — Password Reset</h2>
      <p>We received a request to reset your admin password. Click the button below within <strong>30 minutes</strong>:</p>
      <p style="margin: 24px 0;">
        <a href="${input.resetUrl}" style="background:#059669;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;display:inline-block;">
          Reset Password / पासवर्ड रीसेट करें
        </a>
      </p>
      <p style="font-size:12px;color:#475569;">If you did not request this, you can safely ignore this email.</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
      <p>नमस्ते,</p>
      <p>${input.gymName} एडमिन पासवर्ड रीसेट करने का अनुरोध प्राप्त हुआ है। 30 मिनट के भीतर नया पासवर्ड सेट करने के लिए ऊपर दिए बटन पर क्लिक करें।</p>
    </div>
  `;

  if (provider === 'resend') {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [input.to], subject, text, html }),
      });
      if (!res.ok) {
        console.error('[Email Resend error]', `HTTP ${res.status}`);
        return { ok: false };
      }
      return { ok: true };
    } catch {
      console.error('[Email Resend error] network failure');
      return { ok: false };
    }
  }

  if (provider === 'smtp') {
    try {
      const port = Number(process.env.SMTP_PORT?.trim() || '587');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER?.trim(),
          pass: process.env.SMTP_PASS?.trim(),
        },
      });
      await transporter.sendMail({ from, to: input.to, subject, text, html });
      return { ok: true };
    } catch {
      console.error('[Email SMTP error] send failure');
      return { ok: false };
    }
  }

  console.warn('[Email] No email provider configured; skipping reset email.');
  return { ok: false };
}
