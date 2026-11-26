import type { Doc } from './_generated/dataModel';

const TITLES: Record<Doc<'submissions'>['type'], string> = {
  consultation: 'New consultation request',
  application: 'New job application',
  enrolment: 'New course registration',
  job: 'New job post awaiting approval',
};

const LABELS: Record<string, string> = {
  contactMethod: 'Preferred contact',
  flock: 'Farm size',
  jobTitle: 'Job',
  courseTitle: 'Course',
  trainingProvided: 'Training provided',
};

const humanize = (key: string) =>
  LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function formatValue(v: unknown): string {
  if (Array.isArray(v)) return v.length ? v.map((x) => `\n  - ${x}`).join('') : '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return v === '' || v == null ? '—' : String(v);
}

/** Plain-text notification email for a new submission. */
export function formatEmail(s: Pick<Doc<'submissions'>, 'type' | 'data' | 'submittedAt'>, adminUrl?: string) {
  const d = (s.data ?? {}) as Record<string, unknown>;
  const who = String(d.name ?? d.farm ?? '');
  const subject = `${TITLES[s.type]}${who ? ` — ${who}` : ''}`;
  const lines = Object.entries(d)
    .filter(([k]) => !k.endsWith('Id'))
    .map(([k, v]) => `${humanize(k)}: ${formatValue(v)}`);
  const text = [
    `${TITLES[s.type]} received ${new Date(s.submittedAt).toUTCString()}`,
    '',
    ...lines,
    '',
    adminUrl ? `Review it in the admin inbox: ${adminUrl}` : '',
  ].join('\n');
  return { subject, text, replyTo: typeof d.email === 'string' && d.email ? d.email : undefined };
}

/** Extra details for a confirmation email, looked up from Admin's services and courses. */
export interface ConfirmationExtras {
  serviceTitle?: string;
  nextIntake?: string;
  price?: string;
}

const formatDay = (day: string, locale: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

/**
 * "We received your request" email to the visitor, in the language they used
 * on the site. Only for consultations, course registrations and job
 * applications that include an email address; null otherwise.
 */
export function formatConfirmation(s: Pick<Doc<'submissions'>, 'type' | 'data'>, extras: ConfirmationExtras = {}) {
  const d = (s.data ?? {}) as Record<string, unknown>;
  const to = typeof d.email === 'string' ? d.email.trim() : '';
  if (!to || !['consultation', 'enrolment', 'application'].includes(s.type)) return null;
  const fr = d.language === 'French';
  const first = String(d.name ?? '').trim().split(/\s+/)[0] ?? '';
  const today = new Date().toISOString().slice(0, 10);
  const intake = extras.nextIntake && extras.nextIntake >= today ? formatDay(extras.nextIntake, fr ? 'fr-FR' : 'en-GB') : '';

  const t = fr
    ? {
        hello: first ? `Bonjour ${first},` : 'Bonjour,',
        consultation: {
          subject: 'Nous avons bien reçu votre demande — PoultryPath',
          body: [
            `Merci d’avoir contacté PoultryPath${extras.serviceTitle ? ` au sujet de : ${extras.serviceTitle}` : ''}.`,
            'Un consultant vous répondra sous un jour ouvré pour planifier votre appel découverte gratuit de 30 minutes.',
          ],
        },
        enrolment: {
          subject: `Inscription reçue : ${String(d.courseTitle ?? '')} — PoultryPath`,
          body: [
            `Merci pour votre intérêt pour la formation « ${String(d.courseTitle ?? '')} ».`,
            intake ? `Prochaine session : ${intake}.` : 'Nous vous communiquerons les dates de la prochaine session.',
            extras.price ? `Tarif : ${extras.price}.` : '',
            'Nous vous contacterons très bientôt pour confirmer votre place.',
          ],
        },
        application: {
          subject: `Candidature reçue : ${String(d.jobTitle ?? '')} — PoultryPath`,
          body: [`Merci pour votre candidature au poste « ${String(d.jobTitle ?? '')} ».`, 'Nous la transmettons et reviendrons vers vous si votre profil correspond.'],
        },
        reply: 'Vous pouvez répondre directement à cet e-mail si vous avez des questions.',
        sign: 'L’équipe PoultryPath',
      }
    : {
        hello: first ? `Hello ${first},` : 'Hello,',
        consultation: {
          subject: 'We received your request — PoultryPath',
          body: [
            `Thank you for contacting PoultryPath${extras.serviceTitle ? ` about: ${extras.serviceTitle}` : ''}.`,
            'A consultant will get back to you within one working day to schedule your free 30-minute discovery call.',
          ],
        },
        enrolment: {
          subject: `Registration received: ${String(d.courseTitle ?? '')} — PoultryPath`,
          body: [
            `Thank you for registering your interest in "${String(d.courseTitle ?? '')}".`,
            intake ? `Next intake: ${intake}.` : 'We’ll let you know the dates of the next intake.',
            extras.price ? `Price: ${extras.price}.` : '',
            'We’ll contact you soon to confirm your place.',
          ],
        },
        application: {
          subject: `Application received: ${String(d.jobTitle ?? '')} — PoultryPath`,
          body: [`Thank you for applying for "${String(d.jobTitle ?? '')}".`, 'We’ll pass it on and get back to you if your profile is a match.'],
        },
        reply: 'If you have any questions, just reply to this email.',
        sign: 'The PoultryPath team',
      };
  const part = t[s.type as 'consultation' | 'enrolment' | 'application'];
  const text = [t.hello, '', ...part.body.filter(Boolean), '', t.reply, '', t.sign].join('\n');
  return { to, subject: part.subject, text };
}

/** Today's date (YYYY-MM-DD) in Cameroon, where the business works. */
export const businessToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Douala', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/**
 * Morning reminder listing submissions whose follow-up date is today or has
 * passed, most overdue first. Null when there is nothing to send.
 */
export function formatFollowUpReminder(
  rows: Pick<Doc<'submissions'>, 'type' | 'status' | 'data' | 'notes' | 'followUp'>[],
  today: string,
  adminUrl?: string,
) {
  const due = rows.filter((r) => r.followUp && r.followUp <= today).sort((a, b) => a.followUp!.localeCompare(b.followUp!));
  if (due.length === 0) return null;
  const overdue = due.filter((r) => r.followUp! < today).length;
  const subject = `Follow-ups for today: ${due.length}${overdue ? ` (${overdue} overdue)` : ''} — PoultryPath`;
  const blocks = due.map((r) => {
    const d = (r.data ?? {}) as Record<string, unknown>;
    const late = daysBetween(r.followUp!, today);
    const what = String(d.courseTitle ?? d.jobTitle ?? d.service ?? d.title ?? '');
    return [
      `• ${String(d.name ?? d.farm ?? 'Unknown')} — ${TITLES[r.type].replace(/^New /, '')}${what ? `: ${what}` : ''}`,
      `  ${late === 0 ? 'Due today' : `Overdue by ${late} day${late > 1 ? 's' : ''} (was ${r.followUp})`}${r.status ? ` · status: ${r.status}` : ''}`,
      d.phone ? `  Phone: ${String(d.phone)}` : '',
      d.email ? `  Email: ${String(d.email)}` : '',
      d.contact ? `  Contact: ${String(d.contact)}` : '',
      r.notes ? `  Note: ${r.notes.replace(/\n+/g, ' / ')}` : '',
    ].filter(Boolean).join('\n');
  });
  const text = [
    `You have ${due.length} follow-up${due.length > 1 ? 's' : ''} due${overdue ? `, ${overdue} of them overdue` : ''}:`,
    '',
    blocks.join('\n\n'),
    '',
    adminUrl ? `Open the admin inbox: ${adminUrl}` : '',
    'When you’ve followed up, clear or change the date on the submission in Admin to stop it appearing here.',
  ].join('\n');
  return { subject, text };
}

/** Alert for a new kind of error in visitors' browsers. */
export function formatErrorAlert(e: Pick<Doc<'clientErrors'>, 'message' | 'stack' | 'path' | 'userAgent' | 'firstSeen'>, adminUrl?: string) {
  const subject = `Website error: ${e.message.slice(0, 80)} — PoultryPath`;
  const text = [
    'A new kind of error just happened in a visitor’s browser on the website.',
    '',
    `Page: ${e.path}`,
    `When: ${new Date(e.firstSeen).toUTCString()}`,
    `Browser: ${e.userAgent}`,
    `Error: ${e.message}`,
    '',
    'Technical details (useful to whoever maintains the site):',
    e.stack || '(none)',
    '',
    adminUrl ? `See all errors and how often they happen in Admin → Errors: ${adminUrl}` : 'See all errors in Admin → Errors.',
    'You get one email per new kind of error (at most 10 a day); repeats are only counted in Admin.',
  ].join('\n');
  return { subject, text };
}
