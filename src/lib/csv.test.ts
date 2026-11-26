import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

const row = (data: Record<string, unknown>, extra: Partial<{ notes: string; followUp: string }> = {}) => ({
  submittedAt: Date.UTC(2026, 10, 26, 9, 30), status: 'new', followUp: '', notes: '', data, ...extra,
});

describe('toCsv', () => {
  it('writes a header, fixed columns and every field once', () => {
    const csv = toCsv([row({ name: 'Ama', phone: '123' }), row({ name: 'Kofi', email: 'k@x.com', courseId: 'intro' })], ',', (k) => k.toUpperCase());
    const lines = csv.replace('﻿', '').trim().split('\r\n');
    expect(lines[0]).toBe('Submitted,Status,Follow up,Notes,NAME,PHONE,EMAIL');
    expect(lines[1]).toBe('2026-11-26 09:30,new,,,Ama,123,');
    expect(lines[2]).toBe('2026-11-26 09:30,new,,,Kofi,,k@x.com');
  });

  it('quotes separators, quotes and new lines, and defuses formulas', () => {
    const csv = toCsv([row({ message: 'Hi; "we" need\nhelp', name: '=HYPERLINK("x")' }, { notes: 'a,b' })], ';', (k) => k);
    expect(csv).toContain('"Hi; ""we"" need\nhelp"');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(';a,b;');
  });

  it('starts with a byte-order mark for Excel', () => {
    expect(toCsv([], ',', (k) => k).startsWith('﻿')).toBe(true);
  });
});
