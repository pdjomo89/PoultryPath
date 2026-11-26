import { v } from 'convex/values';
import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { internal } from './_generated/api';
import { requireAdmin, sessionValid } from './admin';
import { rateLimitCount, sha256Hex } from './lib';

/*
 * Error reports from visitors' browsers (src/lib/errorReporting.ts), shown in
 * Admin → Errors. The first time a new kind of error appears, NOTIFY_EMAIL
 * gets an alert (see notify.ts), at most MAX_ALERTS_PER_DAY a day.
 */

const MAX_REPORTS_PER_WINDOW = 300;
const WINDOW_MS = 10 * 60_000;
const MAX_ALERTS_PER_DAY = 10;
const KEEP_DAYS = 30;

/** Noise we can't act on: browser extensions, cross-origin "Script error.", a harmless browser warning. */
export function isNoise(message: string, stack: string) {
  return (
    /^(Uncaught )?Script error\.?$/i.test(message.trim()) ||
    /ResizeObserver loop/i.test(message) ||
    /(chrome|moz|safari(-web)?)-extension:\/\//i.test(stack)
  );
}

/**
 * Groups reports of the same error: the message without numbers, plus the
 * first line of the stack without line numbers and without the build hash in
 * file names (News-a1B2c3D4.js -> News.js), so a redeploy doesn't turn every
 * known error into a "new" one.
 */
export async function fingerprintOf(message: string, stack: string) {
  const firstFrame = stack.split('\n').find((l) => /\bat\b|@/.test(l))?.trim() ?? '';
  const frame = firstFrame
    .replace(/\?[^:)]*/g, '')
    .replace(/:\d+:\d+/g, '')
    .replace(/-[A-Za-z0-9_-]{3,12}\.(m?js|css)\b/g, '.$1');
  const normalized = `${message.replace(/\d+/g, '#')}|${frame}`;
  return (await sha256Hex(normalized)).slice(0, 32);
}

export const report = mutation({
  args: { message: v.string(), stack: v.string(), path: v.string(), userAgent: v.string() },
  handler: async (ctx, input) => {
    const message = input.message.trim().slice(0, 500) || 'Unknown error';
    const stack = input.stack.slice(0, 4000);
    if (isNoise(message, stack)) return;
    if ((await rateLimitCount(ctx, 'client-errors', WINDOW_MS, true)) >= MAX_REPORTS_PER_WINDOW) return;
    const path = input.path.slice(0, 200);
    const userAgent = input.userAgent.slice(0, 300);
    const fingerprint = await fingerprintOf(message, stack);
    const now = Date.now();
    const existing = await ctx.db.query('clientErrors').withIndex('by_fingerprint', (q) => q.eq('fingerprint', fingerprint)).unique();
    if (existing) {
      await ctx.db.patch(existing._id, { count: existing.count + 1, lastSeen: now, path, userAgent });
      return;
    }
    const id = await ctx.db.insert('clientErrors', { fingerprint, message, stack, path, userAgent, count: 1, firstSeen: now, lastSeen: now });
    if ((await rateLimitCount(ctx, 'error-alerts', 24 * 60 * 60_000, true)) < MAX_ALERTS_PER_DAY) {
      await ctx.scheduler.runAfter(0, internal.notify.errorAlert, { id });
    }
  },
});

/** Used by the alert email. */
export const get = internalQuery({
  args: { id: v.id('clientErrors') },
  handler: (ctx, { id }) => ctx.db.get(id),
});

/** Most recent first. Null for an invalid session. */
export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!(await sessionValid(ctx, token))) return null;
    return await ctx.db.query('clientErrors').withIndex('by_lastSeen').order('desc').take(200);
  },
});

/** "Resolved": removes the error. If it happens again it comes back as new (and alerts again). */
export const resolve = mutation({
  args: { token: v.string(), id: v.optional(v.id('clientErrors')) },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    if (id) {
      if (await ctx.db.get(id)) await ctx.db.delete(id);
      return;
    }
    for (const row of await ctx.db.query('clientErrors').take(500)) await ctx.db.delete(row._id);
  },
});

/** Daily (see crons.ts): forget errors not seen for a month. */
export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - KEEP_DAYS * 86_400_000;
    const old = await ctx.db.query('clientErrors').withIndex('by_lastSeen', (q) => q.lt('lastSeen', cutoff)).take(500);
    for (const r of old) await ctx.db.delete(r._id);
  },
});
