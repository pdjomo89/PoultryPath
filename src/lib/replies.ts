/**
 * Ready-made replies for the Admin inbox. Each submission type has a few
 * templates in English and French; Admin fills in the person's name and what
 * they asked about, lets you edit the text, then opens WhatsApp or your email
 * app with it. Nothing is sent from the server. To change the wording, edit
 * TEMPLATES below; text in [square brackets] is for you to fill in. {name},
 * {topic} and {site} are filled in automatically.
 */

export type ReplyLang = 'en' | 'fr';
export type ReplyType = 'consultation' | 'application' | 'enrolment' | 'job';

export interface ReplyTemplate {
  id: string;
  label: string;
  subject: Record<ReplyLang, string>;
  body: Record<ReplyLang, string>;
}

const SIGN_OFF: Record<ReplyLang, string> = {
  en: '\n\nBest regards,\nPoultryPath',
  fr: '\n\nCordialement,\nPoultryPath',
};

export const TEMPLATES: Record<ReplyType, ReplyTemplate[]> = {
  consultation: [
    {
      id: 'call',
      label: 'Book the discovery call',
      subject: { en: 'Your free discovery call — PoultryPath', fr: 'Votre appel découverte gratuit — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for contacting PoultryPath about {topic}. I’d like to schedule your free 30-minute discovery call. Which day and time suit you this week?',
        fr: 'Bonjour {name},\n\nMerci d’avoir contacté PoultryPath au sujet de : {topic}. J’aimerais planifier votre appel découverte gratuit de 30 minutes. Quel jour et quelle heure vous conviennent cette semaine ?',
      },
    },
    {
      id: 'details',
      label: 'Ask for more details',
      subject: { en: 'A few questions about your project — PoultryPath', fr: 'Quelques questions sur votre projet — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for your request about {topic}. So we can prepare properly, could you tell us where your farm is (or will be), how many animals you are planning, and your approximate budget?',
        fr: 'Bonjour {name},\n\nMerci pour votre demande au sujet de : {topic}. Pour bien préparer notre échange, pourriez-vous nous indiquer où se trouve (ou se trouvera) votre ferme, le nombre d’animaux prévu et votre budget approximatif ?',
      },
    },
  ],
  application: [
    {
      id: 'interview',
      label: 'Invite to an interview',
      subject: { en: 'Your application: {topic} — PoultryPath', fr: 'Votre candidature : {topic} — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for applying for the {topic} position. We would like to talk with you. Are you available for a short phone interview this week? Please let us know which day and time suit you.',
        fr: 'Bonjour {name},\n\nMerci pour votre candidature au poste : {topic}. Nous aimerions échanger avec vous. Êtes-vous disponible pour un court entretien téléphonique cette semaine ? Indiquez-nous le jour et l’heure qui vous conviennent.',
      },
    },
    {
      id: 'decline',
      label: 'Position filled',
      subject: { en: 'Your application: {topic} — PoultryPath', fr: 'Votre candidature : {topic} — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for applying for the {topic} position. It has now been filled, but we will keep your details for future openings. Our training courses can also help you prepare for farm work: {site}/training',
        fr: 'Bonjour {name},\n\nMerci pour votre candidature au poste : {topic}. Le poste a été pourvu, mais nous conservons vos coordonnées pour de futures offres. Nos formations peuvent aussi vous préparer au travail à la ferme : {site}/training',
      },
    },
  ],
  enrolment: [
    {
      id: 'intake',
      label: 'Send intake dates and fee',
      subject: { en: 'Your registration: {topic} — PoultryPath', fr: 'Votre inscription : {topic} — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for registering for {topic}. The next intake starts on [date] and the fee is [amount]. Reply to this message to confirm your place.',
        fr: 'Bonjour {name},\n\nMerci pour votre inscription à la formation : {topic}. La prochaine session commence le [date] et le tarif est de [montant]. Répondez à ce message pour confirmer votre place.',
      },
    },
    {
      id: 'details',
      label: 'Ask about experience',
      subject: { en: 'Your registration: {topic} — PoultryPath', fr: 'Votre inscription : {topic} — PoultryPath' },
      body: {
        en: 'Hello {name},\n\nThank you for your interest in {topic}. So we can place you in the right group, could you tell us about any experience you have with livestock and where you are based?',
        fr: 'Bonjour {name},\n\nMerci pour votre intérêt pour la formation : {topic}. Pour vous placer dans le bon groupe, pourriez-vous nous parler de votre expérience en élevage et nous dire où vous habitez ?',
      },
    },
  ],
  job: [
    {
      id: 'approved',
      label: 'Vacancy is live',
      subject: { en: 'Your vacancy is live — PoultryPath', fr: 'Votre offre est en ligne — PoultryPath' },
      body: {
        en: 'Hello,\n\nYour vacancy “{topic}” is now live on the PoultryPath jobs board: {site}/careers. We will forward applications to you as they arrive.',
        fr: 'Bonjour,\n\nVotre offre « {topic} » est maintenant en ligne sur le site d’emplois de PoultryPath : {site}/careers. Nous vous transmettrons les candidatures dès leur arrivée.',
      },
    },
    {
      id: 'info',
      label: 'Ask for missing details',
      subject: { en: 'About your vacancy — PoultryPath', fr: 'À propos de votre offre — PoultryPath' },
      body: {
        en: 'Hello,\n\nThank you for posting “{topic}” on PoultryPath. Before we publish it, could you confirm the pay and the exact location of the farm?',
        fr: 'Bonjour,\n\nMerci d’avoir publié l’offre « {topic} » sur PoultryPath. Avant sa mise en ligne, pourriez-vous nous confirmer la rémunération et l’adresse exacte de la ferme ?',
      },
    },
  ],
};

export interface ReplyTarget {
  type: ReplyType;
  data: Record<string, unknown>;
  /** English service name for consultations (the form stores the service id). */
  serviceName?: string;
  /** The site's address for links, e.g. https://poultry-path.vercel.app (Admin passes its own). */
  siteUrl: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** The language the person used on the site. */
export const replyLang = (data: Record<string, unknown>): ReplyLang => (data.language === 'French' ? 'fr' : 'en');

/** First name only, for a friendlier greeting. */
const firstName = (data: Record<string, unknown>) => str(data.name).split(/\s+/)[0] ?? '';

/** What the request was about: the service, job or course. */
function topic({ type, data, serviceName }: ReplyTarget, lang: ReplyLang) {
  const fallback = lang === 'fr' ? 'votre demande' : 'your request';
  if (type === 'consultation') return serviceName || str(data.service) || fallback;
  if (type === 'application') return str(data.jobTitle) || fallback;
  if (type === 'enrolment') return str(data.courseTitle) || fallback;
  return str(data.title) || fallback;
}

/** Fills a template for one submission. */
export function fillReply(template: ReplyTemplate, target: ReplyTarget, lang: ReplyLang) {
  const fill = (text: string) =>
    text
      .replace(/\{topic\}/g, topic(target, lang))
      .replace(/\{site\}/g, target.siteUrl.replace(/\/$/, ''))
      // No name (job posts): "Hello {name}," becomes "Hello,".
      .replace(/ \{name\}/g, () => { const n = firstName(target.data); return n ? ` ${n}` : ''; });
  return { subject: fill(template.subject[lang]), body: fill(template.body[lang]) + SIGN_OFF[lang] };
}

/** Email address to reply to, if the submission has one (job posts keep it in "contact"). */
export function replyEmail(data: Record<string, unknown>): string | null {
  for (const v of [data.email, data.contact]) {
    const m = /[^\s@<>(),;]+@[^\s@<>(),;]+\.[a-z]{2,}/i.exec(str(v));
    if (m) return m[0];
  }
  return null;
}

/**
 * Phone number in the form wa.me wants (country code, digits only), or null.
 * Numbers without a country code are taken as Cameroonian (+237).
 */
export function replyPhone(data: Record<string, unknown>): string | null {
  for (const v of [data.phone, data.contact]) {
    const raw = str(v);
    if (!raw || raw.includes('@')) continue;
    let digits = raw.replace(/[^\d+]/g, '');
    if (digits.startsWith('+')) digits = digits.slice(1);
    else if (digits.startsWith('00')) digits = digits.slice(2);
    else if (/^[62]\d{8}$/.test(digits)) digits = `237${digits}`;
    digits = digits.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) return digits;
  }
  return null;
}

export const whatsappReplyUrl = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
export const emailReplyUrl = (to: string, subject: string, body: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** Lower-cased text of everything in a submission, for the inbox search box. */
export const searchText = (data: Record<string, unknown>, notes: string, extra = '') =>
  [...Object.values(data).flatMap((v) => (Array.isArray(v) ? v : [v])).map((v) => String(v ?? '')), notes, extra]
    .join(' ')
    .toLowerCase();
