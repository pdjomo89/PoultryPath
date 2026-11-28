'use node';

import nodemailer from 'nodemailer';
import { v } from 'convex/values';
import { internalAction } from './_generated/server';
import { internal } from './_generated/api';
import { businessToday, formatConfirmation, formatEmail, formatErrorAlert, formatFollowUpReminder } from './emailFormat';

/** SMTP connection from the Convex environment settings (see .env.example). */
function smtpTransport() {
  const env = process.env;
  const port = Number(env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

/**
 * Puts EMAIL_SUBJECT_TAG (e.g. "[TEST]") in front of every subject. Set it on
 * the development deployment only, so emails from a local copy of the site
 * can't be mistaken for real requests from the live one.
 */
function tagged<T extends { subject: string }>(email: T): T {
  const tag = process.env.EMAIL_SUBJECT_TAG?.trim();
  return tag ? { ...email, subject: `${tag} ${email.subject}` } : email;
}

/** Emails NOTIFY_EMAIL the first time a new kind of error happens in visitors' browsers (see errors.ts). */
export const errorAlert = internalAction({
  args: { id: v.id('clientErrors') },
  handler: async (ctx, { id }) => {
    const env = process.env;
    if (env.ERROR_ALERTS === 'false') return;
    const error = await ctx.runQuery(internal.errors.get, { id });
    if (!error) return;
    const siteUrl = env.SITE_URL?.replace(/\/$/, '');
    const email = formatErrorAlert(error, siteUrl ? `${siteUrl}/admin` : undefined);
    if (!env.SMTP_HOST || !env.NOTIFY_EMAIL) {
      console.log(`[notify] SMTP_HOST / NOTIFY_EMAIL not set — error alert not emailed: ${email.subject}`);
      return;
    }
    try {
      await smtpTransport().sendMail({ from: env.SMTP_FROM ?? env.SMTP_USER ?? env.NOTIFY_EMAIL, to: env.NOTIFY_EMAIL, ...tagged(email) });
    } catch (err) {
      console.error('[notify] Failed to send error alert:', err);
    }
  },
});

/**
 * Daily (see crons.ts): emails NOTIFY_EMAIL the submissions whose follow-up
 * date is today or overdue. Sends nothing when none are due. Turn off with
 * FOLLOW_UP_REMINDERS=false.
 */
export const followUpReminder = internalAction({
  args: {},
  handler: async (ctx) => {
    const env = process.env;
    if (env.FOLLOW_UP_REMINDERS === 'false') return;
    const today = businessToday();
    const rows = await ctx.runQuery(internal.forms.dueFollowUps, { today });
    const siteUrl = env.SITE_URL?.replace(/\/$/, '');
    const email = formatFollowUpReminder(rows, today, siteUrl ? `${siteUrl}/admin` : undefined);
    if (!email) return;
    if (!env.SMTP_HOST || !env.NOTIFY_EMAIL) {
      console.log(`[notify] SMTP_HOST / NOTIFY_EMAIL not set — reminder not emailed: ${email.subject}`);
      return;
    }
    try {
      await smtpTransport().sendMail({ from: env.SMTP_FROM ?? env.SMTP_USER ?? env.NOTIFY_EMAIL, to: env.NOTIFY_EMAIL, ...tagged(email) });
    } catch (err) {
      console.error('[notify] Failed to send follow-up reminder:', err);
    }
  },
});

/**
 * Emails a new submission to the business owner, and sends the visitor a
 * "we received your request" confirmation in their language when they gave
 * an email address (set SEND_CONFIRMATIONS=false to turn that off). Configure with
 * `npx convex env set NAME value` — see .env.example for the variables.
 * Without SMTP settings it only logs (visible in the Convex dashboard).
 * Failures are logged, never surfaced to the visitor: the submission is
 * already saved and visible in the admin inbox.
 */
export const send = internalAction({
  args: { id: v.id('submissions') },
  handler: async (ctx, { id }) => {
    const submission = await ctx.runQuery(internal.forms.get, { id });
    if (!submission) return;

    const env = process.env;
    const siteUrl = env.SITE_URL?.replace(/\/$/, '');
    const { subject, text, replyTo } = formatEmail(submission, siteUrl ? `${siteUrl}/admin` : undefined);

    if (!env.SMTP_HOST || !env.NOTIFY_EMAIL) {
      console.log(`[notify] SMTP_HOST / NOTIFY_EMAIL not set — not emailed: ${subject}`);
      return;
    }

    const transport = smtpTransport();
    const from = env.SMTP_FROM ?? env.SMTP_USER ?? env.NOTIFY_EMAIL;
    try {
      await transport.sendMail(tagged({ from, to: env.NOTIFY_EMAIL, subject, text, replyTo }));
    } catch (err) {
      console.error(`[notify] Failed to email submission ${id}:`, err);
    }

    if (env.SEND_CONFIRMATIONS === 'false') return;
    const extras = await ctx.runQuery(internal.catalog.confirmationExtras, {
      service: String((submission.data as Record<string, unknown>).service ?? ''),
      course: String((submission.data as Record<string, unknown>).courseId ?? ''),
      lang: (submission.data as Record<string, unknown>).language === 'French' ? 'fr' : 'en',
    });
    const confirmation = formatConfirmation(submission, extras);
    if (!confirmation) return;
    try {
      // Replies go to the business inbox, not the no-reply sender.
      await transport.sendMail(tagged({ from, to: confirmation.to, subject: confirmation.subject, text: confirmation.text, replyTo: env.NOTIFY_EMAIL }));
    } catch (err) {
      console.error(`[notify] Failed to send confirmation for submission ${id}:`, err);
    }
  },
});
