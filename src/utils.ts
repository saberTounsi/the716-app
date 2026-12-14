export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const pad = (n: number) => String(n).padStart(2, '0');

/** '2026-12-12' → 'samedi 12 déc.' */
export const fmtDate = (s: string) => {
  const d = new Date(s + 'T12:00:00');
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** Horodatage ISO ou ms → '12 déc. · 20:30' */
export const fmtDateTime = (ts: string | number) => {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Horodatage → 'samedi 12 déc. à 20:30' */
export const fmtLong = (ts: string) => {
  const d = new Date(ts);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} à ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Date locale → 'AAAA-MM-JJ' */
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
