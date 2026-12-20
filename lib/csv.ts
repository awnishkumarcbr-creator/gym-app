/**
 * Small CSV reader/writer used by the members export and the import script.
 * No external dependency, so it behaves the same on Node, Vercel and in tests.
 */

export type CsvValue = string | number | null | undefined;

/**
 * Guard against spreadsheet formula injection (=, +, -, @, tab, CR at the start of a cell).
 * Numeric values are written as numbers, so negative amounts stay numeric.
 */
function guardFormula(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function toCell(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  const safe = guardFormula(value);
  // Always quote text cells: simplest correct way to handle commas, quotes and newlines.
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Build a CSV document (CRLF line endings, trailing newline). */
export function toCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers.map(toCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(toCell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

/**
 * Parse CSV text into rows of strings. Handles:
 *  - quoted fields, commas and newlines inside quotes, doubled quotes ("")
 *  - LF, CRLF and CR line endings
 *  - a UTF-8 BOM at the start
 * Completely empty trailing lines are dropped.
 */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldWasQuoted = false;

  const endField = () => {
    row.push(field);
    field = '';
    fieldWasQuoted = false;
  };
  const endRow = () => {
    endField();
    // Drop rows that are entirely empty (e.g. blank lines in a spreadsheet export).
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && field === '' && !fieldWasQuoted) {
      inQuotes = true;
      fieldWasQuoted = true;
    } else if (char === ',') {
      endField();
    } else if (char === '\r') {
      if (text[i + 1] === '\n') i += 1;
      endRow();
    } else if (char === '\n') {
      endRow();
    } else {
      field += char;
    }
  }

  // Last line without a trailing newline.
  if (field !== '' || row.length > 0) endRow();

  return rows;
}
