/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import { formatConfirmation, formatEmail } from './emailFormat';
import { isAcceptableImage } from './gallery';

const modules = import.meta.glob('./**/!(*.test).ts');
const PASSWORD = 'test-password-123';

const consultation = { name: 'Ama Mensah', phone: '+233 20 000 0000', service: 'startup', animals: 'Goats', message: 'Starting a 50-doe goat farm' };
const job = {
  title: 'Farm Attendant', farm: 'Test Farm', location: 'Kumasi', type: 'Full-time' as const,
  experience: 'No experience' as const, trainingProvided: true, animals: ['Pigs', 'Goats', 'Pigs'] as ('Pigs' | 'Goats')[], description: 'Daily care',
  requirements: ['Punctual', '  '], contact: 'owner@testfarm.example',
};

/** Error payload thrown by a ConvexError in a mutation. */
async function errorData(p: Promise<unknown>) {
  try {
    await p;
  } catch (err) {
    return JSON.parse((err as Error).message) as { message: string; fields?: Record<string, string> };
  }
  throw new Error('Expected the call to fail');
}

let t: ReturnType<typeof convexTest>;
beforeEach(() => {
  // Fake timers keep scheduled email actions from running in the background.
  vi.useFakeTimers();
  vi.stubEnv('ADMIN_PASSWORD', PASSWORD);
  t = convexTest(schema, modules);
});
afterEach(async () => {
  // Let email actions already started by this test finish, so they can't write during the next one.
  await t.finishInProgressScheduledFunctions();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const all = () => t.run((ctx) => ctx.db.query('submissions').collect());
const signIn = async () => {
  const r = await t.mutation(api.admin.login, { password: PASSWORD });
  if (!r.ok) throw new Error(r.error);
  return r.token;
};

describe('public forms', () => {
  it('stores a consultation and schedules an email', async () => {
    await t.mutation(api.forms.submitConsultation, consultation);
    const [row] = await all();
    expect(row).toMatchObject({ type: 'consultation', status: 'new', data: { name: 'Ama Mensah', email: '', animals: 'Goats' } });
    const scheduled = await t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect());
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0].name).toContain('notify');
  });

  it('requires a phone number or email', async () => {
    const err = await errorData(t.mutation(api.forms.submitConsultation, { ...consultation, phone: '' }));
    expect(err.fields?.phone).toBeTruthy();
    expect(await all()).toHaveLength(0);
  });

  it('reports every invalid field at once', async () => {
    const err = await errorData(t.mutation(api.forms.submitApplication, {
      jobId: 'x', jobTitle: 'X', name: ' ', phone: '1', experience: 'Experienced', email: 'not-an-email',
    }));
    expect(Object.keys(err.fields ?? {}).sort()).toEqual(['email', 'name']);
  });

  it('silently drops honeypot submissions', async () => {
    const r = await t.mutation(api.forms.submitConsultation, { ...consultation, website: 'http://spam.example' });
    expect(r.ok).toBe(true);
    expect(await all()).toHaveLength(0);
  });

  it('caps submissions per form to stop floods', async () => {
    await t.run((ctx) => ctx.db.insert('rateLimits', { key: 'form:enrolment', windowStart: Date.now(), count: 100 }));
    const err = await errorData(t.mutation(api.forms.submitEnrolment, { courseId: 'intro', courseTitle: 'Foundations', name: 'Kofi', phone: '123' }));
    expect(err.message).toMatch(/try again/);
  });
});

describe('job moderation', () => {
  it('lists jobs only after approval, without the employer contact', async () => {
    await t.mutation(api.forms.submitJob, job);
    expect(await t.query(api.jobs.listApproved, {})).toHaveLength(0);

    const token = await signIn();
    const [row] = await all();
    expect(row.status).toBe('pending');
    expect(row.data.requirements).toEqual(['Punctual']);
    await t.mutation(api.admin.setStatus, { token, id: row._id, status: 'approved' });

    const jobs = await t.query(api.jobs.listApproved, {});
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ id: `job-${row._id}`, title: 'Farm Attendant', animals: ['Pigs', 'Goats'] });
    expect(jobs[0]).not.toHaveProperty('contact');
  });

  it('rejects statuses that do not fit the type', async () => {
    await t.mutation(api.forms.submitJob, job);
    const token = await signIn();
    const [row] = await all();
    const err = await errorData(t.mutation(api.admin.setStatus, { token, id: row._id, status: 'handled' }));
    expect(err.message).toMatch(/pending, approved, rejected/);
  });
});

describe('admin', () => {
  it('rejects wrong passwords and invalid sessions', async () => {
    expect(await t.mutation(api.admin.login, { password: 'wrong' })).toEqual({ ok: false, error: 'Wrong password.' });
    expect(await t.query(api.admin.list, { token: 'bogus' })).toBeNull();
    await t.mutation(api.forms.submitJob, job);
    const [row] = await all();
    const err = await errorData(t.mutation(api.admin.remove, { token: 'bogus', id: row._id }));
    expect(err.message).toMatch(/sign in/);
  });

  it('locks out after 10 failed attempts, even with the right password', async () => {
    for (let i = 0; i < 10; i++) await t.mutation(api.admin.login, { password: 'wrong' });
    const r = await t.mutation(api.admin.login, { password: PASSWORD });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(/Too many/);
  });

  it('expires sessions and signs out', async () => {
    const token = await signIn();
    expect(await t.query(api.admin.list, { token })).toEqual([]);
    vi.advanceTimersByTime(13 * 60 * 60_000);
    expect(await t.query(api.admin.list, { token })).toBeNull();

    const token2 = await signIn();
    await t.mutation(api.admin.logout, { token: token2 });
    expect(await t.query(api.admin.list, { token: token2 })).toBeNull();
  });

  it('is disabled when no password is configured', async () => {
    vi.stubEnv('ADMIN_PASSWORD', '');
    const r = await t.mutation(api.admin.login, { password: '' });
    expect(!r.ok && r.error).toMatch(/disabled/);
  });

  it('lists newest first, updates and deletes', async () => {
    await t.mutation(api.forms.submitConsultation, consultation);
    vi.advanceTimersByTime(1000);
    await t.mutation(api.forms.submitEnrolment, { courseId: 'intro', courseTitle: 'Foundations', name: 'Kofi', phone: '123' });
    const token = await signIn();

    const items = (await t.query(api.admin.list, { token }))!;
    expect(items.map((i) => i.type)).toEqual(['enrolment', 'consultation']);

    await t.mutation(api.admin.setStatus, { token, id: items[0].id, status: 'handled' });
    await t.mutation(api.admin.remove, { token, id: items[1].id });
    const after = (await t.query(api.admin.list, { token }))!;
    expect(after).toHaveLength(1);
    expect(after[0].status).toBe('handled');
  });

  it('cleanup removes expired sessions', async () => {
    await signIn();
    vi.advanceTimersByTime(13 * 60 * 60_000);
    await t.mutation(internal.admin.cleanup, {});
    expect(await t.run((ctx) => ctx.db.query('adminSessions').collect())).toHaveLength(0);
  });
});

describe('notification email', () => {
  it('formats a readable subject and body with reply-to', () => {
    const email = formatEmail(
      { type: 'consultation', submittedAt: Date.UTC(2026, 10, 12), data: { name: 'Ama', email: 'ama@example.com', contactMethod: 'WhatsApp' } },
      'https://poultrypath.example/admin',
    );
    expect(email.subject).toBe('New consultation request — Ama');
    expect(email.text).toContain('Preferred contact: WhatsApp');
    expect(email.text).toContain('https://poultrypath.example/admin');
    expect(email.replyTo).toBe('ama@example.com');
  });
});

describe('languages', () => {
  it('returns validation messages in French when asked', async () => {
    const err = await errorData(t.mutation(api.forms.submitConsultation, { ...consultation, name: ' ', phone: '', lang: 'fr' }));
    expect(err.message).toBe('Veuillez vérifier les champs signalés.');
    expect(err.fields?.name).toBe('Nom : champ obligatoire.');
    expect(err.fields?.phone).toBe('Veuillez indiquer un numéro de téléphone ou un e-mail.');
  });

  it('defaults to English and records the visitor language on each submission', async () => {
    const err = await errorData(t.mutation(api.forms.submitEnrolment, { courseId: 'x', courseTitle: 'X', name: '', phone: '1' }));
    expect(err.fields?.name).toBe('Name is required.');

    await t.mutation(api.forms.submitConsultation, { ...consultation, lang: 'fr' });
    await t.mutation(api.forms.submitConsultation, consultation);
    const languages = (await all()).map((s) => s.data.language).sort();
    expect(languages).toEqual(['English', 'French']);
  });
});

describe('news', () => {
  const article = { titleEn: 'Hello', summaryEn: '', bodyEn: 'First paragraph.\n\nSecond.', titleFr: '', summaryFr: '', bodyFr: '' };

  it('shows only published articles to visitors', async () => {
    const token = await signIn();
    const id = await t.mutation(api.news.save, { token, publish: false, ...article });
    expect(await t.query(api.news.listPublished, {})).toEqual([]);
    expect(await t.query(api.news.get, { id })).toBeNull();

    await t.mutation(api.news.setPublished, { token, id, published: true });
    const [listed] = await t.query(api.news.listPublished, {});
    expect(listed).toMatchObject({ id, titleEn: 'Hello', summaryEn: 'First paragraph.' });
    expect(await t.query(api.news.get, { id })).toMatchObject({ bodyEn: 'First paragraph.\n\nSecond.' });

    // Unpublishing hides it again but keeps the original publication date.
    const firstDate = listed.publishedAt;
    await t.mutation(api.news.setPublished, { token, id, published: false });
    expect(await t.query(api.news.get, { id })).toBeNull();
    vi.setSystemTime(Date.now() + 60_000);
    await t.mutation(api.news.setPublished, { token, id, published: true });
    expect((await t.query(api.news.listPublished, {}))[0].publishedAt).toBe(firstDate);
  });

  it('returns null for malformed article ids', async () => {
    expect(await t.query(api.news.get, { id: 'not-an-id' })).toBeNull();
  });

  it('requires an admin session and an English title and article', async () => {
    const err = await errorData(t.mutation(api.news.save, { token: 'bogus', publish: true, ...article }));
    expect(err.message).toMatch(/sign in/);

    const token = await signIn();
    const invalid = await errorData(t.mutation(api.news.save, { token, publish: true, ...article, titleEn: ' ', bodyEn: '', titleFr: 'Bonjour' }));
    expect(Object.keys(invalid.fields ?? {}).sort()).toEqual(['bodyEn', 'bodyFr', 'titleEn']);
  });
});

describe('services and courses (catalog)', () => {
  const bi = (en: string, fr = en) => ({ en, fr });
  const service = (slug: string) => ({
    slug, icon: 'Wheat', title: bi(`Service ${slug}`), summary: bi('Summary'), features: { en: ['One'], fr: ['Un'] },
    link: `/contact?service=${slug}`, linkLabel: bi('Talk to us'),
  });
  const course = (slug: string, extra: Record<string, unknown> = {}) => ({
    slug, animal: 'Poultry', level: 'Beginner', format: 'Hybrid', title: bi(`Course ${slug}`), duration: bi('2 weeks', '2 semaines'),
    audience: bi('Beginners'), description: bi('About it'), modules: { en: ['Basics', '  '], fr: ['Bases'] }, ...extra,
  });

  it('starts empty, so the site uses its built-in lists', async () => {
    expect(await t.query(api.catalog.listServices, {})).toEqual([]);
    expect(await t.query(api.catalog.listCourses, {})).toEqual([]);
  });

  it('needs an admin session to change anything', async () => {
    const err = await errorData(t.mutation(api.catalog.seed, { token: 'nope', services: [service('a')], courses: [] }));
    expect(err.message).toMatch(/sign in/);
    expect(await t.query(api.catalog.adminList, { token: 'nope' })).toBeNull();
  });

  it('seeds once, in order, and serves the public shape', async () => {
    const token = await signIn();
    await t.mutation(api.catalog.seed, { token, services: [service('a'), service('b')], courses: [course('c')] });
    // A second seed must not duplicate anything.
    await t.mutation(api.catalog.seed, { token, services: [service('x')], courses: [course('y')] });
    const services = await t.query(api.catalog.listServices, {});
    expect(services.map((s) => s.id)).toEqual(['a', 'b']);
    expect(services[0]).not.toHaveProperty('order');
    const [c] = await t.query(api.catalog.listCourses, {});
    expect(c).toMatchObject({ id: 'c', modules: { en: ['Basics'], fr: ['Bases'] } });
  });

  it('validates fields and reports them by editor key', async () => {
    const token = await signIn();
    await t.mutation(api.catalog.saveService, { token, service: service('taken') });
    const err = await errorData(t.mutation(api.catalog.saveService, {
      token, service: { ...service('taken'), title: bi('', 'Titre'), link: 'javascript:alert(1)' },
    }));
    expect(Object.keys(err.fields ?? {}).sort()).toEqual(['link', 'slug', 'title.en']);
    const bad = await errorData(t.mutation(api.catalog.saveCourse, {
      token, course: course('Bad Slug', { animal: 'Dragons', nextIntake: '2027-13-45' }),
    }));
    expect(Object.keys(bad.fields ?? {}).sort()).toEqual(['animal', 'nextIntake', 'slug']);
  });

  it('stores intake date and price, and clears them again', async () => {
    const token = await signIn();
    const id = await t.mutation(api.catalog.saveCourse, { token, course: course('dated', { nextIntake: '2027-01-15', price: bi('25 000 FCFA', '') }) });
    expect((await t.query(api.catalog.listCourses, {}))[0]).toMatchObject({ nextIntake: '2027-01-15', price: bi('25 000 FCFA') });
    await t.mutation(api.catalog.saveCourse, { token, id, course: course('dated') });
    const [after] = await t.query(api.catalog.listCourses, {});
    expect(after).not.toHaveProperty('nextIntake');
    expect(after).not.toHaveProperty('price');
  });

  it('reorders and deletes', async () => {
    const token = await signIn();
    await t.mutation(api.catalog.seed, { token, services: [service('a'), service('b'), service('c')], courses: [] });
    const rows = (await t.query(api.catalog.adminList, { token }))!.services;
    await t.mutation(api.catalog.move, { token, table: 'services', id: rows[2]._id, direction: 'up' });
    expect((await t.query(api.catalog.listServices, {})).map((s) => s.id)).toEqual(['a', 'c', 'b']);
    await t.mutation(api.catalog.remove, { token, id: rows[0]._id });
    expect((await t.query(api.catalog.listServices, {})).map((s) => s.id)).toEqual(['c', 'b']);
  });
});

describe('inquiry notes and follow-ups', () => {
  it('saves and clears a note and follow-up date', async () => {
    const token = await signIn();
    await t.mutation(api.forms.submitConsultation, consultation);
    const [row] = await all();
    await t.mutation(api.admin.setNotes, { token, id: row._id, notes: '  Called, sending quote ', followUp: '2027-01-10' });
    let [item] = (await t.query(api.admin.list, { token }))!;
    expect(item).toMatchObject({ notes: 'Called, sending quote', followUp: '2027-01-10' });
    await t.mutation(api.admin.setNotes, { token, id: row._id, notes: '', followUp: '' });
    [item] = (await t.query(api.admin.list, { token }))!;
    expect(item).toMatchObject({ notes: '', followUp: '' });
    const err = await errorData(t.mutation(api.admin.setNotes, { token, id: row._id, notes: '', followUp: 'tomorrow' }));
    expect(err.message).toMatch(/date/);
  });
});

describe('page-view stats', () => {
  it('counts views per page and day, ignoring admin and junk paths', async () => {
    for (const path of ['/', '/training', '/training/', '/admin', '/<script>', '/Training']) {
      await t.mutation(api.stats.recordView, { path });
    }
    const token = await signIn();
    const rows = (await t.query(api.stats.views, { token, days: 7 }))!;
    const byPath = Object.fromEntries(rows.map((r) => [r.path, r.count]));
    expect(byPath).toEqual({ '/': 1, '/training': 3 });
    expect(await t.query(api.stats.views, { token: 'nope', days: 7 })).toBeNull();
  });
});

describe('testimonials', () => {
  it('shows only published ones publicly', async () => {
    const token = await signIn();
    const base = { name: 'Awa', roleEn: 'Pig farmer', roleFr: '', quoteEn: 'Great help.', quoteFr: '' };
    const id = await t.mutation(api.testimonials.save, { token, published: false, ...base });
    expect(await t.query(api.testimonials.listPublished, {})).toHaveLength(0);
    await t.mutation(api.testimonials.setPublished, { token, id, published: true });
    expect(await t.query(api.testimonials.listPublished, {})).toMatchObject([{ name: 'Awa', quoteEn: 'Great help.' }]);
    const err = await errorData(t.mutation(api.testimonials.save, { token, published: true, ...base, name: ' ' }));
    expect(err.fields?.name).toBeTruthy();
  });
});

describe('gallery', () => {
  it('only accepts images up to 10 MB', () => {
    expect(isAcceptableImage({ contentType: 'image/webp', size: 300_000 })).toBe(true);
    expect(isAcceptableImage({ contentType: 'image/jpeg', size: 11 * 1024 * 1024 })).toBe(false);
    expect(isAcceptableImage({ contentType: 'application/pdf', size: 1000 })).toBe(false);
    expect(isAcceptableImage({ size: 1000 })).toBe(false);
  });

  // convex-test doesn't record file types, so only the rejection path can run here.
  it('rejects other files and deletes them', async () => {
    const token = await signIn();
    const text = await t.run((ctx) => ctx.storage.store(new Blob(['hello'], { type: 'text/plain' })));
    const result = await t.mutation(api.gallery.add, { token, storageId: text, captionEn: '', captionFr: '' });
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/image/) });
    expect(await t.run((ctx) => ctx.storage.getUrl(text))).toBeNull();
  });
});

describe('confirmation email', () => {
  const enrolment = { type: 'enrolment' as const, data: { name: 'Kofi Mensah', email: 'kofi@example.com', courseTitle: 'Feed Milling', language: 'French' } };

  it('is written in the visitor’s language with intake and price', () => {
    const c = formatConfirmation(enrolment, { nextIntake: '2999-01-15', price: '25 000 FCFA' })!;
    expect(c.to).toBe('kofi@example.com');
    expect(c.subject).toContain('Inscription reçue');
    expect(c.text).toContain('Bonjour Kofi');
    expect(c.text).toContain('15 janvier 2999');
    expect(c.text).toContain('25 000 FCFA');
  });

  it('is skipped without an email or for job posts, and hides past dates', () => {
    expect(formatConfirmation({ ...enrolment, data: { ...enrolment.data, email: '' } })).toBeNull();
    expect(formatConfirmation({ type: 'job', data: { email: 'x@example.com' } })).toBeNull();
    const c = formatConfirmation({ ...enrolment, data: { ...enrolment.data, language: 'English' } }, { nextIntake: '2000-01-01' })!;
    expect(c.text).not.toContain('2000');
    expect(c.text).toContain('next intake');
  });
});

describe('follow-up reminder', () => {
  const sub = (name: string, followUp?: string, notes?: string) => ({
    type: 'consultation' as const, status: 'new', data: { name, phone: '123', service: 'feedmill' }, followUp, notes,
  });

  it('lists due and overdue follow-ups, most overdue first, and skips the rest', async () => {
    const { formatFollowUpReminder } = await import('./emailFormat');
    const email = formatFollowUpReminder([sub('Later', '2026-12-01'), sub('Today', '2026-11-26', 'Send quote'), sub('Late', '2026-11-20'), sub('None')], '2026-11-26', 'https://x.example/admin')!;
    expect(email.subject).toBe('Follow-ups for today: 2 (1 overdue) — PoultryPath');
    expect(email.text.indexOf('Late')).toBeLessThan(email.text.indexOf('Today'));
    expect(email.text).toContain('Overdue by 6 days');
    expect(email.text).toContain('Note: Send quote');
    expect(email.text).not.toContain('Later');
    expect(formatFollowUpReminder([sub('Later', '2026-12-01')], '2026-11-26')).toBeNull();
  });

  it('finds due submissions through the index', async () => {
    const token = await signIn();
    await t.mutation(api.forms.submitConsultation, consultation);
    await t.mutation(api.forms.submitConsultation, { ...consultation, name: 'Kofi' });
    const [a, b] = await all();
    await t.mutation(api.admin.setNotes, { token, id: a._id, notes: '', followUp: '2026-11-20' });
    await t.mutation(api.admin.setNotes, { token, id: b._id, notes: '', followUp: '2026-12-20' });
    const due = await t.query(internal.forms.dueFollowUps, { today: '2026-11-26' });
    expect(due.map((d) => d._id)).toEqual([a._id]);
  });

  it('uses the date in Cameroon', async () => {
    const { businessToday } = await import('./emailFormat');
    // 23:30 UTC on the 25th is already 00:30 on the 26th in Douala (UTC+1).
    expect(businessToday(new Date(Date.UTC(2026, 10, 25, 23, 30)))).toBe('2026-11-26');
  });
});

describe('browser error reports', () => {
  const report = (message: string, stack = `Error: ${message}\n    at render (https://site.example/assets/News-abc.js:12:34)`) =>
    t.mutation(api.errors.report, { message, stack, path: '/news', userAgent: 'Mozilla/5.0 Chrome/131' });
  const alerts = async () => (await t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect())).filter((f) => f.name.includes('errorAlert'));

  it('groups repeats of the same error and alerts only once', async () => {
    await report('Cannot read properties of undefined (reading "title")');
    // Same error, different line numbers after a rebuild: still the same group.
    await report('Cannot read properties of undefined (reading "title")', 'Error: x\n    at render (https://site.example/assets/News-def.js:99:1)');
    await report('Another failure');
    const token = await signIn();
    const rows = (await t.query(api.errors.adminList, { token }))!;
    expect(rows.map((r) => r.count).sort()).toEqual([1, 2]);
    expect(await alerts()).toHaveLength(2);
  });

  it('ignores noise from extensions and cross-origin scripts', async () => {
    await report('Script error.');
    await report('Boom', 'Error: Boom\n    at x (chrome-extension://abcdef/content.js:1:1)');
    await report('ResizeObserver loop completed with undelivered notifications.');
    const token = await signIn();
    expect(await t.query(api.errors.adminList, { token })).toEqual([]);
  });

  it('caps alert emails at 10 a day', async () => {
    for (let i = 0; i < 12; i++) await report(`Different error ${'x'.repeat(i)}`);
    expect(await alerts()).toHaveLength(10);
  });

  it('only admins can see or resolve errors', async () => {
    await report('Oops');
    expect(await t.query(api.errors.adminList, { token: 'nope' })).toBeNull();
    const err = await errorData(t.mutation(api.errors.resolve, { token: 'nope' }));
    expect(err.message).toMatch(/sign in/);
    const token = await signIn();
    await t.mutation(api.errors.resolve, { token });
    expect(await t.query(api.errors.adminList, { token })).toEqual([]);
  });
});
