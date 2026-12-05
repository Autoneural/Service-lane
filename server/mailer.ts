import fs from 'node:fs';
import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import { SMTP_FROM, SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_REPLY_TO, SMTP_USER } from './env';

export type OtpPurpose = 'login' | 'signup' | 'reset';

export const testMailOutbox: Array<{ to: string; subject: string; text: string }> = [];

function createTransport(): Mail | null {
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  const sendmailPath = ['/usr/sbin/sendmail', '/usr/bin/sendmail'].find((p) => fs.existsSync(p));
  if (sendmailPath) {
    return nodemailer.createTransport({
      sendmail: true,
      newline: 'unix',
      path: sendmailPath,
    });
  }
  return null;
}

const COPY: Record<OtpPurpose, { subject: string; heading: string; intro: string }> = {
  signup: {
    subject: 'Verify your ServiceLane email',
    heading: 'Confirm your email address',
    intro: 'Use the verification code below to finish creating your ServiceLane customer account.',
  },
  login: {
    subject: 'Your ServiceLane sign-in code',
    heading: 'Sign in to ServiceLane',
    intro: 'Use the one-time code below to sign in to your ServiceLane account.',
  },
  reset: {
    subject: 'Reset your ServiceLane password',
    heading: 'Password reset code',
    intro: 'Use the code below to set a new password for your ServiceLane account.',
  },
};

export function emailDeliveryAvailable(): boolean {
  return Boolean((SMTP_HOST && SMTP_USER && SMTP_PASS) || fs.existsSync('/usr/sbin/sendmail') || fs.existsSync('/usr/bin/sendmail'));
}

export async function sendOtpEmail(to: string, code: string, purpose: OtpPurpose): Promise<void> {
  const copy = COPY[purpose];
  const text = `${copy.heading}\n\n${copy.intro}\n\nVerification code: ${code}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.\n\nServiceLane Home Care\n${SMTP_REPLY_TO}`;

  if (process.env.NODE_ENV === 'test') {
    testMailOutbox.push({ to, subject: copy.subject, text });
    return;
  }

  const transport = createTransport();
  if (!transport) {
    throw new Error('Email delivery is not configured on this server.');
  }

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F7F8F4; padding:32px 16px; color:#17231C;">
      <div style="max-width:480px; margin:0 auto; background:#FFFFFF; border:1px solid #E5EAE3; border-radius:16px; padding:28px;">
        <p style="margin:0 0 8px; font-size:12px; font-weight:700; color:#245B40; letter-spacing:0.04em; text-transform:uppercase;">ServiceLane Home Care</p>
        <h1 style="margin:0 0 12px; font-size:20px; font-weight:700; color:#17231C;">${copy.heading}</h1>
        <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#526258;">${copy.intro}</p>
        <div style="background:#EAF2E9; border:1px solid #C8DCC7; border-radius:12px; padding:16px; text-align:center; margin-bottom:20px;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:28px; font-weight:700; letter-spacing:6px; color:#153F2D;">${code}</span>
        </div>
        <p style="margin:0; font-size:12px; line-height:1.5; color:#7A8A80;">
          This code expires in 10 minutes. If you didn't request it, please ignore this email.
        </p>
      </div>
    </div>
  `;

  await transport.sendMail({
    from: SMTP_FROM,
    replyTo: SMTP_REPLY_TO,
    to,
    subject: copy.subject,
    text,
    html,
  });
}
