import { readLabSession, saveLabSession } from './lab-session';

function trialRowText(row: HTMLTableRowElement) {
  return Array.from(row.cells, (cell) => cell.textContent ?? '');
}

export function appendTrialRow(table: HTMLTableSectionElement, setup: string, result: string) {
  const row = table.insertRow();
  row.insertCell().textContent = setup;
  row.insertCell().textContent = result;
}

export function restoreTrialRows(key: string, table: HTMLTableSectionElement) {
  const saved = readLabSession(key).rows;
  if (!Array.isArray(saved)) return;
  for (const row of saved) {
    if (Array.isArray(row) && row.length === 2 && typeof row[0] === 'string' && typeof row[1] === 'string') {
      appendTrialRow(table, row[0], row[1]);
    }
  }
}

export function saveTrialRows(key: string, table: HTMLTableSectionElement) {
  const rows = Array.from(table.rows, trialRowText);
  return saveLabSession(key, { rows });
}

export function reportTrialSave(status: Element, message: string, saved: boolean) {
  status.classList.toggle('sr-only', saved);
  status.textContent = saved ? message : `${message} Trình duyệt chưa lưu được thay đổi của bảng.`;
}

export function saveLabNotebook(id: string, value: Record<string, unknown>, status: Element) {
  const saved = saveLabSession(id, value);
  status.classList.toggle('sr-only', saved);
  status.textContent = saved ? '' : 'Trình duyệt chưa lưu được thay đổi của sổ đo.';
}

export function downloadTrialTableCsv(filename: string, body: HTMLTableSectionElement) {
  const heading = body.closest('table')?.tHead?.rows[0];
  if (!heading || !body.rows.length) return;
  downloadTrialCsv(filename, [trialRowText(heading), ...Array.from(body.rows, trialRowText)]);
}

function escapeCell(value: string) {
  // Preserve free text, but prevent spreadsheet apps from treating a prediction as a formula.
  const safe = /^[\s\uFEFF]*[=+@-]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function downloadTrialCsv(filename: string, rows: readonly (readonly string[])[]) {
  const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
