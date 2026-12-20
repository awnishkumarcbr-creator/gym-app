import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '@/lib/csv';

describe('toCsv', () => {
  it('quotes text, keeps numbers numeric and uses CRLF', () => {
    const csv = toCsv(
      ['member_code', 'name', 'paid', 'due'],
      [
        ['GYM-0001', 'Amit "AK" Sharma, Pune', 1000, 0],
        ['GYM-0002', 'Line\nBreak', 99.5, -10],
      ],
    );
    expect(csv).toBe(
      '"member_code","name","paid","due"\r\n' +
        '"GYM-0001","Amit ""AK"" Sharma, Pune",1000,0\r\n' +
        '"GYM-0002","Line\nBreak",99.5,-10\r\n',
    );
  });

  it('neutralises spreadsheet formula injection in text cells', () => {
    const csv = toCsv(['name', 'mobile'], [['=HYPERLINK("http://evil")', '+919876543210']]);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`);
    expect(csv).toContain(`"'+919876543210"`);
  });

  it('writes null and undefined as empty cells', () => {
    expect(toCsv(['a', 'b'], [[null, undefined]])).toBe('"a","b"\r\n,\r\n');
  });
});

describe('parseCsv', () => {
  it('parses quoted commas, quotes and newlines', () => {
    const rows = parseCsv(
      'name,address,note\r\n"Sharma, Amit","12 ""MG"" Road\nPune",ok\r\n',
    );
    expect(rows).toEqual([
      ['name', 'address', 'note'],
      ['Sharma, Amit', '12 "MG" Road\nPune', 'ok'],
    ]);
  });

  it('handles a BOM, LF endings and no trailing newline', () => {
    expect(parseCsv('﻿a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('drops blank lines and empty input', () => {
    expect(parseCsv('a,b\n\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(parseCsv('')).toEqual([]);
  });

  it('keeps empty cells', () => {
    expect(parseCsv('a,,c\n,2,')).toEqual([
      ['a', '', 'c'],
      ['', '2', ''],
    ]);
  });

  it('round-trips text written by toCsv', () => {
    const csv = toCsv(['name', 'address'], [['Amit "AK" Sharma', 'Line 1\nLine 2, Pune']]);
    expect(parseCsv(csv)).toEqual([
      ['name', 'address'],
      ['Amit "AK" Sharma', 'Line 1\nLine 2, Pune'],
    ]);
  });
});
