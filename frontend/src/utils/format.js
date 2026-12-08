// DD/MM/YYYY from an ISO date string (uses the UTC calendar day the server stored).
export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

// Fee rule: consultationFee, or 80% (nearest rupee) for video visits.
export function computeFee(consultationFee, visitType) {
  if (consultationFee == null) return null;
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
