import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { ArrowDown, ArrowUp, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../convex/_generated/api';
import type { Doc, Id } from '../../convex/_generated/dataModel';
import { COURSE_CATEGORIES, FORMATS, LEVELS } from '../../convex/catalogRules';
import { COURSES, COURSE_ICONS, SERVICES, type Course } from '../data/content';
import { ICON_NAMES, iconFor } from '../data/icons';
import { errorMessage, fieldErrors, isUnauthorized, type FieldErrors } from '../lib/forms';
import { FormError } from '../components/FormBits';

/*
 * Admin → Services / Courses. Each kind is described by a list of fields;
 * one generic editor turns them into a form. Bilingual fields are edited side
 * by side (English | French) under keys like "title.en", matching the keys
 * the backend uses for its error messages.
 */

type Kind = 'services' | 'courses';
type Row = Doc<'services'> | Doc<'courses'>;
type Draft = Record<string, string>;

interface FieldSpec {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'lines' | 'select' | 'date' | 'icon';
  bilingual?: boolean;
  required?: boolean;
  options?: readonly string[];
  hint?: string;
  /** Only editable when creating (changing it would break links and past submissions). */
  createOnly?: boolean;
}

const SLUG_HINT = 'Short id used in links and form submissions, e.g. "feed-mill". Can’t be changed later.';

const SPECS: Record<Kind, FieldSpec[]> = {
  services: [
    { key: 'slug', label: 'Id', type: 'text', required: true, createOnly: true, hint: SLUG_HINT },
    { key: 'icon', label: 'Icon', type: 'icon', required: true },
    { key: 'title', label: 'Title', type: 'text', bilingual: true, required: true },
    { key: 'summary', label: 'Summary', type: 'textarea', bilingual: true, required: true },
    { key: 'features', label: 'Features', type: 'lines', bilingual: true, required: true, hint: 'One per line.' },
    { key: 'linkLabel', label: 'Button text', type: 'text', bilingual: true, required: true },
    { key: 'link', label: 'Button link', type: 'text', required: true, hint: 'A page on this site, e.g. /contact?service=feed-mill, or a full https:// address.' },
  ],
  courses: [
    { key: 'slug', label: 'Id', type: 'text', required: true, createOnly: true, hint: SLUG_HINT },
    { key: 'animal', label: 'Category', type: 'select', required: true, options: COURSE_CATEGORIES, hint: '"All animals" courses also appear under every animal’s tab.' },
    { key: 'level', label: 'Level', type: 'select', required: true, options: LEVELS },
    { key: 'format', label: 'Format', type: 'select', required: true, options: FORMATS },
    { key: 'icon', label: 'Icon', type: 'icon', hint: 'Leave on “Automatic” to use the category’s icon.' },
    { key: 'nextIntake', label: 'Next intake', type: 'date', hint: 'Shown on the course card until the date has passed. Leave empty to hide.' },
    { key: 'price', label: 'Price', type: 'text', bilingual: true, hint: 'e.g. 25 000 FCFA. Leave French empty to use the same text. Leave both empty to hide.' },
    { key: 'title', label: 'Title', type: 'text', bilingual: true, required: true },
    { key: 'duration', label: 'Duration', type: 'text', bilingual: true, required: true, hint: 'e.g. 3 weeks / 3 semaines' },
    { key: 'audience', label: 'Who it’s for', type: 'text', bilingual: true, required: true },
    { key: 'description', label: 'Description', type: 'textarea', bilingual: true, required: true },
    { key: 'modules', label: 'What you’ll learn', type: 'lines', bilingual: true, required: true, hint: 'One topic per line.' },
  ],
};

/** Stored item -> flat form values. */
function toDraft(kind: Kind, item: Record<string, unknown> | null): Draft {
  const d: Draft = {};
  for (const f of SPECS[kind]) {
    const v = item?.[f.key];
    const flat = (x: unknown) => (Array.isArray(x) ? x.join('\n') : typeof x === 'string' ? x : '');
    if (f.bilingual) {
      const o = (v ?? {}) as Record<string, unknown>;
      d[`${f.key}.en`] = flat(o.en);
      d[`${f.key}.fr`] = flat(o.fr);
    } else d[f.key] = flat(v);
  }
  if (kind === 'courses' && !item) Object.assign(d, { animal: 'Poultry', level: 'Beginner', format: 'Hybrid' });
  return d;
}

/** Flat form values -> the object the backend expects. */
function fromDraft(kind: Kind, d: Draft) {
  const out: Record<string, unknown> = {};
  for (const f of SPECS[kind]) {
    const value = (s: string) => (f.type === 'lines' ? s.split('\n') : s);
    if (f.bilingual) out[f.key] = { en: value(d[`${f.key}.en`] ?? ''), fr: value(d[`${f.key}.fr`] ?? '') };
    else out[f.key] = value(d[f.key] ?? '');
  }
  if (kind === 'courses') {
    if (!d.icon) delete out.icon;
    if (!d.nextIntake) delete out.nextIntake;
    if (!d['price.en'] && !d['price.fr']) delete out.price;
  }
  return out;
}

/** The built-in lists from content.ts, in the shape the backend's `seed` expects. */
function builtIn() {
  const services = SERVICES.map(({ id, ...s }) => ({ slug: id, ...s }));
  const courses = COURSES.map(({ id, ...c }) => ({ slug: id, ...c }));
  return { services, courses };
}

function Input({ spec, name, value, onChange, disabled, kind, draft }: {
  spec: FieldSpec; name: string; value: string; onChange: (v: string) => void; disabled?: boolean; kind: Kind; draft: Draft;
}) {
  const common = { id: name, value, disabled, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value) };
  switch (spec.type) {
    case 'textarea':
      return <textarea className="textarea" style={{ minHeight: 90 }} {...common} />;
    case 'lines':
      return <textarea className="textarea" style={{ minHeight: 130 }} {...common} />;
    case 'date':
      return <input className="input" type="date" {...common} />;
    case 'select':
      return <select className="select" {...common}>{spec.options!.map((o) => <option key={o} value={o}>{o}</option>)}</select>;
    case 'icon': {
      const auto = kind === 'courses' ? COURSE_ICONS[draft.animal as Course['animal']] : undefined;
      const Preview = iconFor(value || auto);
      return (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="icon-badge" style={{ margin: 0, width: 44, height: 44, flexShrink: 0 }}><Preview size={22} /></span>
          <select className="select" {...common}>
            {kind === 'courses' && <option value="">Automatic ({auto})</option>}
            {kind === 'services' && !value && <option value="">Choose…</option>}
            {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      );
    }
    default:
      return <input className="input" {...common} />;
  }
}

function Editor({ kind, token, id, initial, onDone, onUnauthorized }: {
  kind: Kind; token: string; id?: Id<'services'> | Id<'courses'>; initial: Draft;
  onDone: () => void; onUnauthorized: (msg: string) => void;
}) {
  const saveService = useMutation(api.catalog.saveService);
  const saveCourse = useMutation(api.catalog.saveCourse);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const noun = kind === 'services' ? 'service' : 'course';

  const set = (k: string) => (v: string) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setErrors({});
    try {
      const value = fromDraft(kind, draft);
      if (kind === 'services') await saveService({ token, id: id as Id<'services'> | undefined, service: value as never });
      else await saveCourse({ token, id: id as Id<'courses'> | undefined, course: value as never });
      onDone();
    } catch (err) {
      if (isUnauthorized(err)) return onUnauthorized(errorMessage(err));
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (spec: FieldSpec, name: string, label: string) => (
    <div className="field" key={name}>
      <label htmlFor={name}>{label}{spec.required ? '' : ' (optional)'}</label>
      <Input spec={spec} name={name} value={draft[name] ?? ''} onChange={set(name)} disabled={spec.createOnly && !!id} kind={kind} draft={draft} />
      {errors[name] && <span className="error">{errors[name]}</span>}
    </div>
  );

  return (
    <form className="card news-editor" onSubmit={submit}>
      <h2 style={{ fontSize: '1.4rem', margin: 0 }}>{id ? `Edit ${noun}` : `New ${noun}`}</h2>
      <p className="muted" style={{ margin: 0 }}>English and French are both required, except where marked optional.</p>
      {SPECS[kind].map((spec) =>
        spec.bilingual ? (
          <fieldset key={spec.key} className="catalog-pair">
            <legend>{spec.label}{spec.required ? '' : ' (optional)'}</legend>
            <div className="news-editor__langs">
              {field({ ...spec, required: true }, `${spec.key}.en`, 'English')}
              {field({ ...spec, required: true }, `${spec.key}.fr`, 'French')}
            </div>
            {spec.hint && <small className="muted">{spec.hint}</small>}
          </fieldset>
        ) : (
          <div key={spec.key}>
            {field(spec, spec.key, spec.label)}
            {spec.hint && <small className="muted">{spec.hint}</small>}
          </div>
        ),
      )}
      <FormError message={error} />
      <div className="admin-item__actions" style={{ marginTop: 0 }}>
        <button className="btn btn--secondary btn--sm" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <span style={{ flex: 1 }} />
        <button className="btn btn--outline btn--sm" type="button" disabled={busy} onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

/** Services or Courses tab of the admin page. */
export default function AdminCatalog({ kind, token, onUnauthorized }: { kind: Kind; token: string; onUnauthorized: (msg: string) => void }) {
  const data = useQuery(api.catalog.adminList, { token });
  const seed = useMutation(api.catalog.seed);
  const remove = useMutation(api.catalog.remove);
  const move = useMutation(api.catalog.move);
  const [editing, setEditing] = useState<{ id?: Id<'services'> | Id<'courses'>; initial: Draft } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const page = kind === 'services' ? { path: '/services', name: 'Services page', noun: 'service' } : { path: '/training', name: 'Training page', noun: 'course' };

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try { await fn(); } catch (err) {
      if (isUnauthorized(err)) onUnauthorized(errorMessage(err));
      else setError(errorMessage(err));
    } finally { setBusy(false); }
  };

  if (editing) {
    return <Editor kind={kind} token={token} id={editing.id} initial={editing.initial} onDone={() => setEditing(null)} onUnauthorized={onUnauthorized} />;
  }
  if (data === undefined) return <p className="muted">Loading…</p>;
  if (data === null) return null;

  const rows: Row[] = data[kind];
  if (rows.length === 0) {
    return (
      <div className="card empty">
        <ListPlus size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-dark)' }} />
        <p>The {page.name} currently shows the {kind} built into the site.<br />To edit them here, first copy them into the database.</p>
        <FormError message={error} />
        <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act(() => seed({ token, ...builtIn() } as never))}>
          {busy ? 'Copying…' : `Start editing ${kind}`}
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <p className="muted" style={{ margin: 0 }}>Changes appear on the <Link to={page.path}>{page.name}</Link> straight away.</p>
        <button className="btn btn--secondary btn--sm" onClick={() => setEditing({ initial: toDraft(kind, null) })}><Plus size={16} /> New {page.noun}</button>
      </div>
      <FormError message={error} />
      <div className="grid" style={{ marginTop: 8 }}>
        {rows.map((r, i) => {
          const course = kind === 'courses' ? (r as Doc<'courses'>) : null;
          const Icon = iconFor(r.icon ?? (course ? COURSE_ICONS[course.animal as Course['animal']] : undefined));
          return (
            <article className="card admin-item" key={r._id}>
              <header className="admin-item__head">
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <span className="icon-badge" style={{ margin: 0, width: 44, height: 44, flexShrink: 0 }}><Icon size={22} /></span>
                  <div>
                    <h3 style={{ marginBottom: 2 }}>{r.title.en}</h3>
                    <div className="muted" style={{ fontSize: '0.9rem' }}>{r.title.fr}</div>
                  </div>
                </div>
                <div className="tags" style={{ margin: 0, justifyContent: 'flex-end' }}>
                  <span className="tag tag--muted">{r.slug}</span>
                  {course && <span className="tag">{course.animal}</span>}
                  {course?.nextIntake && <span className="tag tag--gold">Next: {course.nextIntake}</span>}
                  {course?.price && <span className="tag tag--gold">{course.price.en}</span>}
                </div>
              </header>
              <div className="admin-item__actions">
                <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => setEditing({ id: r._id, initial: toDraft(kind, r) })}><Pencil size={16} /> Edit</button>
                <button className="icon-btn" aria-label="Move up" title="Move up" disabled={busy || i === 0} onClick={() => act(() => move({ token, table: kind, id: r._id, direction: 'up' }))}><ArrowUp size={18} /></button>
                <button className="icon-btn" aria-label="Move down" title="Move down" disabled={busy || i === rows.length - 1} onClick={() => act(() => move({ token, table: kind, id: r._id, direction: 'down' }))}><ArrowDown size={18} /></button>
                <span style={{ flex: 1 }} />
                {confirmDelete === r._id ? (
                  <>
                    <span className="muted" style={{ fontSize: '0.88rem' }}>Delete permanently?</span>
                    <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => act(() => remove({ token, id: r._id }))}>Delete</button>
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
    </>
  );
}
