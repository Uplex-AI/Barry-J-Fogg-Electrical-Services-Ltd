import type { Enquiry, SiteSettings } from '../src/shared/types';
import type { AppEnv } from './env';

export type EmailDeliveryStatus = 'sent' | 'failed' | 'logged_preview';

export interface SendResult {
  status: EmailDeliveryStatus;
  recipient: string;
  subject: string;
  preview: string;
  error?: string;
}

export function resendReady(env: AppEnv): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export async function sendEmail(
  env: AppEnv,
  message: { to: string; subject: string; text: string; html: string; replyTo?: string },
): Promise<SendResult> {
  const base = {
    recipient: message.to,
    subject: message.subject,
    preview: message.text.replace(/\s+/g, ' ').trim().slice(0, 700),
  };
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    const missing = !env.RESEND_API_KEY ? 'RESEND_API_KEY is not set' : 'EMAIL_FROM is not set';
    return { ...base, status: 'logged_preview', error: `${missing}. The message was not sent.` };
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        reply_to: message.replyTo,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      let detail = `Resend responded with HTTP ${response.status}.`;
      try {
        const body = (await response.json()) as { message?: string };
        if (body.message) detail = body.message.slice(0, 300);
      } catch {
        /* status is enough */
      }
      return { ...base, status: 'failed', error: detail };
    }
    return { ...base, status: 'sent' };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'The email request failed.';
    return { ...base, status: 'failed', error: detail.slice(0, 300) };
  }
}

function shell(settings: SiteSettings, body: string): string {
  return `<div style="font-family:Arial,sans-serif;color:#24292F;background:#F5F7FA;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E3E8EF;border-radius:12px;overflow:hidden"><div style="background:#1A2332;color:#fff;padding:16px 20px">${escapeHtml(settings.legalName)}</div><div style="padding:20px">${body}<p style="color:#5C6773;font-size:13px">${escapeHtml(settings.address)}<br>${escapeHtml(settings.phoneDisplay)} · ${escapeHtml(settings.openingHoursNote)}</p></div></div></div>`;
}

export function enquiryMessages(settings: SiteSettings, enquiry: Enquiry, appUrl: string, officeEmail: string) {
  const customerText = `Hello ${enquiry.firstName},\n\nThank you. The office has your enquiry and will reply during opening hours. This is not a quotation.\n\nReference: ${enquiry.id}\nWork: ${enquiry.serviceRequested}\n\n${enquiry.message}\n\n${settings.phoneDisplay}`;
  const officeText = `New enquiry ${enquiry.id}\n${enquiry.firstName} ${enquiry.lastName}\n${enquiry.email}\n${enquiry.phone}\n${enquiry.address}\n${enquiry.serviceRequested}\n${enquiry.preferredDate || 'No preferred date'}\n\n${enquiry.message}\n\n${appUrl}/admin/inquiries`;
  return {
    customer: {
      to: enquiry.email,
      subject: 'We have your enquiry — Barry J Fogg Electrical',
      text: customerText,
      html: shell(settings, `<p>${escapeHtml(customerText).replaceAll('\n', '<br>')}</p>`),
      replyTo: settings.email,
    },
    office: {
      to: officeEmail,
      subject: `New enquiry: ${enquiry.serviceRequested} — ${enquiry.firstName} ${enquiry.lastName}`,
      text: officeText,
      html: shell(settings, `<p>${escapeHtml(officeText).replaceAll('\n', '<br>')}</p>`),
      replyTo: enquiry.email,
    },
  };
}

export function resetMessage(settings: SiteSettings, resetUrl: string) {
  const text = `A password reset was requested for the Barry J Fogg admin.\n\n${resetUrl}\n\nThe link expires in one hour. If you did not ask for this, ignore the message.`;
  return {
    subject: 'Reset your Barry J Fogg admin password',
    text,
    html: shell(settings, `<p><a href="${escapeHtml(resetUrl)}">Choose a new password</a></p><p>The link expires in one hour.</p>`),
  };
}

export function toStoredStatus(status: EmailDeliveryStatus): 'sent' | 'failed' | 'not_configured' | 'logged_preview' {
  return status === 'logged_preview' ? 'logged_preview' : status;
}
