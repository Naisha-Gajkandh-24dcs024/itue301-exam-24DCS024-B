import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

const formatDateDDMMYYYY = (dateValue) => {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '--/--/----';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const DoctorPanel = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [apptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments/doctor`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/doctors`),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const apptData = await apptRes.json();
        const docData = await docRes.json();

        if (!apptRes.ok) throw new Error(apptData.message || 'Failed to load appointments.');
        if (!docRes.ok) throw new Error(docData.message || 'Failed to load doctors.');

        setAppointments(apptData.appointments || []);
        setDoctors(docData.doctors || []);
      } catch (err) {
        setError(err.message || 'Unable to load doctor dashboard.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (appointmentId) => {
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((a) => (a._id === appointmentId ? data.appointment : a))
      );
      setFeedback(
        `Appointment ${data.appointment.appointmentNo} moved to "${data.appointment.status}".`
      );
    } catch {
      setError('Network error updating appointment status.');
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update doctor availability.');
        return;
      }

      setDoctors((prev) =>
        prev.map((d) => (d._id === doctorId ? data.doctor : d))
      );
      setFeedback(
        `${data.doctor.name} is now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'} (cache invalidated).`
      );
    } catch {
      setError('Network error toggling availability.');
    }
  };

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Consultation Panel</h1>
          <p className="page-subtitle">
            Advance patient visits through the clinical workflow and manage specialist availability.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '18px' }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '18px' }}>
          {error}
        </div>
      )}

      <section className="surface-card" style={{ marginBottom: '26px' }}>
        <h2 style={{ fontSize: '1.55rem', marginBottom: '14px' }}>Specialist Availability</h2>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="spinner-ring" aria-hidden="true" />
            <span>Loading specialists…</span>
          </div>
        ) : (
          <div className="doctor-list-grid">
            {doctors.map((doc) => (
              <div key={doc._id} className="surface-cream" style={{ display: 'grid', gap: '10px' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{doc.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)' }}>
                    {doc.specialization} · ₹{doc.consultationFee}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: doc.isAvailable ? 'var(--forest)' : '#8F472D',
                    }}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    Toggle
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card">
        <h2 style={{ fontSize: '1.55rem', marginBottom: '14px' }}>Patient Queue</h2>
        {loading ? (
          <div className="appointments-grid">
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : appointments.length === 0 ? (
          <p style={{ color: 'var(--charcoal-muted)' }}>No appointments scheduled yet.</p>
        ) : (
          <div className="appointments-grid">
            {appointments.map((appt) => {
              const nextLabel = NEXT_STATUS_LABEL[appt.status];
              return (
                <article key={appt._id} className="appointment-card">
                  <div className="appointment-card-top">
                    <div>
                      <div className="appointment-no">{appt.appointmentNo}</div>
                      <h3 className="appointment-doctor">
                        {appt.patientId?.name || 'Patient'}
                      </h3>
                      <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)' }}>
                        with {appt.doctorId?.name || 'Doctor'}
                      </div>
                    </div>
                    <span className="role-pill">{appt.status}</span>
                  </div>

                  <div className="appointment-meta">
                    <div>
                      <span className="meta-label">Date</span>
                      <span className="meta-value">{formatDateDDMMYYYY(appt.date)}</span>
                    </div>
                    <div>
                      <span className="meta-label">Time Slot</span>
                      <span className="meta-value">{appt.timeSlot}</span>
                    </div>
                    <div>
                      <span className="meta-label">Visit Type</span>
                      <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                        {appt.visitType}
                      </span>
                    </div>
                    <div>
                      <span className="meta-label">Fee</span>
                      <span className="meta-value">₹{appt.fee}</span>
                    </div>
                  </div>

                  <div className="appointment-card-footer">
                    <span style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)' }}>
                      {appt.patientId?.phone || ''}
                    </span>
                    {nextLabel && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleAdvanceStatus(appt._id)}
                      >
                        {nextLabel}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};

export default DoctorPanel;
