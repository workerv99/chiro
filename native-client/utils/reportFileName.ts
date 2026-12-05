const MAX_BASE_LENGTH = 80;

/** Readable, filesystem- and URI-safe name for a shared PDF report. */
export function reportFileName(baseName: string): string {
  const safe = baseName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .slice(0, MAX_BASE_LENGTH)
    .replace(/^[_-]+|[_-]+$/g, '');
  return `${safe || 'reporte'}.pdf`;
}
