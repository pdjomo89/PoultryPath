import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { AlertTriangle, BarChart3, Briefcase, Copy, Download, Images, Mail, MessageSquareQuote, CalendarClock, Check, GraduationCap, Inbox, LogOut, Newspaper, Reply as ReplyIcon, RotateCcw, Search, StickyNote, Trash2, X } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { errorMessage, isUnauthorized } from '../lib/forms';
import { FormError } from '../components/FormBits';
import AdminNews from './AdminNews';
import AdminCatalog from './AdminCatalog';
import AdminStats from './AdminStats';
import AdminTestimonials from './AdminTestimonials';
import AdminGallery from './AdminGallery';
import AdminErrors from './AdminErrors';
import { useServices } from '../data/catalog';
import { usePageTitle } from '../i18n';
import { toCsv } from '../lib/csv';
import { TEMPLATES, emailReplyUrl, fillReply, replyEmail, replyLang, replyPhone, searchText, whatsappReplyUrl, type ReplyLang } from '../lib/replies';
import { WhatsAppIcon } from '../components/WhatsApp';

type SubmissionType = 'consultation' | 'application' | 'enrolment' | 'job';

interface Submission {
  id: Id<'submissions'>;
  type: SubmissionType;
  status: string;
  data: Record<string, unknown>;
  submittedAt: number;
  notes: string;
  followUp: string;
}

/** Today as YYYY-MM-DD in local time. */
export const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const shortDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

/** Private note and follow-up date on a submission. */
function Notes({ s, onSave, busy }: { s: Submission; busy: boolean; onSave: (notes: string, followUp: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(s.notes);
  const [followUp, setFollowUp] = useState(s.followUp);
  if (!open) {
    return (
      <div className="admin-notes">
        {s.notes && <p className="admin-notes__text">{s.notes}</p>}
        <button className="btn btn--outline btn--sm" onClick={() => { setNotes(s.notes); setFollowUp(s.followUp); setOpen(true); }}>
          <StickyNote size={16} /> {s.notes || s.followUp ? 'Edit note / follow-up' : 'Add note / follow-up'}
        </button>
      </div>
    );
  }
  return (
    <form className="admin-notes admin-notes--open" onSubmit={async (e) => { e.preventDefault(); await onSave(notes, followUp); setOpen(false); }}>
      <div className="field">
        <label htmlFor={`notes-${s.id}`}>Private note</label>
        <textarea id={`notes-${s.id}`} className="textarea" style={{ minHeight: 80 }} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Called 3 Dec — sending a quote" />
      </div>
      <div className="field" style={{ maxWidth: 220 }}>
        <label htmlFor={`follow-${s.id}`}>Follow up on</label>
        <input id={`follow-${s.id}`} className="input" type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn btn--secondary btn--sm" type="submit" disabled={busy}>Save</button>
        <button className="btn btn--outline btn--sm" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

/** Ready-made reply (see src/lib/replies.ts): pick a template, edit, then open WhatsApp or email. */
function Reply({ s, serviceName }: { s: Submission; serviceName?: string }) {
  const [open, setOpen] = useState(false);
  const templates = TEMPLATES[s.type];
  const [templateId, setTemplateId] = useState(templates[0].id);
  const [lang, setLang] = useState<ReplyLang>(replyLang(s.data));
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [copied, setCopied] = useState(false);
  const phone = replyPhone(s.data);
  const email = replyEmail(s.data);

  // Refill the text whenever the template or language changes.
  useEffect(() => {
    if (!open) return;
    const template = templates.find((t) => t.id === templateId) ?? templates[0];
    const filled = fillReply(template, { type: s.type, data: s.data, serviceName, siteUrl: window.location.origin }, lang);
    setSubject(filled.subject);
    setBody(filled.body);
  }, [open, templateId, lang, templates, s.type, s.data, serviceName]);

  if (!open) {
    return (
      <div className="admin-reply-toggle">
        <button className="btn btn--outline btn--sm" onClick={() => setOpen(true)}><ReplyIcon size={16} /> Reply</button>
      </div>
    );
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };
  return (
    <div className="admin-reply">
      <div className="admin-reply__row">
        <div className="field" style={{ flex: 1, minWidth: 200 }}>
          <label htmlFor={`tpl-${s.id}`}>Message</label>
          <select id={`tpl-${s.id}`} className="select" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
        <div className="field">
          <span className="admin-reply__label">Language</span>
          <div className="segmented" role="group" aria-label="Reply language">
            {(['en', 'fr'] as const).map((l) => (
              <button key={l} type="button" className={lang === l ? 'active' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'en' ? 'English' : 'Français'}</button>
            ))}
          </div>
        </div>
      </div>
      {email && (
        <div className="field">
          <label htmlFor={`subj-${s.id}`}>Email subject</label>
          <input id={`subj-${s.id}`} className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
      )}
      <div className="field">
        <label htmlFor={`body-${s.id}`}>Text <span className="muted" style={{ fontWeight: 400 }}>— edit anything, and fill in any [brackets]</span></label>
        <textarea id={`body-${s.id}`} className="textarea" style={{ minHeight: 170 }} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <div className="admin-reply__actions">
        {phone && (
          <a className="btn btn--whatsapp btn--sm" href={whatsappReplyUrl(phone, body)} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={16} /> Open in WhatsApp
          </a>
        )}
        {email && (
          <a className="btn btn--secondary btn--sm" href={emailReplyUrl(email, subject, body)}>
            <Mail size={16} /> Open in email
          </a>
        )}
        <button type="button" className="btn btn--outline btn--sm" onClick={copy}><Copy size={16} /> {copied ? 'Copied' : 'Copy text'}</button>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => setOpen(false)}>Close</button>
        {!phone && !email && <span className="muted" style={{ fontSize: '0.88rem' }}>No phone or email to reply to — copy the text instead.</span>}
      </div>
    </div>
  );
}

const TABS: { type: SubmissionType; label: string; open: string }[] = [
  { type: 'consultation', label: 'Consultations', open: 'new' },
  { type: 'application', label: 'Job applications', open: 'new' },
  { type: 'enrolment', label: 'Course registrations', open: 'new' },
  { type: 'job', label: 'Job posts', open: 'pending' },
];

/** Service id -> English name, from the live list, for showing consultation requests. */
function useServiceNames(): Record<string, string> {
  return Object.fromEntries(useServices().map((s) => [s.id, s.title.en]));
}

const LABELS: Record<string, string> = {
  contactMethod: 'Preferred contact', flock: 'Farm size', jobTitle: 'Job', courseTitle: 'Course',
  trainingProvided: 'Training provided',
};
const humanize = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const TOKEN_KEY = 'poultryfarm:admin';
const readToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) ?? ''; } catch { return ''; } };
const writeToken = (t: string) => { try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

function Value({ k, v }: { k: string; v: unknown }) {
  const serviceNames = useServiceNames();
  if (Array.isArray(v)) return v.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{v.map((x) => <li key={String(x)}>{String(x)}</li>)}</ul> : <>—</>;
  if (typeof v === 'boolean') return <>{v ? 'Yes' : 'No'}</>;
  const s = v == null || v === '' ? '—' : String(v);
  if (k === 'email' && s !== '—') return <a href={`mailto:${s}`}>{s}</a>;
  if (k === 'phone' && s !== '—') return <a href={`tel:${s.replace(/\s/g, '')}`}>{s}</a>;
  if (k === 'service') return <>{serviceNames[s] ?? s}</>;
  return <span style={{ whiteSpace: 'pre-wrap' }}>{s}</span>;
}

function SubmissionCard({ s, onStatus, onDelete, onNotes, busy }: {
  s: Submission; busy: boolean;
  onStatus: (status: string) => void; onDelete: () => void; onNotes: (notes: string, followUp: string) => Promise<void>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const serviceNames = useServiceNames();
  const title = String(s.data.name ?? s.data.title ?? `#${s.id}`);
  const subtitle = String(s.data.jobTitle ?? s.data.courseTitle ?? s.data.farm ?? (s.data.service ? serviceNames[String(s.data.service)] ?? String(s.data.service) : '') ?? '');
  const statusTag = { new: 'tag--gold', pending: 'tag--gold', approved: '', handled: '', rejected: 'tag--muted' }[s.status] ?? '';

  return (
    <article className="card admin-item">
      <header className="admin-item__head">
        <div>
          <h3 style={{ marginBottom: 2 }}>{title}</h3>
          {subtitle && <div className="muted" style={{ fontSize: '0.9rem' }}>{subtitle}</div>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={`tag ${statusTag}`}>{s.status}</span>
          {s.followUp && (
            <span className={`tag ${s.followUp <= todayLocal() ? 'tag--due' : 'tag--gold'}`} style={{ marginLeft: 6 }}>
              <CalendarClock size={12} /> {s.followUp < todayLocal() ? 'Overdue' : s.followUp === todayLocal() ? 'Follow up today' : `Follow up ${shortDay(s.followUp)}`}
            </span>
          )}
          <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
            {new Date(s.submittedAt).toLocaleString()}
          </div>
        </div>
      </header>
      <dl className="admin-item__data">
        {Object.entries(s.data)
          .filter(([k]) => !['name', 'title', 'jobId', 'courseId'].includes(k))
          .map(([k, v]) => (
            <div key={k}><dt>{humanize(k)}</dt><dd><Value k={k} v={v} /></dd></div>
          ))}
      </dl>
      <div className="admin-item__tools">
        <Notes s={s} busy={busy} onSave={onNotes} />
        <Reply s={s} serviceName={s.data.service ? serviceNames[String(s.data.service)] : undefined} />
      </div>
      <div className="admin-item__actions">
        {s.type === 'job' ? (
          <>
            {s.status !== 'approved' && <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onStatus('approved')}><Check size={16} /> Approve & publish</button>}
            {s.status !== 'rejected' && <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => onStatus('rejected')}><X size={16} /> {s.status === 'approved' ? 'Unpublish' : 'Reject'}</button>}
          </>
        ) : s.status === 'new' ? (
          <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onStatus('handled')}><Check size={16} /> Mark handled</button>
        ) : (
          <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => onStatus('new')}><RotateCcw size={16} /> Reopen</button>
        )}
        <span style={{ flex: 1 }} />
        {confirmDelete ? (
          <>
            <span className="muted" style={{ fontSize: '0.88rem' }}>Delete permanently?</span>
            <button className="btn btn--danger btn--sm" disabled={busy} onClick={onDelete}>Delete</button>
            <button className="btn btn--outline btn--sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </>
        ) : (
          <button className="icon-btn" aria-label="Delete" title="Delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /></button>
        )}
      </div>
    </article>
  );
}

export default function Admin() {
  usePageTitle('Admin');
  const [token, setToken] = useState(readToken);
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<SubmissionType | 'news' | 'services' | 'courses' | 'testimonials' | 'gallery' | 'stats' | 'errors'>('consultation');
  const [showClosed, setShowClosed] = useState(false);
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<'all' | '7' | '30' | '90'>('all');
  const [dueOnly, setDueOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [busyId, setBusyId] = useState<Id<'submissions'> | null>(null);

  const loginMutation = useMutation(api.admin.login);
  const logoutMutation = useMutation(api.admin.logout);
  const setStatusMutation = useMutation(api.admin.setStatus);
  const removeMutation = useMutation(api.admin.remove);
  const setNotesMutation = useMutation(api.admin.setNotes);

  // Live query: new submissions appear without refreshing. null = session invalid/expired.
  const items = useQuery(api.admin.list, token ? { token } : 'skip');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const signOut = useCallback((msg: string | null = null) => {
    writeToken('');
    setToken('');
    setError(msg);
  }, []);

  useEffect(() => {
    if (token && items === null) signOut('Your session has expired — please sign in again.');
  }, [token, items, signOut]);

  const handleError = (err: unknown) => (isUnauthorized(err) ? signOut(errorMessage(err)) : setError(errorMessage(err)));

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setError(null);
    try {
      const result = await loginMutation({ password });
      if (result.ok) {
        writeToken(result.token);
        setToken(result.token);
        setPassword('');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const logout = () => {
    void logoutMutation({ token }).catch(() => {});
    signOut();
  };

  const serviceNames = useServiceNames();
  const errorCount = useQuery(api.errors.adminList, token ? { token } : 'skip')?.length ?? 0;

  /** Saves every submission of the current tab (all statuses) as a spreadsheet file. */
  const downloadCsv = () => {
    if (!current || !items) return;
    const rows = items.filter((s) => s.type === current.type);
    // French-region Excel expects ";" between columns, English-region Excel ",".
    const sep = navigator.language.toLowerCase().startsWith('fr') ? ';' : ',';
    const csv = toCsv(rows, sep, humanize, (k, v) => (k === 'service' && typeof v === 'string' ? serviceNames[v] ?? v : v));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `poultrypath-${current.label.toLowerCase().replace(/\s+/g, '-')}-${todayLocal()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const act = async (id: Id<'submissions'>, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try { await fn(); } catch (err) { handleError(err); } finally { setBusyId(null); }
  };

  const current = TABS.find((t) => t.type === tab);
  const openCounts = useMemo(() => Object.fromEntries(
    TABS.map((t) => [t.type, items?.filter((s) => s.type === t.type && s.status === t.open).length ?? 0]),
  ), [items]);
  const inTab = useMemo(
    () => (items ?? []).filter((s) => s.type === tab && (showClosed || s.status === current?.open)),
    [items, tab, showClosed, current],
  );
  const filtering = !!search.trim() || period !== 'all' || dueOnly;
  const visible = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const since = period === 'all' ? 0 : Date.now() - Number(period) * 86_400_000;
    const today = todayLocal();
    return inTab.filter((s) =>
      s.submittedAt >= since &&
      (!dueOnly || (!!s.followUp && s.followUp <= today)) &&
      (!words.length || ((text) => words.every((w) => text.includes(w)))(
        searchText(s.data, s.notes, s.data.service ? serviceNames[String(s.data.service)] : ''),
      )),
    );
  }, [inTab, search, period, dueOnly, serviceNames]);
  const clearFilters = () => { setSearch(''); setPeriod('all'); setDueOnly(false); };

  if (!token || !items) {
    const loading = !!token && items === undefined;
    return (
      <section className="page-hero" style={{ minHeight: '60vh' }}>
        <div className="container" style={{ maxWidth: 440 }}>
          <span className="eyebrow">Admin</span>
          <h1 style={{ fontSize: '2rem' }}>Submissions inbox</h1>
          {loading ? <p className="muted">Loading…</p> : (
            <form className="card form" onSubmit={login}>
              <div className="field">
                <label htmlFor="admin-pw">Admin password</label>
                <input id="admin-pw" className="input" type="password" autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <FormError message={error} />
              <button className="btn btn--primary" type="submit" disabled={signingIn}>{signingIn ? 'Checking…' : 'Sign in'}</button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="admin-head">
          <div>
            <span className="eyebrow">Admin</span>
            <h1 style={{ fontSize: '2rem', marginBottom: 0 }}>Submissions inbox</h1>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: '0.85rem' }}>● Live</span>
            <button className="btn btn--outline btn--sm" onClick={logout}><LogOut size={16} /> Sign out</button>
          </div>
        </div>

        <div className="toolbar" style={{ marginTop: 24 }}>
          <div className="segmented segmented--wrap" role="tablist" aria-label="Admin sections">
            {TABS.map((t) => (
              <button key={t.type} role="tab" aria-selected={tab === t.type} className={tab === t.type ? 'active' : ''} onClick={() => setTab(t.type)}>
                {t.label}{openCounts[t.type] ? <span className="count">{openCounts[t.type]}</span> : null}
              </button>
            ))}
            <button role="tab" aria-selected={tab === 'news'} className={tab === 'news' ? 'active' : ''} onClick={() => setTab('news')}>
              <Newspaper size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />News
            </button>
            <button role="tab" aria-selected={tab === 'services'} className={tab === 'services' ? 'active' : ''} onClick={() => setTab('services')}>
              <Briefcase size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Services
            </button>
            <button role="tab" aria-selected={tab === 'courses'} className={tab === 'courses' ? 'active' : ''} onClick={() => setTab('courses')}>
              <GraduationCap size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Courses
            </button>
            <button role="tab" aria-selected={tab === 'testimonials'} className={tab === 'testimonials' ? 'active' : ''} onClick={() => setTab('testimonials')}>
              <MessageSquareQuote size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Testimonials
            </button>
            <button role="tab" aria-selected={tab === 'gallery'} className={tab === 'gallery' ? 'active' : ''} onClick={() => setTab('gallery')}>
              <Images size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Gallery
            </button>
            <button role="tab" aria-selected={tab === 'stats'} className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>
              <BarChart3 size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Stats
            </button>
            <button role="tab" aria-selected={tab === 'errors'} className={tab === 'errors' ? 'active' : ''} onClick={() => setTab('errors')}>
              <AlertTriangle size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Errors
              {errorCount ? <span className="count">{errorCount}</span> : null}
            </button>
          </div>
          {current && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 500 }}>
              <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} style={{ accentColor: 'var(--forest)' }} />
              Show {tab === 'job' ? 'approved & rejected' : 'handled'}
            </label>
          )}
          {current && (
            <button className="btn btn--outline btn--sm" style={{ marginLeft: 'auto' }} onClick={downloadCsv}
              title="Every submission in this tab, including handled ones, with your notes and follow-up dates">
              <Download size={16} /> Download CSV
            </button>
          )}
        </div>

        {current && (
          <div className="admin-filters">
            <div className="admin-filters__search">
              <Search size={18} aria-hidden="true" />
              <label className="visually-hidden" htmlFor="admin-search">Search</label>
              <input id="admin-search" className="input" type="search" placeholder="Search names, phones, notes…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="visually-hidden" htmlFor="admin-period">Received</label>
            <select id="admin-period" className="select" style={{ width: 'auto' }} value={period} onChange={(e) => setPeriod(e.target.value as typeof period)}>
              <option value="all">Any date</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            <label>
              <input type="checkbox" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} style={{ accentColor: 'var(--forest)' }} />
              Follow-up due
            </label>
            {filtering && (
              <>
                <span className="muted" style={{ fontSize: '0.9rem' }}>{visible.length} of {inTab.length}</span>
                <button className="btn btn--outline btn--sm" onClick={clearFilters}><X size={16} /> Clear</button>
              </>
            )}
          </div>
        )}

        <FormError message={error} />

        {tab === 'errors' ? (
          <AdminErrors token={token} onUnauthorized={signOut} />
        ) : tab === 'gallery' ? (
          <AdminGallery token={token} onUnauthorized={signOut} />
        ) : tab === 'testimonials' ? (
          <AdminTestimonials token={token} onUnauthorized={signOut} />
        ) : tab === 'stats' ? (
          <AdminStats token={token} submissions={items} />
        ) : tab === 'services' || tab === 'courses' ? (
          <AdminCatalog key={tab} kind={tab} token={token} onUnauthorized={signOut} />
        ) : !current ? (
          <AdminNews token={token} onUnauthorized={signOut} />
        ) : visible.length === 0 ? (
          <div className="card empty">
            <Inbox size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-dark)' }} />
            {filtering
              ? <>Nothing matches these filters{showClosed ? '' : ` among ${current.open} ${current.label.toLowerCase()}`}. <button className="link-btn" onClick={clearFilters}>Clear filters</button>{!showClosed && <> or tick “Show {tab === 'job' ? 'approved & rejected' : 'handled'}”</>}.</>
              : showClosed ? 'Nothing here yet.' : `No ${current.open} ${current.label.toLowerCase()} — you’re all caught up.`}
          </div>
        ) : (
          <div className="grid" style={{ marginTop: 8 }}>
            {visible.map((s) => (
              <SubmissionCard key={s.id} s={s} busy={busyId === s.id} onStatus={(status) => act(s.id, () => setStatusMutation({ token, id: s.id, status }))}
                onDelete={() => act(s.id, () => removeMutation({ token, id: s.id }))}
                onNotes={(notes, followUp) => act(s.id, () => setNotesMutation({ token, id: s.id, notes, followUp }))} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
