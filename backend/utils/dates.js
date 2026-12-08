// Dates are stored at midnight UTC so two bookings for the same day compare equal.
function parseDateOnly(value) {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const str = value instanceof Date ? value.toISOString() : value;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // reject overflow such as 2026-02-31
  if (d.getUTCMonth() !== +m[2] - 1) return null;
  return d;
}

function todayUTC() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

module.exports = { parseDateOnly, todayUTC };
