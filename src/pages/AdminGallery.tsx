import { useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { ArrowDown, ArrowUp, ImagePlus, Images, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { errorMessage, isUnauthorized } from '../lib/forms';
import { FormError } from '../components/FormBits';

/**
 * Shrinks a photo in the browser before upload (longest side 1600 px, WebP),
 * so phone photos of several MB become a few hundred KB. Falls back to the
 * original file if the browser can't do it.
 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function Captions({ initialEn, initialFr, onSave, busy, saveLabel }: {
  initialEn: string; initialFr: string; busy: boolean; saveLabel: string; onSave: (en: string, fr: string) => void;
}) {
  const [en, setEn] = useState(initialEn);
  const [fr, setFr] = useState(initialFr);
  const changed = en !== initialEn || fr !== initialFr;
  return (
    <div className="gallery-admin__captions">
      <input className="input" aria-label="Caption (English)" placeholder="Caption (English, optional)" maxLength={200} value={en} onChange={(e) => setEn(e.target.value)} />
      <input className="input" aria-label="Caption (French)" placeholder="Légende (français, optionnel)" maxLength={200} value={fr} onChange={(e) => setFr(e.target.value)} />
      {(changed || saveLabel !== 'Save') && <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onSave(en, fr)}>{saveLabel}</button>}
    </div>
  );
}

/** Gallery tab of the admin page: upload, caption, reorder and delete photos. */
export default function AdminGallery({ token, onUnauthorized }: { token: string; onUnauthorized: (msg: string) => void }) {
  const photos = useQuery(api.gallery.adminList, { token });
  const uploadUrl = useMutation(api.gallery.uploadUrl);
  const add = useMutation(api.gallery.add);
  const update = useMutation(api.gallery.update);
  const move = useMutation(api.gallery.move);
  const remove = useMutation(api.gallery.remove);
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: File; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Id<'photos'> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try { await fn(); } catch (err) {
      if (isUnauthorized(err)) onUnauthorized(errorMessage(err));
      else setError(errorMessage(err));
    } finally { setBusy(false); }
  };

  const upload = (captionEn: string, captionFr: string) => act(async () => {
    if (!pending) return;
    const body = await shrink(pending.file);
    const url = await uploadUrl({ token });
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': body.type || pending.file.type }, body });
    if (!res.ok) throw new Error('Upload failed — please try again.');
    const { storageId } = (await res.json()) as { storageId: Id<'_storage'> };
    const result = await add({ token, storageId, captionEn, captionFr });
    if (!result.ok) throw new Error(result.error);
    URL.revokeObjectURL(pending.preview);
    setPending(null);
  });

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <p className="muted" style={{ margin: 0 }}>
          Photos appear on the <Link to="/gallery">Gallery page</Link>, which stays hidden from the menu until there’s at least one.
          Only upload photos you own or have permission to use.
        </p>
        <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => fileInput.current?.click()}><ImagePlus size={16} /> Add photo</button>
        <input
          ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (pending) URL.revokeObjectURL(pending.preview);
            setPending({ file, preview: URL.createObjectURL(file) });
          }}
        />
      </div>
      <FormError message={error} />

      {pending && (
        <div className="card gallery-admin__item" style={{ marginBottom: 20 }}>
          <img src={pending.preview} alt="New photo preview" />
          <div style={{ display: 'grid', gap: 10 }}>
            <strong>New photo</strong>
            <Captions initialEn="" initialFr="" busy={busy} saveLabel={busy ? 'Uploading…' : 'Upload'} onSave={(en, fr) => void upload(en, fr)} />
            <button className="btn btn--outline btn--sm" style={{ justifySelf: 'start' }} disabled={busy} onClick={() => { URL.revokeObjectURL(pending.preview); setPending(null); }}>Cancel</button>
          </div>
        </div>
      )}

      {photos === undefined ? <p className="muted">Loading…</p> : !photos || photos.length === 0 ? (
        !pending && (
          <div className="card empty">
            <Images size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-dark)' }} />
            No photos yet. Click <strong>Add photo</strong> to upload farms you’ve helped build, training days, or your team at work.
          </div>
        )
      ) : (
        <div className="grid" style={{ marginTop: 8 }}>
          {photos.map((p, i) => (
            <article className="card gallery-admin__item" key={p._id}>
              {p.url ? <img src={p.url} alt={p.captionEn || 'Gallery photo'} loading="lazy" /> : <div className="gallery-admin__missing">File missing</div>}
              <div style={{ display: 'grid', gap: 10 }}>
                <Captions key={`${p.captionEn}|${p.captionFr}`} initialEn={p.captionEn} initialFr={p.captionFr} busy={busy} saveLabel="Save"
                  onSave={(captionEn, captionFr) => void act(() => update({ token, id: p._id, captionEn, captionFr }))} />
                <div className="admin-item__actions" style={{ marginTop: 0, paddingTop: 10 }}>
                  <button className="icon-btn" aria-label="Move earlier" title="Move earlier" disabled={busy || i === 0} onClick={() => act(() => move({ token, id: p._id, direction: 'up' }))}><ArrowUp size={18} /></button>
                  <button className="icon-btn" aria-label="Move later" title="Move later" disabled={busy || i === photos.length - 1} onClick={() => act(() => move({ token, id: p._id, direction: 'down' }))}><ArrowDown size={18} /></button>
                  <span style={{ flex: 1 }} />
                  {confirmDelete === p._id ? (
                    <>
                      <span className="muted" style={{ fontSize: '0.88rem' }}>Delete permanently?</span>
                      <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => act(() => remove({ token, id: p._id }))}>Delete</button>
                      <button className="btn btn--outline btn--sm" onClick={() => setConfirmDelete(null)}>Cancel</button>
                    </>
                  ) : (
                    <button className="icon-btn" aria-label="Delete" title="Delete" onClick={() => setConfirmDelete(p._id)}><Trash2 size={18} /></button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
