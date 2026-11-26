import { ConvexError, v, type Infer } from 'convex/values';
import { internalQuery, mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';
import type { Doc, Id } from './_generated/dataModel';
import { requireAdmin, sessionValid } from './admin';
import { courseFields, serviceFields } from './schema';
import { COURSE_CATEGORIES, FORMATS, LEVELS } from './catalogRules';
import { FieldChecker } from './lib';

/**
 * Services and training courses, edited from Admin (/admin → Services /
 * Courses). Visitors read them through listServices / listCourses. An empty
 * table means "not edited yet": the site then uses its built-in list, and
 * Admin's "Start editing" button copies that list here with `seed`.
 *
 * Validation errors use the editor's field keys ("title.en", "slug", ...) so
 * Admin can show each message next to its field.
 */

const { order: _so, ...serviceInputFields } = serviceFields;
const { order: _co, ...courseInputFields } = courseFields;
const serviceInput = v.object(serviceInputFields);
const courseInput = v.object(courseInputFields);
type ServiceInput = Infer<typeof serviceInput>;
type CourseInput = Infer<typeof courseInput>;
type Table = 'services' | 'courses';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ITEMS = 12;

function text(c: FieldChecker, key: string, value: string | undefined, max: number, label: string, required = true) {
  const s = (value ?? '').trim();
  if (required && !s) c.fail(key, `${label} is required.`);
  else if (s.length > max) c.fail(key, `${label} must be ${max} characters or fewer.`);
  return s;
}

function bilingual(c: FieldChecker, key: string, value: { en: string; fr: string }, max: number, label: string) {
  return { en: text(c, `${key}.en`, value.en, max, `${label} (English)`), fr: text(c, `${key}.fr`, value.fr, max, `${label} (French)`) };
}

function list(c: FieldChecker, key: string, value: { en: string[]; fr: string[] }, label: string) {
  const clean = (items: string[], lang: 'en' | 'fr', name: string) => {
    const out = items.map((s) => s.trim()).filter(Boolean);
    if (out.length === 0) c.fail(`${key}.${lang}`, `Add at least one ${label} (${name}).`);
    else if (out.length > MAX_ITEMS) c.fail(`${key}.${lang}`, `At most ${MAX_ITEMS} lines.`);
    else if (out.some((s) => s.length > 200)) c.fail(`${key}.${lang}`, 'Each line must be 200 characters or fewer.');
    return out;
  };
  return { en: clean(value.en, 'en', 'English'), fr: clean(value.fr, 'fr', 'French') };
}

async function checkSlug(ctx: MutationCtx, c: FieldChecker, table: Table, slug: string, id?: Id<Table>) {
  const s = slug.trim().toLowerCase();
  if (!SLUG_RE.test(s) || s.length > 40) {
    c.fail('slug', 'Use lowercase letters, numbers and dashes only, e.g. "feed-mill".');
    return s;
  }
  const clash = await ctx.db.query(table).withIndex('by_slug', (q) => q.eq('slug', s)).first();
  if (clash && clash._id !== id) c.fail('slug', 'Another item already uses this id.');
  return s;
}

async function cleanService(ctx: MutationCtx, s: ServiceInput, id?: Id<'services'>) {
  const c = new FieldChecker('en');
  const link = text(c, 'link', s.link, 200, 'Button link');
  if (link && !/^(\/|https:\/\/)/.test(link)) c.fail('link', 'Start with "/" for a page on this site, or "https://".');
  const clean = {
    slug: await checkSlug(ctx, c, 'services', s.slug, id),
    icon: text(c, 'icon', s.icon, 40, 'Icon'),
    title: bilingual(c, 'title', s.title, 100, 'Title'),
    summary: bilingual(c, 'summary', s.summary, 400, 'Summary'),
    features: list(c, 'features', s.features, 'feature'),
    link,
    linkLabel: bilingual(c, 'linkLabel', s.linkLabel, 60, 'Button text'),
  };
  c.throwIfInvalid();
  return clean;
}

async function cleanCourse(ctx: MutationCtx, s: CourseInput, id?: Id<'courses'>) {
  const c = new FieldChecker('en');
  const oneOf = (key: string, value: string, options: readonly string[], label: string) => {
    if (!options.includes(value)) c.fail(key, `Choose a ${label}.`);
    return value;
  };
  const nextIntake = (s.nextIntake ?? '').trim();
  if (nextIntake && (!DATE_RE.test(nextIntake) || Number.isNaN(Date.parse(nextIntake)))) c.fail('nextIntake', 'Use a valid date.');
  const priceEn = text(c, 'price.en', s.price?.en, 60, 'Price (English)', false);
  const priceFr = text(c, 'price.fr', s.price?.fr, 60, 'Price (French)', false);
  const clean = {
    slug: await checkSlug(ctx, c, 'courses', s.slug, id),
    animal: oneOf('animal', s.animal, COURSE_CATEGORIES, 'category'),
    level: oneOf('level', s.level, LEVELS, 'level'),
    format: oneOf('format', s.format, FORMATS, 'format'),
    title: bilingual(c, 'title', s.title, 120, 'Title'),
    duration: bilingual(c, 'duration', s.duration, 40, 'Duration'),
    audience: bilingual(c, 'audience', s.audience, 120, 'Audience'),
    description: bilingual(c, 'description', s.description, 400, 'Description'),
    modules: list(c, 'modules', s.modules, 'module'),
    icon: text(c, 'icon', s.icon, 40, 'Icon', false) || undefined,
    nextIntake: nextIntake || undefined,
    // A price in English only is used for French too (amounts rarely need translating).
    price: priceEn || priceFr ? { en: priceEn || priceFr, fr: priceFr || priceEn } : undefined,
  };
  c.throwIfInvalid();
  return clean;
}

async function sorted<T extends Table>(ctx: QueryCtx, table: T) {
  return (await ctx.db.query(table).withIndex('by_order').take(200)) as Doc<T>[];
}

const publicService = ({ slug, icon, title, summary, features, link, linkLabel }: Doc<'services'>) =>
  ({ id: slug, icon, title, summary, features, link, linkLabel });
const publicCourse = ({ _id, _creationTime, slug, order, ...rest }: Doc<'courses'>) => ({ id: slug, ...rest });

/** Services in display order; empty until Admin starts editing. */
export const listServices = query({
  args: {},
  handler: async (ctx) => (await sorted(ctx, 'services')).map(publicService),
});

/** Courses in display order; empty until Admin starts editing. */
export const listCourses = query({
  args: {},
  handler: async (ctx) => (await sorted(ctx, 'courses')).map(publicCourse),
});

/** Admin view: both lists with their database ids. Null for an invalid session. */
export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!(await sessionValid(ctx, token))) return null;
    return { services: await sorted(ctx, 'services'), courses: await sorted(ctx, 'courses') };
  },
});

/**
 * Copies the site's built-in services and courses into the database so they
 * can be edited. A table that already has rows is left alone.
 */
export const seed = mutation({
  args: { token: v.string(), services: v.array(serviceInput), courses: v.array(courseInput) },
  handler: async (ctx, { token, services, courses }) => {
    await requireAdmin(ctx, token);
    if (!(await ctx.db.query('services').first())) {
      for (const [order, s] of services.entries()) await ctx.db.insert('services', { ...(await cleanService(ctx, s)), order });
    }
    if (!(await ctx.db.query('courses').first())) {
      for (const [order, s] of courses.entries()) await ctx.db.insert('courses', { ...(await cleanCourse(ctx, s)), order });
    }
  },
});

async function nextOrder(ctx: MutationCtx, table: Table) {
  const last = await ctx.db.query(table).withIndex('by_order').order('desc').first();
  return last ? last.order + 1 : 0;
}

/** Creates (no id) or updates a service. New ones go at the end. */
export const saveService = mutation({
  args: { token: v.string(), id: v.optional(v.id('services')), service: serviceInput },
  handler: async (ctx, { token, id, service }) => {
    await requireAdmin(ctx, token);
    const clean = await cleanService(ctx, service, id);
    if (!id) return await ctx.db.insert('services', { ...clean, order: await nextOrder(ctx, 'services') });
    if (!(await ctx.db.get(id))) throw new ConvexError({ message: 'This service no longer exists.' });
    await ctx.db.patch(id, clean);
    return id;
  },
});

/** Creates (no id) or updates a course. New ones go at the end. */
export const saveCourse = mutation({
  args: { token: v.string(), id: v.optional(v.id('courses')), course: courseInput },
  handler: async (ctx, { token, id, course }) => {
    await requireAdmin(ctx, token);
    const clean = await cleanCourse(ctx, course, id);
    if (!id) return await ctx.db.insert('courses', { ...clean, order: await nextOrder(ctx, 'courses') });
    const existing = await ctx.db.get(id);
    if (!existing) throw new ConvexError({ message: 'This course no longer exists.' });
    // replace (not patch) so cleared optional fields (date, price, icon) are removed.
    await ctx.db.replace(id, { ...clean, order: existing.order });
    return id;
  },
});

const anyId = v.union(v.id('services'), v.id('courses'));

export const remove = mutation({
  args: { token: v.string(), id: anyId },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    if (await ctx.db.get(id)) await ctx.db.delete(id);
  },
});

/** Swaps an item with its neighbour above or below. */
export const move = mutation({
  args: { token: v.string(), table: v.union(v.literal('services'), v.literal('courses')), id: anyId, direction: v.union(v.literal('up'), v.literal('down')) },
  handler: async (ctx, { token, table, id, direction }) => {
    await requireAdmin(ctx, token);
    const rows = await sorted(ctx, table);
    const i = rows.findIndex((r) => r._id === id);
    const j = direction === 'up' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= rows.length) return;
    // Renumber everything so duplicate or missing order values can't stick.
    rows.splice(j, 0, ...rows.splice(i, 1));
    for (const [order, row] of rows.entries()) if (row.order !== order) await ctx.db.patch(row._id, { order });
  },
});

/** Service name, and a course's next intake and price, for confirmation emails (see notify.ts). */
export const confirmationExtras = internalQuery({
  args: { service: v.string(), course: v.string(), lang: v.union(v.literal('en'), v.literal('fr')) },
  handler: async (ctx, { service, course, lang }) => {
    const s = service ? await ctx.db.query('services').withIndex('by_slug', (q) => q.eq('slug', service)).first() : null;
    const c = course ? await ctx.db.query('courses').withIndex('by_slug', (q) => q.eq('slug', course)).first() : null;
    return { serviceTitle: s?.title[lang], nextIntake: c?.nextIntake, price: c?.price?.[lang] };
  },
});
