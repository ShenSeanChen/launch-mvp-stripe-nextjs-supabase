// services/emailService.ts
// Unified email service for sending transactional emails via Resend.
// Handles welcome, billing confirmation, and cancellation emails.

import { Resend } from 'resend';
import { render } from '@react-email/components';
import {
  WelcomeEmail,
  WelcomeEmailProps,
  BillingConfirmationEmail,
  BillingConfirmationEmailProps,
  CancellationConfirmationEmail,
  CancellationConfirmationEmailProps,
} from '@/emails/templates';

// Email sender configuration.
// Update this to your verified domain in Resend or Sequenzy.
// For this tutorial, we use seanchen.io which is verified in Resend.
const EMAIL_FROM = process.env.EMAIL_FROM || 'LaunchMVP <startup@seanchen.io>';
const SEQUENZY_SEND_URL = 'https://api.sequenzy.com/api/v1/transactional/send';

// Lazy initialization of Resend client to avoid build errors.
let resendClient: Resend | null = null;

/**
 * Gets or creates the Resend client.
 * Throws an error if RESEND_API_KEY is not configured.
 */
function getResendClient(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY environment variable is not configured');
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

/**
 * Dispatches a rendered HTML email via the configured provider (default: Resend;
 * set EMAIL_PROVIDER=sequenzy with SEQUENZY_API_KEY to send via Sequenzy).
 */
export async function deliverEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendEmailResult> {
  const provider = (process.env.EMAIL_PROVIDER || 'resend').toLowerCase();

  if (provider === 'sequenzy') {
    const apiKey = process.env.SEQUENZY_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: 'SEQUENZY_API_KEY environment variable is not configured',
      };
    }

    const response = await fetch(SEQUENZY_SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || EMAIL_FROM,
        to: params.to,
        subject: params.subject,
        body: params.html,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      emailSendId?: string;
      error?: string;
    } | null;

    if (!response.ok || data?.success === false) {
      const detail = data?.error || response.statusText || 'Unknown error';
      return {
        success: false,
        error: `Sequenzy send failed (${response.status}): ${detail}`,
      };
    }

    return { success: true, emailId: data?.emailSendId };
  }

  const resend = getResendClient();
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || EMAIL_FROM,
    to: [params.to],
    subject: params.subject,
    html: params.html,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, emailId: data?.id };
}

/**
 * Email type identifiers for logging and tracking.
 */
export type EmailType = 'welcome' | 'billing_confirmation' | 'cancellation';

/**
 * Result of sending an email.
 */
export interface SendEmailResult {
  success: boolean;
  emailId?: string;
  error?: string;
}

/**
 * Sends a welcome email to a new user.
 *
 * @param to - Recipient email address
 * @param props - Email personalization data
 * @returns Result with success status and email ID
 */
export async function sendWelcomeEmail(
  to: string,
  props: WelcomeEmailProps
): Promise<SendEmailResult> {
  try {
    const html = await render(WelcomeEmail(props));
    const result = await deliverEmail({
      to,
      subject: 'Welcome to LaunchMVP! 👋 Your journey starts here',
      html,
    });

    if (!result.success) {
      console.error('[EmailService] Failed to send welcome email:', result.error);
      return result;
    }

    console.log(`[EmailService] Welcome email sent to ${to}, id: ${result.emailId}`);
    return result;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('[EmailService] Error sending welcome email:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Sends a billing confirmation email after successful payment setup.
 *
 * @param to - Recipient email address
 * @param props - Billing details for personalization
 * @returns Result with success status and email ID
 */
export async function sendBillingConfirmationEmail(
  to: string,
  props: BillingConfirmationEmailProps
): Promise<SendEmailResult> {
  try {
    const html = await render(BillingConfirmationEmail(props));
    const result = await deliverEmail({
      to,
      subject: '✓ Billing setup complete - LaunchMVP',
      html,
    });

    if (!result.success) {
      console.error(
        '[EmailService] Failed to send billing confirmation email:',
        result.error
      );
      return result;
    }

    console.log(
      `[EmailService] Billing confirmation email sent to ${to}, id: ${result.emailId}`
    );
    return result;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(
      '[EmailService] Error sending billing confirmation email:',
      errorMessage
    );
    return { success: false, error: errorMessage };
  }
}

/**
 * Sends a cancellation confirmation email.
 *
 * @param to - Recipient email address
 * @param props - Cancellation details for personalization
 * @returns Result with success status and email ID
 */
export async function sendCancellationEmail(
  to: string,
  props: CancellationConfirmationEmailProps
): Promise<SendEmailResult> {
  try {
    const html = await render(CancellationConfirmationEmail(props));

    const subject = props.isAccountDeletion
      ? 'Your account has been deleted'
      : 'Your subscription has been cancelled';

    const result = await deliverEmail({ to, subject, html });

    if (!result.success) {
      console.error(
        '[EmailService] Failed to send cancellation email:',
        result.error
      );
      return result;
    }

    console.log(
      `[EmailService] Cancellation email sent to ${to}, id: ${result.emailId}`
    );
    return result;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(
      '[EmailService] Error sending cancellation email:',
      errorMessage
    );
    return { success: false, error: errorMessage };
  }
}

/**
 * Generic function to send any transactional email by type.
 * Useful for calling from webhooks or API routes.
 *
 * @param type - Type of email to send
 * @param to - Recipient email address
 * @param data - Email-specific personalization data
 * @returns Result with success status and email ID
 */
export async function sendTransactionalEmail(
  type: EmailType,
  to: string,
  data: Record<string, unknown>
): Promise<SendEmailResult> {
  switch (type) {
    case 'welcome':
      return sendWelcomeEmail(to, data as WelcomeEmailProps);
    case 'billing_confirmation':
      return sendBillingConfirmationEmail(
        to,
        data as BillingConfirmationEmailProps
      );
    case 'cancellation':
      return sendCancellationEmail(
        to,
        data as CancellationConfirmationEmailProps
      );
    default:
      return { success: false, error: `Unknown email type: ${type}` };
  }
}

