import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

/** Text in English and French. */
const bilingual = v.object({ en: v.string(), fr: v.string() });
const bilingualList = v.object({ en: v.array(v.string()), fr: v.array(v.string()) });

/** A service card (Services page, Home, Contact form). `slug` is its id in links and form submissions. */
export const serviceFields = {
  slug: v.string(),
  icon: v.string(),
  title: bilingual,
  summary: bilingual,
  features: bilingualList,
  link: v.string(),
  linkLabel: bilingual,
  order: v.number(),
};

/** A training course. `animal` is its category (see catalogRules.ts). */
export const courseFields = {
  slug: v.string(),
  animal: v.string(),
  level: v.string(),
  format: v.string(),
  title: bilingual,
  duration: bilingual,
  audience: bilingual,
  description: bilingual,
  modules: bilingualList,
  icon: v.optional(v.string()),
  /** YYYY-MM-DD */
  nextIntake: v.optional(v.string()),
  price: v.optional(bilingual),
  order: v.number(),
};

export const submissionType = v.union(
  v.literal('consultation'),
  v.literal('application'),
  v.literal('enrolment'),
  v.literal('job'),
);

export default defineSchema({
  /**
   * Every form submission. `data` holds the validated form fields (checked in
   * forms.ts before insert), so adding a form field needs no schema change.
   */
  submissions: defineTable({
    type: submissionType,
    status: v.string(),
    data: v.any(),
    submittedAt: v.number(),
    /** Row id from the old SQLite database, for imported submissions. */
    legacyId: v.optional(v.number()),
    /** Private admin note, e.g. "Called 3 Dec, sending quote". */
    notes: v.optional(v.string()),
    /** Date to follow up, YYYY-MM-DD. */
    followUp: v.optional(v.string()),
  })
    .index('by_submittedAt', ['submittedAt'])
    .index('by_type_status', ['type', 'status', 'submittedAt'])
    .index('by_legacyId', ['legacyId'])
    .index('by_followUp', ['followUp']),

  /**
   * News articles written in the admin page. French fields may be left empty;
   * the site then shows the English text to French visitors.
   */
  news: defineTable({
    titleEn: v.string(),
    titleFr: v.string(),
    summaryEn: v.string(),
    summaryFr: v.string(),
    bodyEn: v.string(),
    bodyFr: v.string(),
    status: v.union(v.literal('draft'), v.literal('published')),
    /** Set the first time an article is published; shown as its date. */
    publishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index('by_status_publishedAt', ['status', 'publishedAt']),

  /**
   * Services and training courses, edited in Admin. While a table is empty the
   * site shows the built-in list from src/data/content.ts; Admin copies that
   * list here the first time someone starts editing.
   */
  services: defineTable(serviceFields).index('by_order', ['order']).index('by_slug', ['slug']),
  courses: defineTable(courseFields).index('by_order', ['order']).index('by_slug', ['slug']),

  /**
   * Testimonials written in Admin. They're shown together with the ones in
   * content/testimonials/. French fields are optional.
   */
  testimonials: defineTable({
    name: v.string(),
    roleEn: v.string(),
    roleFr: v.string(),
    quoteEn: v.string(),
    quoteFr: v.string(),
    published: v.boolean(),
    addedAt: v.number(),
  }).index('by_published_addedAt', ['published', 'addedAt']),

  /**
   * Errors that happened in visitors' browsers, grouped: the same error
   * (same message and code location) is one row with a count. No personal
   * data: only the page path and the browser name/version string.
   */
  clientErrors: defineTable({
    fingerprint: v.string(),
    message: v.string(),
    stack: v.string(),
    path: v.string(),
    userAgent: v.string(),
    count: v.number(),
    firstSeen: v.number(),
    lastSeen: v.number(),
  })
    .index('by_fingerprint', ['fingerprint'])
    .index('by_lastSeen', ['lastSeen']),

  /** Gallery photos uploaded in Admin (/gallery). Files live in Convex file storage. */
  photos: defineTable({
    storageId: v.id('_storage'),
    captionEn: v.string(),
    captionFr: v.string(),
    order: v.number(),
  }).index('by_order', ['order']),

  /**
   * Page views per page per day, for Admin → Stats. Only counts: no cookies,
   * no IP addresses, nothing that identifies a visitor.
   */
  pageViews: defineTable({
    day: v.string(),
    path: v.string(),
    count: v.number(),
  }).index('by_day_path', ['day', 'path']),

  /** Signed-in admin sessions. Only a hash of the token is stored. */
  adminSessions: defineTable({
    tokenHash: v.string(),
    expiresAt: v.number(),
  })
    .index('by_tokenHash', ['tokenHash'])
    .index('by_expiresAt', ['expiresAt']),

  /** Fixed-window counters for spam and brute-force protection. */
  rateLimits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index('by_key', ['key']),
});
