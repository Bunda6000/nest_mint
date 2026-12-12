import { parseCsv } from './csv';

/** The file is a kind we cannot read (PDF, OpenDocument, Numbers, ...). */
export class UnsupportedStatementError extends Error {}

const UNSUPPORTED = /\.(pdf|ods|numbers|xlsb|xlsm|doc|docx|jpe?g|png|heic)$/i;

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, i) => bytes[i] === byte);
}

async function readBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === 'function') return new Uint8Array(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** UTF-8 text; falls back to Windows-1251, which many Macedonian bank exports use. */
function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1251').decode(bytes);
  }
}

/** Cells as plain text; dates as YYYY-MM-DD from the calendar date the sheet shows. */
function asText(cell: unknown): string {
  if (cell instanceof Date) {
    // SheetJS builds dates in local time, so read the local calendar day, not the UTC one.
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${cell.getFullYear()}-${pad(cell.getMonth() + 1)}-${pad(cell.getDate())}`;
  }
  return cell == null ? '' : String(cell).trim();
}

/** Old Excel (.xls, also the HTML or text some banks save under that name), first sheet. */
async function readXls(bytes: Uint8Array): Promise<string[][]> {
  const XLSX = await import('xlsx');
  const book = XLSX.read(bytes, { type: 'array', cellDates: true });
  const sheet = book.Sheets[book.SheetNames[0] ?? ''];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: '' });
  return rows.map((row) => row.map(asText)).filter((row) => row.some((c) => c !== ''));
}

/** New Excel (.xlsx), first sheet. */
async function readXlsx(file: File): Promise<string[][]> {
  const { default: readXlsxFile } = await import('read-excel-file/browser');
  const sheets = await readXlsxFile(file);
  return (sheets[0]?.data ?? []).map((row) =>
    row.map((cell) =>
      cell instanceof Date ? cell.toISOString().slice(0, 10) : cell == null ? '' : String(cell),
    ),
  );
}

/**
 * A bank statement file as rows of text cells. Reads CSV/TSV/TXT, .xlsx and .xls.
 * Throws `UnsupportedStatementError` for kinds we cannot read, such as PDF.
 */
export async function readStatementRows(file: File): Promise<string[][]> {
  const bytes = await readBytes(file);
  const head = bytes.subarray(0, 8);
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46]) || UNSUPPORTED.test(file.name))
    throw new UnsupportedStatementError(file.name);
  if (startsWith(head, [0x50, 0x4b])) return readXlsx(file);
  if (startsWith(head, [0xd0, 0xcf, 0x11, 0xe0]) || /\.xls$/i.test(file.name))
    return readXls(bytes);
  return parseCsv(decodeText(bytes));
}
