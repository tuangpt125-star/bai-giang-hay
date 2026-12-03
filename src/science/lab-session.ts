// Journals are per station and per tab. No accounts or network calls are needed.
const key = (id: string) => 'bai-giang-hay:lab:v1:' + id;

export function readLabSession(id: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key(id)) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function saveLabSession(id: string, value: Record<string, unknown>) {
  try { sessionStorage.setItem(key(id), JSON.stringify(value)); }
  catch { /* The current page still keeps its live notebook if storage is unavailable. */ }
}
