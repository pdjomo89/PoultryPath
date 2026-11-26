import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { requireAdmin, sessionValid } from './admin';
import { FieldChecker } from './lib';

/**
 * Testimonials written in Admin (/admin → Testimonials). The News page shows
 * the published ones next to those in content/testimonials/. Plain text:
 * blank lines separate paragraphs.
 */

/** Published testimonials, newest first, in the same shape as file testimonials. */
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query('testimonials')
      .withIndex('by_published_addedAt', (q) => q.eq('published', true))
      .order('desc')
      .take(100);
    return rows.map(({ _id, name, roleEn, roleFr, quoteEn, quoteFr, addedAt }) => ({ id: _id, name, roleEn, roleFr, quoteEn, quoteFr, addedAt }));
  },
});

export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!(await sessionValid(ctx, token))) return null;
    return await ctx.db.query('testimonials').order('desc').take(500);
  },
});

const fields = { name: v.string(), roleEn: v.string(), roleFr: v.string(), quoteEn: v.string(), quoteFr: v.string() };

export const save = mutation({
  args: { token: v.string(), id: v.optional(v.id('testimonials')), published: v.boolean(), ...fields },
  handler: async (ctx, { token, id, published, ...input }) => {
    await requireAdmin(ctx, token);
    const c = new FieldChecker('en');
    const need = (key: keyof typeof input, max: number, label: string, required = false) => {
      const s = input[key].trim();
      if (required && !s) c.fail(key, `${label} is required.`);
      else if (s.length > max) c.fail(key, `${label} must be ${max} characters or fewer.`);
      return s;
    };
    const clean = {
      name: need('name', 80, 'Name', true),
      roleEn: need('roleEn', 120, 'Farm / role'),
      roleFr: need('roleFr', 120, 'Farm / role (French)'),
      quoteEn: need('quoteEn', 3000, 'Testimonial', true),
      quoteFr: need('quoteFr', 3000, 'Testimonial (French)'),
    };
    c.throwIfInvalid();
    if (!id) return await ctx.db.insert('testimonials', { ...clean, published, addedAt: Date.now() });
    if (!(await ctx.db.get(id))) throw new ConvexError({ message: 'This testimonial no longer exists.' });
    await ctx.db.patch(id, { ...clean, published });
    return id;
  },
});

export const setPublished = mutation({
  args: { token: v.string(), id: v.id('testimonials'), published: v.boolean() },
  handler: async (ctx, { token, id, published }) => {
    await requireAdmin(ctx, token);
    if (!(await ctx.db.get(id))) throw new ConvexError({ message: 'This testimonial no longer exists.' });
    await ctx.db.patch(id, { published });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id('testimonials') },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    if (await ctx.db.get(id)) await ctx.db.delete(id);
  },
});
