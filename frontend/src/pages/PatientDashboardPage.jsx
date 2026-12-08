import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentDetailDrawer from '../components/AppointmentDetailDrawer';
import InteractiveModel3D from '../components/InteractiveModel3D';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const PatientDashboardPage = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [apptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments/my`, {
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
        if (!apptRes.ok) throw new Error(apptData.message || 'Unable to load dashboard.');

        setAppointments(apptData.appointments || []);
        setDoctors(docData.doctors || []);
      } catch {
        setError('Unable to load your health dashboard right now. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, logout, navigate]);

  const upcoming = appointments
    .filter((a) => ['booked', 'checked-in', 'in-consultation'].includes(a.status))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const nextVisit = upcoming[0] || null;
  const completed = appointments.filter((a) => a.status === 'completed');
  const consultationsWithPrescriptions = completed.filter(
    (a) => (a.consultation?.medicines || []).length > 0
  );
  const totalPrescriptions = completed.reduce(
    (sum, a) => sum + (a.consultation?.medicines?.length || 0),
    0
  );

  const latestConsultationDate = completed.length
    ? formatDateDDMMYYYY(completed[0].completedAt || completed[0].date)
    : 'None yet';

  // Build recent activity from real statusHistory + consultation.recordedAt
  const activityFeed = appointments
    .flatMap((a) => {
      const items = (a.statusHistory || []).map((ev) => ({
        id: `${a._id}-${ev.status}-${ev.timestamp}`,
        label: `Appointment ${a.appointmentNo} (${a.doctorId?.name || 'Doctor'}) — ${ev.status}`,
        timestamp: ev.timestamp,
      }));
      if (a.consultation?.recordedAt) {
        items.push({
          id: `${a._id}-consult`,
          label: `Consultation record saved for ${a.appointmentNo}`,
          timestamp: a.consultation.recordedAt,
        });
      }
      return items;
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 6);

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Health Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.name || 'Patient'}</strong>. Review upcoming visits, recent
            activity, and recorded prescriptions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/health-records" className="btn btn-outline">
            My Health Records
          </Link>
          <Link to="/book" className="btn btn-primary">
            + Book Appointment
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '18px' }}>
          {error}
        </div>
      )}

      <section className="stats-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{appointments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Visits</div>
          <div className="stat-value">{upcoming.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Consultations</div>
          <div className="stat-value">{completed.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Prescriptions Recorded</div>
          <div className="stat-value">{totalPrescriptions}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Latest Consultation</div>
          <div style={{ fontWeight: 700, color: 'var(--forest)', fontSize: '0.98rem' }}>
            {latestConsultationDate}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="appointments-grid">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <div className="booking-layout" style={{ gridTemplateColumns: '1.15fr 0.85fr' }}>
          <div style={{ display: 'grid', gap: '20px' }}>
            <section className="surface-card">
              <h2 className="section-title">Next Upcoming Visit</h2>
              {!nextVisit ? (
                <div>
                  <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem', marginBottom: '14px' }}>
                    You have no upcoming scheduled visits.
                  </p>
                  <Link to="/book" className="btn btn-primary">
                    Schedule a Consultation
                  </Link>
                </div>
              ) : (
                <div className="surface-cream" style={{ display: 'grid', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div>
                      <div className="appointment-no">{nextVisit.appointmentNo}</div>
                      <h3 style={{ margin: '2px 0', fontSize: '1.15rem' }}>
                        {nextVisit.doctorId?.name || 'Specialist'}
                      </h3>
                      <div style={{ fontSize: '0.84rem', color: 'var(--charcoal-muted)' }}>
                        {nextVisit.doctorId?.specialization}
                      </div>
                    </div>
                    <span className="role-pill">{nextVisit.status}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.88rem' }}>
                    <span><strong>Date:</strong> {formatDateDDMMYYYY(nextVisit.date)}</span>
                    <span><strong>Time:</strong> {nextVisit.timeSlot}</span>
                    <span><strong>Mode:</strong> {nextVisit.visitType}</span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setSelectedAppt(nextVisit)}
                    >
                      View Appointment
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="surface-card">
              <h2 className="section-title">Prescription History</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--charcoal-muted)', marginTop: '-4px', marginBottom: '12px' }}>
                Past prescriptions are shown with their consultation date and attending doctor for reference only.
              </p>
              {consultationsWithPrescriptions.length === 0 ? (
                <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem', margin: 0 }}>
                  No prescriptions have been recorded yet.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {consultationsWithPrescriptions.map((appt) => (
                    <div key={appt._id} className="surface-cream" style={{ display: 'grid', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div>
                          <strong>{appt.doctorId?.name || 'Doctor'}</strong>{' '}
                          <span style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)' }}>
                            · Issued {formatDateDDMMYYYY(appt.consultation?.recordedAt || appt.date)}
                          </span>
                        </div>
                        <Link
                          to="/health-records"
                          className="btn btn-outline"
                          style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.8rem' }}
                        >
                          Open Record
                        </Link>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.86rem' }}>
                        {(appt.consultation?.medicines || []).map((m, idx) => (
                          <li key={m._id || idx}>
                            <strong>{m.name}</strong> — {m.dosage}, {m.frequency} ({m.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div style={{ display: 'grid', gap: '20px' }}>
            <section className="surface-card">
              <h2 className="section-title">Clinical Companion</h2>
              <InteractiveModel3D
                src="/models/stethoscope.glb"
                alt="Interactive 3D clinic stethoscope"
                initialOrbit="0deg 75deg 105%"
                className="model3d-side"
              />
            </section>

            <section className="surface-card">
              <h2 className="section-title">Upcoming Reminders</h2>
              {upcoming.length === 0 ? (
                <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.88rem', margin: 0 }}>
                  No active appointment reminders.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {upcoming.slice(0, 3).map((appt) => (
                    <div key={appt._id} className="surface-cream" style={{ padding: '12px 14px', fontSize: '0.86rem' }}>
                      <div style={{ fontWeight: 600 }}>{appt.doctorId?.name}</div>
                      <div style={{ color: 'var(--charcoal-muted)' }}>
                        {formatDateDDMMYYYY(appt.date)} at {appt.timeSlot} ({appt.visitType})
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--forest)', marginTop: '4px', fontWeight: 600 }}>
                        Reminder queued via EventEmitter
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-card">
              <h2 className="section-title">Recent Activity</h2>
              {activityFeed.length === 0 ? (
                <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.88rem', margin: 0 }}>
                  No recorded activity yet.
                </p>
              ) : (
                <ul className="timeline-list">
                  {activityFeed.map((item) => (
                    <li key={item.id} className="timeline-list-item">
                      <span className="timeline-dot" />
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{item.label}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--charcoal-muted)' }}>
                          {new Date(item.timestamp).toLocaleString('en-GB')}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface-cream">
              <h2 className="section-title" style={{ fontSize: '1.15rem' }}>MediSlot Clinic Info</h2>
              <div style={{ display: 'grid', gap: '6px', fontSize: '0.85rem', color: 'var(--charcoal-muted)' }}>
                <div><strong>Hours:</strong> Mon – Sat, 09:00 – 13:00</div>
                <div>
                  <strong>Specializations:</strong>{' '}
                  {doctors.length
                    ? [...new Set(doctors.map((d) => d.specialization))].join(', ')
                    : 'Multi-Speciality'}
                </div>
                <div><strong>Consultation Modes:</strong> In-person &amp; Video (20% off)</div>
              </div>
            </section>
          </div>
        </div>
      )}

      <AppointmentDetailDrawer
        appointment={selectedAppt}
        onClose={() => setSelectedAppt(null)}
      />
    </main>
  );
};

export default PatientDashboardPage;
