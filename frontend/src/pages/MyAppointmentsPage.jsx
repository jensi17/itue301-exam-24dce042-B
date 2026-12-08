import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    api('/appointments/my', { token })
      .then((res) => active && setAppointments(res.data))
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
        } else {
          setError('Unable to load your appointments. Please try again.');
        }
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Filters combine on the already-fetched array (no new request).
  const visible = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  );

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    setNotice('');
    try {
      const res = await api(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      setAppointments((list) => list.map((a) => (a._id === target._id ? res.data : a)));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
      } else {
        setNotice(err.message);
      }
    }
  };

  return (
    <div className="page">
      <h2>My appointments</h2>
      <div className="filters">
        <label>Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <label>Visit type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {TYPE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      </div>

      {notice && <div className="alert alert-err">{notice}</div>}
      {loading && <p className="muted">Loading your appointments…</p>}
      {!loading && error && <div className="alert alert-err" role="alert">{error}</div>}
      {!loading && !error && visible.length === 0 && (
        <p className="muted">{appointments.length === 0 ? 'You have no appointments yet.' : 'No appointments match the selected filters.'}</p>
      )}

      <div className="grid">
        {visible.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorId?.name ?? 'Unknown doctor'}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
