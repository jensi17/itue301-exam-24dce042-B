import { formatDate } from '../utils/format';

const STATUS_COLORS = {
  booked: { background: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { background: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { background: '#ffedd5', color: '#c2410c' },
  completed: { background: '#dcfce7', color: '#15803d' },
  cancelled: { background: '#e5e7eb', color: '#4b5563' },
};

// Presentational: receives data + onCancel, never calls the API itself.
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <article className="card appt-card">
      <header className="appt-head">
        <span className="appt-no">{appointmentNo}</span>
        <span className="pill" style={STATUS_COLORS[status]}>{status}</span>
      </header>
      <h3 className="appt-doctor">
        {doctorName}
        {visitType === 'video' && <span className="tag-video">VIDEO</span>}
      </h3>
      <dl className="appt-details">
        <div><dt>Date</dt><dd>{formatDate(date)}</dd></div>
        <div><dt>Time</dt><dd>{timeSlot}</dd></div>
        <div><dt>Visit</dt><dd>{visitType}</dd></div>
        <div><dt>Fee</dt><dd>₹{fee}</dd></div>
      </dl>
      {status === 'booked' && (
        <button className="btn btn-danger" onClick={() => onCancel(appointmentNo)}>Cancel</button>
      )}
    </article>
  );
}
