import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { Check, ShieldCheck } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { errorMessage, isUnauthorized } from '../lib/forms';
import { FormError } from '../components/FormBits';

const when = (at: number) => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** "Chrome 131 on Android" from a user-agent string — good enough to spot patterns. */
function browserName(ua: string) {
  const browser = /Edg\/(\d+)/.exec(ua) ? `Edge ${/Edg\/(\d+)/.exec(ua)![1]}`
    : /OPR\/(\d+)/.exec(ua) ? `Opera ${/OPR\/(\d+)/.exec(ua)![1]}`
    : /SamsungBrowser\/(\d+)/.exec(ua) ? `Samsung Internet ${/SamsungBrowser\/(\d+)/.exec(ua)![1]}`
    : /Chrome\/(\d+)/.exec(ua) ? `Chrome ${/Chrome\/(\d+)/.exec(ua)![1]}`
    : /Firefox\/(\d+)/.exec(ua) ? `Firefox ${/Firefox\/(\d+)/.exec(ua)![1]}`
    : /Version\/(\d+).*Safari/.exec(ua) ? `Safari ${/Version\/(\d+)/.exec(ua)![1]}`
    : 'Unknown browser';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} on ${os}` : browser;
}

/** Errors tab of the admin page: errors from visitors' browsers, grouped, most recent first. */
export default function AdminErrors({ token, onUnauthorized }: { token: string; onUnauthorized: (msg: string) => void }) {
  const rows = useQuery(api.errors.adminList, { token });
  const resolve = useMutation(api.errors.resolve);
  const [busy, setBusy] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (id?: Id<'clientErrors'>) => {
    setBusy(true);
    setError(null);
    try { await resolve({ token, id }); setConfirmAll(false); } catch (err) {
      if (isUnauthorized(err)) onUnauthorized(errorMessage(err));
      else setError(errorMessage(err));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <p className="muted" style={{ margin: 0 }}>
          Errors that happened in visitors’ browsers. The same error is grouped with a count. You get an email the first time a new one appears.
          Mark an error resolved once it’s fixed; if it happens again it comes back.
        </p>
        {rows && rows.length > 0 && (confirmAll ? (
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: '0.88rem' }}>Resolve all {rows.length}?</span>
            <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act()}>Resolve all</button>
            <button className="btn btn--outline btn--sm" onClick={() => setConfirmAll(false)}>Cancel</button>
          </span>
        ) : <button className="btn btn--outline btn--sm" onClick={() => setConfirmAll(true)}>Resolve all</button>)}
      </div>
      <FormError message={error} />
      {rows === undefined ? <p className="muted">Loading…</p> : !rows || rows.length === 0 ? (
        <div className="card empty">
          <ShieldCheck size={40} style={{ margin: '0 auto 12px', color: 'var(--success)' }} />
          No errors recorded. Visitors aren’t running into problems.
        </div>
      ) : (
        <div className="grid" style={{ marginTop: 8 }}>
          {rows.map((r) => (
            <article className="card admin-item" key={r._id}>
              <header className="admin-item__head">
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ marginBottom: 4, fontSize: '1.05rem', fontFamily: 'var(--font-body)', overflowWrap: 'anywhere' }}>{r.message}</h3>
                  <div className="muted" style={{ fontSize: '0.88rem' }}>
                    Last on <code>{r.path}</code> · {browserName(r.userAgent)}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span className={`tag ${r.count > 1 ? 'tag--due' : 'tag--gold'}`}>{r.count}×</span>
                  <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>Last {when(r.lastSeen)}</div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>First {when(r.firstSeen)}</div>
                </div>
              </header>
              {r.stack && (
                <details style={{ marginTop: 10 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--forest)', fontSize: '0.9rem' }}>Technical details</summary>
                  <pre className="error-stack">{r.stack}</pre>
                </details>
              )}
              <div className="admin-item__actions">
                <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => act(r._id)}><Check size={16} /> Mark resolved</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
