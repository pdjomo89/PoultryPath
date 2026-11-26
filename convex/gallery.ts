import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { requireAdmin, sessionValid } from './admin';

/**
 * Photo gallery (/gallery), managed in Admin → Gallery. Admin uploads the file
 * straight to Convex storage with a short-lived URL from `uploadUrl`, then
 * calls `add` with the storage id and captions.
 */

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_CAPTION = 200;

/** Whether an uploaded file (its storage metadata) is an image we accept. */
export const isAcceptableImage = (file: { contentType?: string; size: number }) =>
  !!file.contentType?.startsWith('image/') && file.size <= MAX_BYTES;

export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query('photos').withIndex('by_order').take(300);
    const out = [];
    for (const r of rows) {
      const url = await ctx.storage.getUrl(r.storageId);
      if (url) out.push({ id: r._id, url, captionEn: r.captionEn, captionFr: r.captionFr });
    }
    return out;
  },
});

export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!(await sessionValid(ctx, token))) return null;
    const rows = await ctx.db.query('photos').withIndex('by_order').take(300);
    return Promise.all(rows.map(async (r) => ({ ...r, url: await ctx.storage.getUrl(r.storageId) })));
  },
});

export const uploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
    return await ctx.storage.generateUploadUrl();
  },
});

const captions = (en: string, fr: string) => {
  const captionEn = en.trim();
  const captionFr = fr.trim();
  if (captionEn.length > MAX_CAPTION || captionFr.length > MAX_CAPTION) {
    throw new ConvexError({ message: `Captions must be ${MAX_CAPTION} characters or fewer.` });
  }
  return { captionEn, captionFr };
};

/**
 * Adds an uploaded file to the end of the gallery. Anything that isn't a
 * reasonably sized image is deleted and reported. The result is returned
 * rather than thrown, because a thrown error would also undo the deletion.
 */
export const add = mutation({
  args: { token: v.string(), storageId: v.id('_storage'), captionEn: v.string(), captionFr: v.string() },
  handler: async (ctx, { token, storageId, captionEn, captionFr }) => {
    await requireAdmin(ctx, token);
    const file = await ctx.db.system.get(storageId);
    if (!file) return { ok: false as const, error: 'Upload not found — please try again.' };
    if (!isAcceptableImage(file)) {
      await ctx.storage.delete(storageId);
      return { ok: false as const, error: 'Please upload an image (JPEG, PNG or WebP) under 10 MB.' };
    }
    const last = await ctx.db.query('photos').withIndex('by_order').order('desc').first();
    await ctx.db.insert('photos', { storageId, ...captions(captionEn, captionFr), order: last ? last.order + 1 : 0 });
    return { ok: true as const };
  },
});

export const update = mutation({
  args: { token: v.string(), id: v.id('photos'), captionEn: v.string(), captionFr: v.string() },
  handler: async (ctx, { token, id, captionEn, captionFr }) => {
    await requireAdmin(ctx, token);
    if (!(await ctx.db.get(id))) throw new ConvexError({ message: 'This photo no longer exists.' });
    await ctx.db.patch(id, captions(captionEn, captionFr));
  },
});

export const move = mutation({
  args: { token: v.string(), id: v.id('photos'), direction: v.union(v.literal('up'), v.literal('down')) },
  handler: async (ctx, { token, id, direction }) => {
    await requireAdmin(ctx, token);
    const rows = await ctx.db.query('photos').withIndex('by_order').take(300);
    const i = rows.findIndex((r) => r._id === id);
    const j = direction === 'up' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= rows.length) return;
    rows.splice(j, 0, ...rows.splice(i, 1));
    for (const [order, row] of rows.entries()) if (row.order !== order) await ctx.db.patch(row._id, { order });
  },
});

/** Deletes the photo and its file. */
export const remove = mutation({
  args: { token: v.string(), id: v.id('photos') },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const row = await ctx.db.get(id);
    if (!row) return;
    await ctx.storage.delete(row.storageId);
    await ctx.db.delete(id);
  },
});
