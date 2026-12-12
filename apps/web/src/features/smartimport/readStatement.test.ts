import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { readStatementRows, UnsupportedStatementError } from './readStatement';

function file(name: string, content: string | Uint8Array): File {
  return new File([content as BlobPart], name);
}

function xlsBytes(rows: unknown[][], bookType: 'biff8' | 'xlsx' = 'biff8'): Uint8Array {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows, { cellDates: true }), 'Извод');
  return new Uint8Array(XLSX.write(book, { type: 'array', bookType }));
}

describe('readStatementRows', () => {
  it('reads an old .xls workbook (first sheet, dates as calendar days)', async () => {
    const bytes = xlsBytes([
      ['Датум', 'Опис', 'Износ'],
      [new Date(2026, 11, 11), 'Рамстор', -719],
      ['', '', ''],
      [new Date(2026, 11, 12), 'Плата', 52000.5],
    ]);
    const rows = await readStatementRows(file('izvod.xls', bytes));
    expect(rows).toEqual([
      ['Датум', 'Опис', 'Износ'],
      ['2026-12-11', 'Рамстор', '-719'],
      ['2026-12-12', 'Плата', '52000.5'],
    ]);
  });

  it('reads the old format even when the name has no extension (recognised by its bytes)', async () => {
    const rows = await readStatementRows(
      file(
        'statement',
        xlsBytes([
          ['a', 'b'],
          [1, 2],
        ]),
      ),
    );
    expect(rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('reads an HTML table saved under an .xls name', async () => {
    const html =
      '<table><tr><td>Date</td><td>Amount</td></tr><tr><td>2026-12-11</td><td>-5</td></tr></table>';
    const rows = await readStatementRows(file('export.xls', html));
    expect(rows[0]).toEqual(['Date', 'Amount']);
    expect(rows).toHaveLength(2);
  });

  it('still reads CSV with a semicolon separator', async () => {
    const rows = await readStatementRows(file('a.csv', 'Date;Amount\n2026-12-11;-5,00\n'));
    expect(rows).toEqual([
      ['Date', 'Amount'],
      ['2026-12-11', '-5,00'],
    ]);
  });

  it('reads a Windows-1251 CSV', async () => {
    const text = 'Датум;Износ\n2026-12-11;-5';
    const bytes = Uint8Array.from(text, (ch) => {
      const code = ch.charCodeAt(0);
      return code >= 0x410 && code <= 0x44f ? code - 0x410 + 0xc0 : code;
    });
    const rows = await readStatementRows(file('a.csv', bytes));
    expect(rows[0]).toEqual(['Датум', 'Износ']);
  });

  it('refuses a PDF, by its bytes or its name', async () => {
    await expect(readStatementRows(file('x.csv', '%PDF-1.7 ...'))).rejects.toBeInstanceOf(
      UnsupportedStatementError,
    );
    await expect(readStatementRows(file('x.pdf', 'hello'))).rejects.toBeInstanceOf(
      UnsupportedStatementError,
    );
    await expect(readStatementRows(file('x.ods', 'hello'))).rejects.toBeInstanceOf(
      UnsupportedStatementError,
    );
  });
});
