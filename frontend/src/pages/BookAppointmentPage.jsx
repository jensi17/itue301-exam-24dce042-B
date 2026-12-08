import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { computeFee, TIME_SLOTS } from '../utils/format';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    api('/doctors')
      .then((res) => setDoctors(res.data))
      .catch(() => setError('Unable to load doctors. Please try again.'))
      .finally(() => setLoadingDoctors(false));
  }, []);

  // Derived during render (not stored in state).
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = computeFee(selectedDoctor?.consultationFee, visitType);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    if (!doctorId || !date || !timeSlot) return setError('Please select a doctor, date and time slot');
    setSubmitting(true);
    try {
      const res = await api('/appointments', { method: 'POST', token, body: { doctorId, date, timeSlot, visitType } });
      setBookedNo(res.data.appointmentNo);
      setTimeSlot('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>Book an appointment</h2>
        {bookedNo && <div className="alert alert-ok">Appointment booked! Your appointment number: <strong>{bookedNo}</strong>{' '}<Link to="/my-appointments">View my appointments</Link></div>}
        {error && <div className="alert alert-err" role="alert">{error}</div>}

        <label>Doctor
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} disabled={loadingDoctors}>
            <option value="">{loadingDoctors ? 'Loading doctors…' : 'Select a doctor'}</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                {d.name} – {d.specialization} (₹{d.consultationFee}){d.isAvailable ? '' : ' – unavailable'}
              </option>
            ))}
          </select>
        </label>

        <label>Date
          <input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label>Time slot
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
            <option value="">Select a slot</option>
            {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>

        <fieldset className="radio-row">
          <legend>Visit type</legend>
          {['in-person', 'video'].map((t) => (
            <label key={t} className="radio">
              <input type="radio" name="visitType" value={t} checked={visitType === t} onChange={() => setVisitType(t)} />
              {t === 'video' ? 'Video (20% off)' : 'In-person'}
            </label>
          ))}
        </fieldset>

        <div className="fee-box">Payable fee: <strong>₹{payableFee ?? '___'}</strong></div>

        <button className="btn btn-primary" disabled={submitting}>{submitting ? 'Booking…' : 'Book appointment'}</button>
      </form>
    </div>
  );
}
