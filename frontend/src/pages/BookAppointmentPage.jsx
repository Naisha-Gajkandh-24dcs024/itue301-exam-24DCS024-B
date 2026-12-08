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

const formatInputDate = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayInputDate = () => formatInputDate(new Date());

const getTomorrowInputDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatInputDate(d);
};

const isSlotPassedToday = (slot, selectedDate) => {
  if (selectedDate !== getTodayInputDate()) return false;
  const now = new Date();
  const [hour, minute] = slot.split(':').map(Number);
  return hour * 60 + minute <= now.getHours() * 60 + now.getMinutes();
};

const formatDisplayDate = (isoDate) => {
  if (!isoDate || !isoDate.includes('-')) return '--/--/----';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

const BookAppointmentPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const todayStr = getTodayInputDate();
  const allTodaySlotsPassed = ALLOWED_SLOTS.every((s) => isSlotPassedToday(s, todayStr));

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(allTodaySlotsPassed ? getTomorrowInputDate() : todayStr);
  const [timeSlot, setTimeSlot] = useState(() => {
    const initialDate = allTodaySlotsPassed ? getTomorrowInputDate() : todayStr;
    return ALLOWED_SLOTS.find((s) => !isSlotPassedToday(s, initialDate)) || ALLOWED_SLOTS[0];
  });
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
          throw new Error(data.message || 'Failed to load specialists.');
        }
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch {
        setError('Unable to load specialists right now. Please refresh and try again.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  const handleDateChange = (nextDate) => {
    setDate(nextDate);
    if (isSlotPassedToday(timeSlot, nextDate)) {
      const nextValid = ALLOWED_SLOTS.find((s) => !isSlotPassedToday(s, nextDate));
      setTimeSlot(nextValid || '');
    }
  };

  // Derive fees during render (never stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const originalFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(originalFee * 0.8)
      : originalFee
    : 0;
  const discountAmount = originalFee - payableFee;

  const noSlotsLeftForSelectedDate = ALLOWED_SLOTS.every((s) => isSlotPassedToday(s, date));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');

    if (!doctorId) {
      setError('Please select an available specialist.');
      return;
    }
    if (!date || date < todayStr) {
      setError('Please select today or a future date.');
      return;
    }
    if (!timeSlot || isSlotPassedToday(timeSlot, date)) {
      setError('Please select an upcoming time slot.');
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
        setError(data.message || 'Could not complete booking. Please try another slot.');
        return;
      }

      setBookedNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch {
      setError('Unable to reach MediSlot server. Please check your connection.');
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
            Choose a specialist, pick an open morning slot, and select your preferred visit mode.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline">
          View My Appointments
        </Link>
      </div>

      <div className="booking-stepper-5" aria-label="Booking progress">
        <div className={`stepper-item ${selectedDoctor ? 'active' : ''}`}>
          <span className="stepper-num">1</span>
          <span>Doctor</span>
        </div>
        <div className={`stepper-item ${date && timeSlot ? 'active' : ''}`}>
          <span className="stepper-num">2</span>
          <span>Date &amp; Time</span>
        </div>
        <div className={`stepper-item ${visitType ? 'active' : ''}`}>
          <span className="stepper-num">3</span>
          <span>Visit Type</span>
        </div>
        <div className={`stepper-item ${selectedDoctor && date && timeSlot ? 'active' : ''}`}>
          <span className="stepper-num">4</span>
          <span>Review</span>
        </div>
        <div className={`stepper-item ${bookedNo ? 'active' : ''}`}>
          <span className="stepper-num">5</span>
          <span>Confirmed</span>
        </div>
      </div>

      <div className="booking-layout">
        <section className="surface-card">
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {bookedNo && (
            <div className="alert alert-success" role="status" style={{ marginBottom: '16px' }}>
              <strong>Appointment Confirmed!</strong> Reference Number:{' '}
              <code>{bookedNo}</code>.{' '}
              <Link to="/my-appointments" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                Go to My Appointments →
              </Link>
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-group">
              <span className="form-label">1. Select Specialist</span>
              {loadingDoctors ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 0' }}>
                  <span className="spinner-ring" aria-hidden="true" />
                  <span style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem' }}>
                    Loading clinic specialists…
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{doc.name}</div>
                        <span
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '6px',
                            background: 'var(--bg-cream)',
                            color: 'var(--forest)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                          aria-hidden="true"
                        >
                          +
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)', margin: '2px 0 10px' }}>
                        {doc.specialization}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--forest)' }}>
                          ₹{doc.consultationFee}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            color: doc.isAvailable ? 'var(--forest)' : '#8F472D',
                            fontWeight: 600,
                          }}
                        >
                          <span className={`status-dot ${doc.isAvailable ? 'available' : 'unavailable'}`} />
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="appt-date">
                2. Appointment Date
              </label>
              <input
                id="appt-date"
                type="date"
                className="form-control"
                style={{ maxWidth: '240px' }}
                min={todayStr}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                required
              />
              <span className="form-hint">
                Selected: {formatDisplayDate(date)}
                {noSlotsLeftForSelectedDate
                  ? ' — All morning slots for today have passed. Please choose tomorrow or a future date.'
                  : ''}
              </span>
            </div>

            <div className="form-group">
              <span className="form-label">3. Select 30-Minute Time Slot</span>
              <div className="slot-grid" role="radiogroup" aria-label="Time slots">
                {ALLOWED_SLOTS.map((slot) => {
                  const passed = isSlotPassedToday(slot, date);
                  const selected = timeSlot === slot && !passed;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={passed}
                      className={`slot-btn ${selected ? 'selected' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                      aria-pressed={selected}
                    >
                      <span>{slot}</span>
                      {passed && (
                        <span style={{ fontSize: '0.68rem', fontWeight: 500 }}>Passed</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">4. Visit Type</span>
              <div className="visit-type-grid">
                <button
                  type="button"
                  className={`visit-card ${visitType === 'in-person' ? 'selected' : ''}`}
                  onClick={() => setVisitType('in-person')}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>In-person Consultation</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)', marginTop: '2px' }}>
                    Standard clinic visit (100% fee)
                  </div>
                </button>
                <button
                  type="button"
                  className={`visit-card ${visitType === 'video' ? 'selected' : ''}`}
                  onClick={() => setVisitType('video')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.94rem' }}>Video Consultation</span>
                    <span className="video-badge">20% OFF</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)', marginTop: '2px' }}>
                    Remote consultation (80% fee)
                  </div>
                </button>
              </div>
            </div>

            <div style={{ paddingTop: '4px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || loadingDoctors || !selectedDoctor || !timeSlot}
              >
                {submitting && <span className="spinner-ring light" aria-hidden="true" />}
                {submitting ? 'Confirming Slot…' : 'Confirm Appointment'}
              </button>
            </div>
          </form>
        </section>

        <aside className="surface-cream">
          <h2 className="section-title">Booking Summary</h2>
          <div style={{ display: 'grid', gap: '12px', fontSize: '0.9rem' }}>
            <div>
              <span className="meta-label">Specialist</span>
              <span className="meta-value">{selectedDoctor ? selectedDoctor.name : 'Not selected'}</span>
            </div>
            <div>
              <span className="meta-label">Specialization</span>
              <span className="meta-value">{selectedDoctor ? selectedDoctor.specialization : '—'}</span>
            </div>
            <div>
              <span className="meta-label">Date &amp; Time</span>
              <span className="meta-value">
                {formatDisplayDate(date)} · {timeSlot || 'No slot selected'}
              </span>
            </div>
            <div>
              <span className="meta-label">Visit Type</span>
              <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                {visitType}
              </span>
            </div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', display: 'grid', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                <span style={{ color: 'var(--charcoal-muted)' }}>Original consultation fee</span>
                <span>₹{originalFee}</span>
              </div>
              {visitType === 'video' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--forest)' }}>
                  <span>Video consultation discount (20%)</span>
                  <span>-₹{discountAmount}</span>
                </div>
              )}
              <div
                style={{
                  marginTop: '6px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ fontWeight: 700 }}>Payable fee:</span>
                <span style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--forest)' }}>
                  ₹{payableFee}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default BookAppointmentPage;
