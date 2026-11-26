import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { Eye, EyeOff, MessageSquareQuote, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { errorMessage, fieldErrors, isUnauthorized, type FieldErrors } from '../lib/forms';
import { FormError } from '../components/FormBits';
import { testimonials as fileTestimonials } from '../data/testimonialFiles';

const EMPTY = { name: '', roleEn: '', roleFr: '', quoteEn: '', quoteFr: '' };
type Draft = typeof EMPTY;

function Editor({ token, id, initial, onDone, onUnauthorized }: {
  token: string; id?: Id<'testimonials'>; initial: Draft; onDone: () => void; onUnauthorized: (msg: string) => void;
}) {
  const save = useMutation(api.testimonials.save);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setDraft((d) => ({ ...d, [k]: e.target.value }));
    setErrors((errs) => ({ ...errs, [k]: '' }));
  };
  const submit = async (published: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await save({ token, id, published, ...draft });
      onDone();
    } catch (err) {
      if (isUnauthorized(err)) return onUnauthorized(errorMessage(err));
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const field = (k: keyof Draft, label: string, long = false) => (
    <div className="field">
      <label htmlFor={`t-${k}`}>{label}</label>
      {long
        ? <textarea id={`t-${k}`} className="textarea textarea--long" value={draft[k]} onChange={set(k)} />
        : <input id={`t-${k}`} className="input" value={draft[k]} onChange={set(k)} />}
      {errors[k] && <span className="error">{errors[k]}</span>}
    </div>
  );
  return (
    <form className="card news-editor" onSubmit={(e) => { e.preventDefault(); void submit(true); }}>
      <h2 style={{ fontSize: '1.4rem', margin: 0 }}>{id ? 'Edit testimonial' : 'New testimonial'}</h2>
      <p className="muted" style={{ margin: 0 }}>Only publish testimonials the person agreed to share. French is optional: without it, French visitors see the English text.</p>
      {field('name', 'Name')}
      <div className="news-editor__langs">
        <fieldset>
          <legend>English</legend>
          {field('roleEn', 'Farm / role (optional), e.g. “Poultry farmer, Bafoussam”')}
          {field('quoteEn', 'Testimonial', true)}
        </fieldset>
        <fieldset>
          <legend>French (optional)</legend>
          {field('roleFr', 'Ferme / rôle')}
          {field('quoteFr', 'Témoignage', true)}
        </fieldset>
      </div>
      <small className="muted">Plain text. Leave a blank line between paragraphs.</small>
      <FormError message={error} />
      <div className="admin-item__actions" style={{ marginTop: 0 }}>
        <button className="btn btn--secondary btn--sm" type="submit" disabled={busy}><Eye size={16} /> {busy ? 'Saving…' : 'Save & publish'}</button>
        <button className="btn btn--outline btn--sm" type="button" disabled={busy} onClick={() => void submit(false)}>Save as draft</button>
        <span style={{ flex: 1 }} />
        <button className="btn btn--outline btn--sm" type="button" disabled={busy} onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

/** Testimonials tab of the admin page. */
export default function AdminTestimonials({ token, onUnauthorized }: { token: string; onUnauthorized: (msg: string) => void }) {
  const rows = useQuery(api.testimonials.adminList, { token });
  const setPublished = useMutation(api.testimonials.setPublished);
  const remove = useMutation(api.testimonials.remove);
  const [editing, setEditing] = useState<{ id?: Id<'testimonials'>; initial: Draft } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Id<'testimonials'> | null>(null);
  const [busyId, setBusyId] = useState<Id<'testimonials'> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (id: Id<'testimonials'>, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try { await fn(); } catch (err) {
      if (isUnauthorized(err)) onUnauthorized(errorMessage(err));
      else setError(errorMessage(err));
    } finally { setBusyId(null); }
  };

  if (editing) return <Editor token={token} id={editing.id} initial={editing.initial} onDone={() => setEditing(null)} onUnauthorized={onUnauthorized} />;

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <p className="muted" style={{ margin: 0 }}>
          Published testimonials appear under “What farmers say” on the <Link to="/news">News page</Link>.
          {fileTestimonials.length > 0 && ` ${fileTestimonials.length} more come from files in content/testimonials/ and are edited there.`}
        </p>
        <button className="btn btn--secondary btn--sm" onClick={() => setEditing({ initial: EMPTY })}><Plus size={16} /> New testimonial</button>
      </div>
      <FormError message={error} />
      {rows === undefined ? <p className="muted">Loading…</p> : !rows || rows.length === 0 ? (
        <div className="card empty">
          <MessageSquareQuote size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-dark)' }} />
          No testimonials written here yet. Click <strong>New testimonial</strong> to add one.
        </div>
      ) : (
        <div className="grid" style={{ marginTop: 8 }}>
          {rows.map((r) => {
            const busy = busyId === r._id;
            return (
              <article className="card admin-item" key={r._id}>
                <header className="admin-item__head">
                  <div>
                    <h3 style={{ marginBottom: 2 }}>{r.name}</h3>
                    <div className="muted" style={{ fontSize: '0.9rem' }}>{r.roleEn || '—'}{r.quoteFr ? '' : ' · No French version'}</div>
                  </div>
                  <span className={`tag ${r.published ? '' : 'tag--muted'}`}>{r.published ? 'published' : 'draft'}</span>
                </header>
                <p style={{ margin: '12px 0 0', fontStyle: 'italic' }}>{r.quoteEn.length > 220 ? `${r.quoteEn.slice(0, 217)}…` : r.quoteEn}</p>
                <div className="admin-item__actions">
                  <button className="btn btn--outline btn--sm" disabled={busy}
                    onClick={() => setEditing({ id: r._id, initial: { name: r.name, roleEn: r.roleEn, roleFr: r.roleFr, quoteEn: r.quoteEn, quoteFr: r.quoteFr } })}>
                    <Pencil size={16} /> Edit
                  </button>
                  {r.published
                    ? <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => act(r._id, () => setPublished({ token, id: r._id, published: false }))}><EyeOff size={16} /> Unpublish</button>
                    : <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act(r._id, () => setPublished({ token, id: r._id, published: true }))}><Eye size={16} /> Publish</button>}
                  <span style={{ flex: 1 }} />
                  {confirmDelete === r._id ? (
                    <>
                      <span className="muted" style={{ fontSize: '0.88rem' }}>Delete permanently?</span>
                      <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => act(r._id, () => remove({ token, id: r._id }))}>Delete</button>
                      <button className="btn btn--outline btn--sm" onClick={() => setConfirmDelete(null)}>Cancel</button>
                    </>
                  ) : (
                    <button className="icon-btn" aria-label="Delete" title="Delete" onClick={() => setConfirmDelete(r._id)}><Trash2 size={18} /></button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
