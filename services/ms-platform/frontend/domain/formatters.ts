export function formatCop(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return '$' + safe.toLocaleString('es-CO');
}

function sanitizeCsvCell(cell: string | number | null | undefined): string {
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? String(cell) : '0';
  }
  let raw = String(cell ?? '');
  const trimmed = raw.trimStart();
  if (/^[=+\-@\t\r]/.test(trimmed) && !/^-\d+(\.\d+)?$/.test(trimmed)) {
    raw = "'" + raw;
  }
  return `"${raw.replace(/"/g, '""')}"`;
}

export function downloadCsvUtf8(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly (string | number)[])[]
): void {
  const lines = [headers.map((h) => sanitizeCsvCell(h)).join(';')];
  for (const r of rows) {
    lines.push(r.map((cell) => sanitizeCsvCell(cell)).join(';'));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function normalizeSearchToken(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
