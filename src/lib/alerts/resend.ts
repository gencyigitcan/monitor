import { Resend } from 'resend';
import { AlertPolicyEvaluator, DAILY_SOFT_BUDGET, type AlertType } from './evaluator';
import type { EmailContent } from './templates';

export interface ResendConfigStatus {
  configured: boolean;
  fromEmail: string;
  defaultRecipient: string | null;
  dailySent: number;
  dailySoftBudget: number;
}

export interface SendEmailResult {
  sent: boolean;
  skippedReason?: string;
  messageId?: string;
  error?: string;
}

const DEFAULT_FROM = 'Pulse Monitor <onboarding@resend.dev>';

// Module-level policy evaluator shared across server requests in the same instance
export const alertEvaluator = new AlertPolicyEvaluator();

export function getResendConfig(): ResendConfigStatus {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const defaultRecipient = process.env.ALERT_DEFAULT_TO_EMAIL?.trim() || null;

  return {
    configured: Boolean(apiKey && apiKey.length > 0),
    fromEmail,
    defaultRecipient,
    dailySent: alertEvaluator.getDailyCount(),
    dailySoftBudget: DAILY_SOFT_BUDGET,
  };
}

export async function sendAlertEmail(params: {
  monitorId: string;
  type: AlertType;
  content: EmailContent;
  to?: string;
  sslDaysRemaining?: number;
}): Promise<SendEmailResult> {
  const config = getResendConfig();
  const recipient = params.to?.trim() || config.defaultRecipient;

  if (!config.configured) {
    return { sent: false, skippedReason: 'resend_not_configured' };
  }
  if (!recipient) {
    return { sent: false, skippedReason: 'missing_recipient' };
  }

  const decision = alertEvaluator.evaluate(params.monitorId, params.type, {
    sslDaysRemaining: params.sslDaysRemaining,
  });
  if (!decision.allowed) {
    return { sent: false, skippedReason: decision.reason };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: config.fromEmail,
      to: [recipient],
      subject: params.content.subject,
      html: params.content.html,
      text: params.content.text,
    });

    if (error) {
      return { sent: false, error: error.message };
    }

    alertEvaluator.recordSent(params.monitorId, params.type, { bucket: decision.bucket });
    return { sent: true, messageId: data?.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Resend request failed',
    };
  }
}

export async function sendTestEmailViaResend(
  recipient: string,
  content: EmailContent,
): Promise<SendEmailResult> {
  const config = getResendConfig();
  if (!config.configured) {
    return { sent: false, error: 'RESEND_API_KEY ortam değişkeni tanımlı değil.' };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: config.fromEmail,
      to: [recipient],
      subject: content.subject,
      html: content.html,
      text: content.text,
    });

    if (error) {
      return { sent: false, error: error.message };
    }

    alertEvaluator.recordSent('__test__', 'recovered');
    return { sent: true, messageId: data?.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Resend isteği başarısız oldu.',
    };
  }
}
