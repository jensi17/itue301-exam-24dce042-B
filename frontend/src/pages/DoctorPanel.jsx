import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';
import { STATUS_COLORS } from '../utils/statusColors';

const NEXT = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' };

export default function DoctorPanel() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/appointments', { token }), api('/doctors')])
      .then(([a, d]) => { setAppointments(a.data); setDoctors(d.data); })
      .catch(() => setError('Unable to load doctor tools. Please try again.'))
      .finally(() => setLoading(false));
  }, [token]);

  const advance = async (a) => {
    setError('');
    try {
      const res = await api(`/appointments/${a._id}/status`, { method: 'PATCH', token, body: { status: NEXT[a.status] } });
      setAppointments((list) => list.map((x) => (x._id === a._id ? res.data : x)));
    } catch (err) { setError(err.message); }
  };

  const toggle = async (d) => {
    setError('');
    try {
      const res = await api(`/doctors/${d._id}`, { method: 'PATCH', token });
      setDoctors((list) => list.map((x) => (x._id === d._id ? res.data : x)));
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="page">
      <h2>Doctor Panel</h2>
      {error && <div className="alert alert-err" role="alert">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      <h3>Availability</h3>
      <div className="grid">
        {doctors.map((d) => (
          <div key={d._id} className="card">
            <strong>{d.name}</strong>
            <div className="muted">{d.specialization} · ₹{d.consultationFee}</div>
            <p>{d.isAvailable ? 'Available' : 'Unavailable'}</p>
            <button className="btn btn-outline" onClick={() => toggle(d)}>
              Mark {d.isAvailable ? 'unavailable' : 'available'}
            </button>
          </div>
        ))}
      </div>

      <h3>Patient visits</h3>
      {!loading && appointments.length === 0 && <p className="muted">No appointments yet.</p>}
      <div className="grid">
        {appointments.map((a) => (
          <div key={a._id} className="card appt-card">
            <header className="appt-head">
              <span className="appt-no">{a.appointmentNo}</span>
              <span className="pill" style={STATUS_COLORS[a.status]}>{a.status}</span>
            </header>
            <strong>{a.patientId?.name ?? 'Patient'}</strong>
            <div className="muted">{a.doctorId?.name} · {formatDate(a.date)} · {a.timeSlot} · {a.visitType}</div>
            {NEXT[a.status] && (
              <button className="btn btn-primary" onClick={() => advance(a)}>Move to {NEXT[a.status]}</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
