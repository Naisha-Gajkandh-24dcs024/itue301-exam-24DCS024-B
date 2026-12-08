import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayInputDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const BookAppointmentPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayInputDate());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors.');
        }
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        setError(err.message || 'Unable to load doctors.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  // Derive payable fee during render (never stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');

    if (!doctorId) {
      setError('Please select an available doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not complete booking.');
        return;
      }

      setBookedNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch {
      setError('Network error while submitting appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book an Appointment</h1>
          <p className="page-subtitle">
            Select a specialist, date, and 30-minute consultation slot. Video visits include a 20% discount.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline">
          View My Appointments
        </Link>
      </div>

      <div className="booking-layout">
        <section className="surface-card">
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '18px' }}>
              {error}
            </div>
          )}

          {bookedNo && (
            <div className="alert alert-success" role="status" style={{ marginBottom: '18px' }}>
              <strong>Appointment Confirmed!</strong> Reference Number:{' '}
              <code>{bookedNo}</code>.{' '}
              <Link to="/my-appointments" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                Track in My Appointments
              </Link>
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-group">
              <span className="form-label">1. Select Specialist</span>
              {loadingDoctors ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 0' }}>
                  <span className="spinner-ring" aria-hidden="true" />
                  <span style={{ color: 'var(--charcoal-muted)', fontSize: '0.92rem' }}>
                    Loading available specialists…
                  </span>
                </div>
              ) : (
                <div className="doctor-list-grid">
                  {doctors.map((doc) => (
                    <button
                      key={doc._id}
                      type="button"
                      disabled={!doc.isAvailable}
                      className={`doctor-option ${doctorId === doc._id ? 'selected' : ''}`}
                      onClick={() => setDoctorId(doc._id)}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{doc.name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)', margin: '2px 0 8px' }}>
                        {doc.specialization}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--forest)' }}>
                          ₹{doc.consultationFee}
                        </span>
                        <span
                          style={{
                            color: doc.isAvailable ? 'var(--forest)' : '#8F472D',
                            fontWeight: 600,
                          }}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="appt-date">
                  2. Appointment Date
                </label>
                <input
                  id="appt-date"
                  type="date"
                  className="form-control"
                  min={getTodayInputDate()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="appt-slot">
                  3. Time Slot
                </label>
                <select
                  id="appt-slot"
                  className="form-control"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                >
                  {ALLOWED_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="visit-type">
                  4. Visit Type
                </label>
                <select
                  id="visit-type"
                  className="form-control"
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value)}
                >
                  <option value="in-person">In-person (100%)</option>
                  <option value="video">Video (80% fee)</option>
                </select>
              </div>
            </div>

            <div style={{ paddingTop: '6px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || loadingDoctors || !selectedDoctor}
              >
                {submitting && <span className="spinner-ring light" aria-hidden="true" />}
                {submitting ? 'Confirming Slot…' : 'Confirm Appointment'}
              </button>
            </div>
          </form>
        </section>

        <aside className="surface-cream">
          <h2 style={{ fontSize: '1.6rem', marginBottom: '14px' }}>Booking Summary</h2>
          <div style={{ display: 'grid', gap: '12px', fontSize: '0.92rem' }}>
            <div>
              <span className="meta-label">Specialist</span>
              <span className="meta-value">
                {selectedDoctor ? `${selectedDoctor.name} (${selectedDoctor.specialization})` : 'Not selected'}
              </span>
            </div>
            <div>
              <span className="meta-label">Schedule</span>
              <span className="meta-value">
                {date} at {timeSlot}
              </span>
            </div>
            <div>
              <span className="meta-label">Visit Mode</span>
              <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                {visitType}
              </span>
            </div>
            <div
              style={{
                marginTop: '8px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontWeight: 600 }}>Payable fee:</span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--forest)' }}>
                ₹{payableFee}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default BookAppointmentPage;
