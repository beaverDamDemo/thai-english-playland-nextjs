import nodemailer from 'nodemailer';

/**
 * Email through the app's own Gmail account (SMTP_USER = its address, SMTP_PASS = an App
 * password). To use another service later, only this file changes.
 */
const isDev = process.env.NODE_ENV !== 'production';

function smtpAccount() {
  const user = process.env.SMTP_USER?.trim();
  // Google shows App passwords in groups of four; the spaces are not part of them.
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, '');
  return user && pass ? { user, pass } : null;
}

/** In development emails are printed in the terminal, so no account is needed. */
export function isMailAvailable(): boolean {
  return isDev || smtpAccount() !== null;
}

export type Mail = { to: string; subject: string; text: string; html: string };

export async function sendMail(mail: Mail): Promise<void> {
  if (isDev) console.log(`\n--- Email to ${mail.to}: ${mail.subject} ---\n${mail.text}\n---\n`);
  const account = smtpAccount();
  // ".invalid" addresses never exist; the integration tests use them.
  if (!account || mail.to.endsWith('.invalid')) return;

  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    // Starts plain and must switch to encryption before the password is sent.
    port: 587,
    secure: false,
    requireTLS: true,
    auth: account,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ ...mail, from: { name: 'Thai English Playland', address: account.user } });
}
