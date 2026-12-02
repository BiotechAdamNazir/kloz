export function validTimestamp(value) {
  if (typeof value !== 'string') return false;
  const parts = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(value);
  if (!parts || !Number.isFinite(Date.parse(value))) return false;
  // Date.parse normalises some impossible dates, such as 30 February.
  const midnight = new Date(parts[1] + 'T00:00:00Z');
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().slice(0, 10) === parts[1];
}

export function validWorksheetUrl(value) {
  if (typeof value !== 'string' || !value || /[\u0000-\u0020\u007f\\]/u.test(value)) return false;
  if (value.startsWith('//')) return false;
  if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\/[^/]/i.test(value)) return false;
  try {
    const target = new URL(value, 'https://example.org/jambatan/data/jambatan.json');
    return ['https:', 'http:'].includes(target.protocol);
  } catch {
    return false;
  }
}
