import { useMemo, useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useServices } from '../data/catalog';
import { useCourses } from '../data/courseCatalog';

/*
 * Admin → Stats: page views (from the privacy-friendly counter in
 * convex/stats.ts) and inquiries per service / course for a chosen period.
 */

interface Submission {
  type: string;
  data: Record<string, unknown>;
  submittedAt: number;
}

const PAGE_NAMES: Record<string, string> = {
  '/': 'Home', '/services': 'Services', '/training': 'Training', '/start-a-farm': 'Start a Farm',
  '/calculator': 'Profit calculator', '/careers': 'Jobs', '/news': 'News', '/contact': 'Contact / booking',
  '/credits': 'Photo credits', '/faq': 'FAQ', '/gallery': 'Gallery',
};
const pageName = (path: string) =>
  PAGE_NAMES[path] ?? (path.startsWith('/news/') ? 'News articles' : path.startsWith('/calculator') ? 'Profit calculator' : 'Other pages');

const PERIODS = [7, 30, 90] as const;

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** Horizontal bar list, largest first. */
function Bars({ rows, empty }: { rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  if (rows.length === 0) return <p className="muted" style={{ margin: 0 }}>{empty}</p>;
  return (
    <div className="stat-bars">
      {rows.map(([label, n]) => (
        <div className="bar-row" key={label}>
          <span>{label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(n / max) * 100}%` }} /></div>
          <span style={{ textAlign: 'right', fontWeight: 600 }}>{n.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

const ranked = (counts: Map<string, number>) => [...counts.entries()].sort((a, b) => b[1] - a[1]);
const bump = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);

export default function AdminStats({ token, submissions }: { token: string; submissions: Submission[] }) {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const views = useQuery(api.stats.views, { token, days });
  const services = useServices();
  const courses = useCourses();

  const stats = useMemo(() => {
    const since = Date.now() - days * 86_400_000;
    const byPage = new Map<string, number>();
    const byDay = new Map<string, number>();
    for (const r of views ?? []) {
      bump(byPage, pageName(r.path), r.count);
      bump(byDay, r.day, r.count);
    }
    // One bar per day, including days without visits.
    const daily: [string, number][] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = dayKey(new Date(Date.now() - i * 86_400_000));
      daily.push([d, byDay.get(d) ?? 0]);
    }

    const recent = submissions.filter((s) => s.submittedAt >= since);
    const serviceNames = new Map(services.map((s) => [s.id, s.title.en]));
    const courseNames = new Map(courses.map((c) => [c.id, c.title.en]));
    const byService = new Map<string, number>();
    const byCourse = new Map<string, number>();
    const byType = new Map<string, number>();
    for (const s of recent) {
      bump(byType, s.type);
      if (s.type === 'consultation') {
        const id = String(s.data.service ?? '');
        bump(byService, serviceNames.get(id) ?? (id || 'Not specified'));
      }
      if (s.type === 'enrolment') {
        const id = String(s.data.courseId ?? '');
        bump(byCourse, courseNames.get(id) ?? String(s.data.courseTitle ?? id));
      }
    }
    const total = (views ?? []).reduce((n, r) => n + r.count, 0);
    return { total, byPage: ranked(byPage), daily, byService: ranked(byService), byCourse: ranked(byCourse), byType };
  }, [views, submissions, services, courses, days]);

  const maxDay = Math.max(1, ...stats.daily.map(([, n]) => n));
  const inquiries = (stats.byType.get('consultation') ?? 0) + (stats.byType.get('enrolment') ?? 0) + (stats.byType.get('application') ?? 0);

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <p className="muted" style={{ margin: 0 }}>Page views are counted without cookies or personal data, so they’re visits to pages, not unique people.</p>
        <div className="segmented" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p} role="tab" aria-selected={days === p} className={days === p ? 'active' : ''} onClick={() => setDays(p)}>Last {p} days</button>
          ))}
        </div>
      </div>

      <div className="stat-tiles">
        <div className="card stat-tile"><span>Page views</span><strong>{views === undefined ? '…' : stats.total.toLocaleString()}</strong></div>
        <div className="card stat-tile"><span>Consultation requests</span><strong>{stats.byType.get('consultation') ?? 0}</strong></div>
        <div className="card stat-tile"><span>Course registrations</span><strong>{stats.byType.get('enrolment') ?? 0}</strong></div>
        <div className="card stat-tile"><span>Job applications</span><strong>{stats.byType.get('application') ?? 0}</strong></div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Page views per day</h3>
        <div className="stat-daily" role="img" aria-label={`Page views per day over the last ${days} days`}>
          {stats.daily.map(([d, n]) => (
            <div key={d} className="stat-daily__bar" title={`${d}: ${n} views`} style={{ height: `${Math.max(2, (n / maxDay) * 100)}%` }} />
          ))}
        </div>
        <div className="stat-daily__axis muted"><span>{stats.daily[0]?.[0]}</span><span>today</span></div>
      </div>

      <div className="grid grid--2" style={{ marginTop: 20 }}>
        <div className="card"><h3>Most visited pages</h3><Bars rows={stats.byPage} empty="No visits recorded yet." /></div>
        <div className="card">
          <h3>Consultation requests by service</h3>
          <Bars rows={stats.byService} empty="No consultation requests in this period." />
        </div>
        <div className="card">
          <h3>Course registrations by course</h3>
          <Bars rows={stats.byCourse} empty="No course registrations in this period." />
        </div>
        <div className="card">
          <h3>Visits to inquiries</h3>
          <p className="muted" style={{ marginTop: 0 }}>Inquiries (consultations, registrations and applications) per 100 page views.</p>
          <strong style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', color: 'var(--forest)' }}>
            {stats.total ? ((inquiries / stats.total) * 100).toFixed(1) : '—'}
          </strong>
        </div>
      </div>
    </>
  );
}
