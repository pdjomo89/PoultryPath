import { describe, expect, it } from 'vitest';
import { TEMPLATES, emailReplyUrl, fillReply, replyEmail, replyLang, replyPhone, searchText, whatsappReplyUrl } from './replies';

const SITE = 'https://example.org/';

describe('reply templates', () => {
  it('fills in the first name, the topic and the site address, in the chosen language', () => {
    const target = { type: 'consultation' as const, data: { name: 'Amina Tchoua', service: 'startup' }, serviceName: 'Business Start-Up Consulting', siteUrl: SITE };
    const en = fillReply(TEMPLATES.consultation[0], target, 'en');
    expect(en.body).toMatch(/^Hello Amina,/);
    expect(en.body).toContain('about Business Start-Up Consulting');
    expect(en.body).toMatch(/PoultryPath$/);
    const fr = fillReply(TEMPLATES.consultation[0], target, 'fr');
    expect(fr.body).toMatch(/^Bonjour Amina,/);
    expect(fr.body).toContain('Cordialement');

    const decline = fillReply(TEMPLATES.application[1], { type: 'application', data: { name: 'Paul', jobTitle: 'Farm hand' }, siteUrl: SITE }, 'en');
    expect(decline.body).toContain('https://example.org/training');
    expect(decline.subject).toBe('Your application: Farm hand — PoultryPath');
  });

  it('greets without a name when there is none (job posts)', () => {
    const { body } = fillReply(TEMPLATES.job[0], { type: 'job', data: { title: 'Poultry attendant' }, siteUrl: SITE }, 'en');
    expect(body).toMatch(/^Hello,\n/);
    expect(body).toContain('“Poultry attendant”');
  });

  it('every template has text in both languages, and no placeholder is left unfilled', () => {
    for (const [type, list] of Object.entries(TEMPLATES)) {
      for (const t of list) {
        for (const lang of ['en', 'fr'] as const) {
          const out = fillReply(t, { type: type as keyof typeof TEMPLATES, data: { name: 'A B', title: 'T', jobTitle: 'J', courseTitle: 'C' }, serviceName: 'S', siteUrl: SITE }, lang);
          expect(out.subject).not.toMatch(/\{\w+\}/);
          expect(out.body).not.toMatch(/\{\w+\}/);
        }
      }
    }
  });

  it('replies in the language the person used', () => {
    expect(replyLang({ language: 'French' })).toBe('fr');
    expect(replyLang({ language: 'English' })).toBe('en');
    expect(replyLang({})).toBe('en');
  });
});

describe('reply contact details', () => {
  it('turns phone numbers into the WhatsApp format, assuming Cameroon without a country code', () => {
    expect(replyPhone({ phone: '+237 6 99 13 36 54' })).toBe('237699133654');
    expect(replyPhone({ phone: '699 13 36 54' })).toBe('237699133654');
    expect(replyPhone({ phone: '00237699133654' })).toBe('237699133654');
    expect(replyPhone({ phone: '+33 6 12 34 56 78' })).toBe('33612345678');
    expect(replyPhone({ phone: '12' })).toBeNull();
    expect(replyPhone({})).toBeNull();
    // Job posts keep one free-text "contact" field.
    expect(replyPhone({ contact: 'Call 677 12 34 56' })).toBe('237677123456');
    expect(replyPhone({ contact: 'jobs@farm.cm' })).toBeNull();
  });

  it('finds an email address in the email or contact field', () => {
    expect(replyEmail({ email: 'a@b.cm' })).toBe('a@b.cm');
    expect(replyEmail({ contact: 'Write to Jean (jean@ferme.cm) or call' })).toBe('jean@ferme.cm');
    expect(replyEmail({ contact: '677123456' })).toBeNull();
  });

  it('builds WhatsApp and email links with the text encoded', () => {
    expect(whatsappReplyUrl('237699133654', 'Hi & bye')).toBe('https://wa.me/237699133654?text=Hi%20%26%20bye');
    expect(emailReplyUrl('a@b.cm', 'S', 'L1\nL2')).toBe('mailto:a@b.cm?subject=S&body=L1%0AL2');
  });
});

describe('inbox search text', () => {
  it('includes every field, list items, notes and extra text, lower-cased', () => {
    const text = searchText({ name: 'Amina', animals: ['Poultry', 'Pigs'], phone: '677' }, 'Called Monday', 'Start-Up');
    for (const word of ['amina', 'pigs', '677', 'called monday', 'start-up']) expect(text).toContain(word);
  });
});
