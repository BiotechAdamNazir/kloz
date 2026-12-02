const units = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['week', 7 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

const formatters = {
  en: new Intl.RelativeTimeFormat('en', { numeric: 'auto' }),
  bm: new Intl.RelativeTimeFormat('ms', { numeric: 'auto' }),
};

/** Format a snapshot timestamp relative to the current time in English or Malay. */
export function relativeTime(iso, lang = 'en') {
  const locale = /^(bm|ms)(?:-|$)/i.test(lang) ? 'bm' : 'en';
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) {
    return locale === 'bm' ? 'Tarikh tidak diketahui' : 'Unknown date';
  }
  const seconds = Math.trunc((timestamp - Date.now()) / 1000);
  const [unit, size] = units.find(([, span]) => Math.abs(seconds) >= span) ?? ['second', 1];
  return formatters[locale].format(Math.trunc(seconds / size), unit);
}
