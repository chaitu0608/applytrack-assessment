// "2026-03-04T00:00:00Z" -> "4 Mar 2026". Dates are stored as midnight UTC, so they are
// also displayed in UTC; otherwise users west of UTC would see the previous day.
export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Date -> "YYYY-MM-DD" for <input type="date">
export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

// Today's date in the user's own time zone, as "YYYY-MM-DD".
export function todayInputDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
