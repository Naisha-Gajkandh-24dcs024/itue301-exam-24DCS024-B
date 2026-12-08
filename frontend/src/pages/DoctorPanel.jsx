import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConsultationEditorModal from '../components/ConsultationEditorModal';
import InteractiveModel3D from '../components/InteractiveModel3D';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

const WORKFLOW_STEPS = ['booked', 'checked-in', 'in-consultation', 'completed'];

const formatDateDDMMYYYY = (dateValue) => {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '--/--/----';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const getTodayUtcIsoPrefix = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const DoctorPanel = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingDoctorId, setTogglingDoctorId] = useState(null);
  const [updatingApptId, setUpdatingApptId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [editingAppt, setEditingAppt] = useState(null);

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
        if (!docRes.ok) throw new Error(docData.message || 'Failed to load specialists.');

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
    setUpdatingApptId(appointmentId);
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
        setError(data.message || 'Failed to update appointment status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((a) => (a._id === appointmentId ? data.appointment : a))
      );
      setFeedback(
        `Appointment ${data.appointment.appointmentNo} moved to "${data.appointment.status}".`
      );
    } catch {
      setError('Network error while updating appointment status.');
    } finally {
      setUpdatingApptId(null);
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    setError('');
    setTogglingDoctorId(doctorId);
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
      setError('Network error while toggling availability.');
    } finally {
      setTogglingDoctorId(null);
    }
  };

  const todayPrefix = getTodayUtcIsoPrefix();
  const todaysCount = appointments.filter(
    (a) => a.date && String(a.date).startsWith(todayPrefix) && a.status !== 'cancelled'
  ).length;
  const activeQueueCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Consultation Panel</h1>
          <p className="page-subtitle">
            Signed in as <strong>{user?.name || 'Doctor'}</strong> — manage specialist availability and
            advance patient visits.
          </p>
        </div>
      </div>

      <section className="stats-row" aria-label="Doctor overview metrics">
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Active Visits</div>
          <div className="stat-value">{todaysCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Patient Queue</div>
          <div className="stat-value">{activeQueueCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Consultations</div>
          <div className="stat-value">{completedCount}</div>
        </div>
      </section>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '16px' }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <section className="surface-card" style={{ marginBottom: '22px' }}>
        <h2 className="section-title">Specialist Availability</h2>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="spinner-ring" aria-hidden="true" />
            <span>Loading specialists…</span>
          </div>
        ) : (
          <div className="doctor-list-grid">
            {doctors.map((doc) => {
              const isToggling = togglingDoctorId === doc._id;
              return (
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
                        display: 'inline-flex',
                        alignItems: 'center',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: doc.isAvailable ? 'var(--forest)' : '#8F472D',
                      }}
                    >
                      <span className={`status-dot ${doc.isAvailable ? 'available' : 'unavailable'}`} />
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={isToggling}
                      style={{ minHeight: '34px', padding: '5px 12px', fontSize: '0.82rem' }}
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      {isToggling && <span className="spinner-ring" aria-hidden="true" />}
                      {isToggling ? 'Updating…' : 'Toggle'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="surface-card">
        <h2 className="section-title">Patient Appointment Queue</h2>
        <div className="clinical-split-layout">
          <div>
            {loading ? (
              <div className="appointments-grid">
                <div className="skeleton" />
                <div className="skeleton" />
              </div>
            ) : appointments.length === 0 ? (
              <p style={{ color: 'var(--charcoal-muted)', margin: 0 }}>
                No patient appointments scheduled yet.
              </p>
            ) : (
              <div className="appointments-grid">
                {appointments.map((appt) => {
                  const nextLabel = NEXT_STATUS_LABEL[appt.status];
                  const activeStepIndex = WORKFLOW_STEPS.indexOf(appt.status);
                  const isUpdating = updatingApptId === appt._id;

                  return (
                    <article key={appt._id} className="appointment-card">
                      <div className="appointment-card-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="appointment-no">{appt.appointmentNo}</div>
                          <h3 className="appointment-doctor">
                            {appt.patientId?.name || 'Patient'}
                          </h3>
                          <div style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)' }}>
                            {appt.doctorId?.name || 'Doctor'}
                          </div>
                        </div>
                        <span className="role-pill">{appt.status}</span>
                      </div>

                      <div className="mini-timeline" aria-label={`Clinical workflow: ${appt.status}`}>
                        {WORKFLOW_STEPS.map((step, idx) => (
                          <span
                            key={step}
                            className={`timeline-step ${
                              appt.status === 'cancelled'
                                ? 'cancelled'
                                : idx <= activeStepIndex
                                  ? 'done'
                                  : ''
                            }`}
                            title={step}
                          />
                        ))}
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
                          <span className="meta-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ textTransform: 'capitalize' }}>{appt.visitType}</span>
                            {appt.visitType === 'video' && <span className="video-badge">VIDEO</span>}
                          </span>
                        </div>
                        <div>
                          <span className="meta-label">Fee</span>
                          <span className="meta-value">₹{appt.fee}</span>
                        </div>
                      </div>

                      <div className="appointment-card-footer">
                        <span style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)' }}>
                          {appt.patientId?.phone || 'No phone'}
                        </span>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {['in-consultation', 'completed'].includes(appt.status) && (
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ minHeight: '36px', padding: '6px 12px', fontSize: '0.82rem' }}
                              onClick={() => setEditingAppt(appt)}
                            >
                              {appt.consultation?.recordedAt ? 'Edit Record' : 'Record Consultation'}
                            </button>
                          )}
                          {nextLabel && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={isUpdating}
                              style={{ minHeight: '36px', padding: '6px 14px', fontSize: '0.85rem' }}
                              onClick={() => handleAdvanceStatus(appt._id)}
                            >
                              {isUpdating && <span className="spinner-ring light" aria-hidden="true" />}
                              {isUpdating ? 'Updating…' : nextLabel}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          <aside aria-label="Doctor 3D stethoscope visual">
            <InteractiveModel3D
              src="/models/stethoscope.glb"
              alt="Interactive 3D doctor stethoscope"
              initialOrbit="35deg 72deg 105%"
              className="model3d-side"
            />
          </aside>
        </div>
      </section>

      {editingAppt && (
        <ConsultationEditorModal
          appointment={editingAppt}
          onClose={() => setEditingAppt(null)}
          onSaved={(updatedAppt) => {
            setAppointments((prev) =>
              prev.map((a) => (a._id === updatedAppt._id ? updatedAppt : a))
            );
            setEditingAppt(null);
            setFeedback(
              `Consultation record saved for ${updatedAppt.appointmentNo} (${updatedAppt.status}).`
            );
          }}
        />
      )}
    </main>
  );
};

export default DoctorPanel;
