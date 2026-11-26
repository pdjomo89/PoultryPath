/**
 * CSV export for the admin inbox. Pure so it can be tested.
 *
 * Excel picks the column separator from the computer's region: French-region
 * Excel expects ";" and English-region Excel ",". The caller passes the right
 * one; the file starts with a byte-order mark so accents (é, ç…) show
 * correctly in Excel.
 */

export interface CsvRow {
  submittedAt: number;
  status: string;
  followUp: string;
  notes: string;
  data: Record<string, unknown>;
}

const cell = (v: unknown, sep: string) => {
  const s = Array.isArray(v) ? v.join('; ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v == null ? '' : String(v);
  // Quote when needed; double any quotes. A leading = + - @ would make a
  // spreadsheet treat the text as a formula, so prefix it with an apostrophe.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /["\n\r]/.test(safe) || safe.includes(sep) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/**
 * One line per submission. Fixed columns first, then every form field that
 * appears in any row, in first-seen order. `label` turns field keys into
 * headings; `value` can replace a raw value (e.g. a service id by its name).
 */
export function toCsv(rows: CsvRow[], sep: ',' | ';', label: (key: string) => string, value: (key: string, v: unknown) => unknown = (_k, v) => v) {
  const keys: string[] = [];
  for (const r of rows) for (const k of Object.keys(r.data)) if (!keys.includes(k) && !k.endsWith('Id')) keys.push(k);
  const header = ['Submitted', 'Status', 'Follow up', 'Notes', ...keys.map(label)];
  const lines = rows.map((r) => [
    new Date(r.submittedAt).toISOString().slice(0, 16).replace('T', ' '),
    r.status,
    r.followUp,
    r.notes,
    ...keys.map((k) => value(k, r.data[k])),
  ]);
  return '﻿' + [header, ...lines].map((line) => line.map((v) => cell(v, sep)).join(sep)).join('\r\n') + '\r\n';
}
