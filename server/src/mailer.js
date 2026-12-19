import nodemailer from 'nodemailer';

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

// Returns 'sent' | 'skipped' | 'failed'. Never throws.
export async function sendMail({ to, replyTo, subject, text }) {
  if (!transport) { console.log('[mail skipped, SMTP not configured]', to, subject); return 'skipped'; }
  try {
    await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, replyTo, subject, text });
    return 'sent';
  } catch (e) {
    console.error('Mail failed:', e.message);
    return 'failed';
  }
}
