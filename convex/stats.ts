import { v } from 'convex/values';
import { internalMutation, mutation, query } from './_generated/server';
import { sessionValid } from './admin';

/*
 * Simple, privacy-friendly visit counter for Admin → Stats. The site reports
 * each page it shows; we add 1 to that page's counter for the day. No
 * cookies, IP addresses or anything else about the visitor is stored, so
 * these are page views, not unique visitors.
 */

const PATH_RE = /^\/[a-z0-9\-/]{0,80}$/;
const KEEP_DAYS = 400;
/** Stops one page's counter running away if someone scripts the endpoint. */
const MAX_PER_PAGE_PER_DAY = 50_000;

const today = () => new Date().toISOString().slice(0, 10);

export const recordView = mutation({
  args: { path: v.string() },
  handler: async (ctx, { path }) => {
    const p = path.toLowerCase().replace(/\/+$/, '') || '/';
    if (!PATH_RE.test(p) || p.startsWith('/admin')) return;
    const day = today();
    const row = await ctx.db.query('pageViews').withIndex('by_day_path', (q) => q.eq('day', day).eq('path', p)).unique();
    if (!row) await ctx.db.insert('pageViews', { day, path: p, count: 1 });
    else if (row.count < MAX_PER_PAGE_PER_DAY) await ctx.db.patch(row._id, { count: row.count + 1 });
  },
});

/** Page-view counters for the last `days` days (including today). Null for an invalid session. */
export const views = query({
  args: { token: v.string(), days: v.number() },
  handler: async (ctx, { token, days }) => {
    if (!(await sessionValid(ctx, token))) return null;
    const from = new Date(Date.now() - (Math.min(Math.max(days, 1), 366) - 1) * 86_400_000).toISOString().slice(0, 10);
    const rows = await ctx.db.query('pageViews').withIndex('by_day_path', (q) => q.gte('day', from)).take(20_000);
    return rows.map(({ day, path, count }) => ({ day, path, count }));
  },
});

/** Daily (see crons.ts): drop counters older than about a year. */
export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
    const old = await ctx.db.query('pageViews').withIndex('by_day_path', (q) => q.lt('day', cutoff)).take(2000);
    for (const r of old) await ctx.db.delete(r._id);
  },
});
