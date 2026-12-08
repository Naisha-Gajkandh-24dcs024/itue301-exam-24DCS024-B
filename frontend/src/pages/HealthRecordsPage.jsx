import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { printConsultationSummary } from '../utils/printConsultationSummary';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const HealthRecordsPage = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('completed');
  const [searchDoctor, setSearchDoctor] = useState('');
  const [specFilter, setSpecFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load records.');
        const list = data.appointments || [];
        setAppointments(list);
        const firstCompleted = list.find((a) => a.status === 'completed');
        if (firstCompleted) setSelectedRecord(firstCompleted);
      } catch {
        setError('Unable to load your health records. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchRecords();
  }, [token, logout, navigate]);

  const completedList = appointments.filter((a) => a.status === 'completed');
  const upcomingList = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  );
  const cancelledList = appointments.filter((a) => a.status === 'cancelled');

  const tabMap = {
    completed: completedList,
    upcoming: upcomingList,
    cancelled: cancelledList,
  };

  const specializations = [
    'All',
    ...new Set(appointments.map((a) => a.doctorId?.specialization).filter(Boolean)),
  ];

  const currentList = (tabMap[activeTab] || []).filter((a) => {
    const docName = (a.doctorId?.name || '').toLowerCase();
    const docSpec = a.doctorId?.specialization || '';
    const apptDateIso = a.date ? new Date(a.date).toISOString().slice(0, 10) : '';

    const matchesSearch = !searchDoctor.trim() || docName.includes(searchDoctor.trim().toLowerCase());
    const matchesSpec = specFilter === 'All' || docSpec === specFilter;
    const matchesDate = !dateFilter || apptDateIso === dateFilter;
    return matchesSearch && matchesSpec && matchesDate;
  });

  const c = selectedRecord?.consultation || null;

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Health Records</h1>
          <p className="page-subtitle">
            Chronological consultation history, doctor-recorded clinical notes, prescriptions, and
            printable summaries.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book Follow-up
        </Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          className={`btn ${activeTab === 'completed' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('completed')}
        >
          Completed Consultations ({completedList.length})
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'upcoming' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming Appointments ({upcomingList.length})
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'cancelled' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('cancelled')}
        >
          Cancelled ({cancelledList.length})
        </button>
      </div>

      <section className="filter-bar" aria-label="Search health records">
        <div className="filter-group" style={{ flex: '1 1 200px' }}>
          <label className="form-label" htmlFor="search-doc" style={{ margin: 0 }}>
            Doctor:
          </label>
          <input
            id="search-doc"
            type="text"
            className="form-control"
            style={{ minHeight: '38px' }}
            placeholder="Search by doctor name…"
            value={searchDoctor}
            onChange={(e) => setSearchDoctor(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label" htmlFor="spec-filter" style={{ margin: 0 }}>
            Specialization:
          </label>
          <select
            id="spec-filter"
            className="form-control"
            style={{ width: 'auto', minHeight: '38px' }}
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
          >
            {specializations.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label" htmlFor="date-filter" style={{ margin: 0 }}>
            Date:
          </label>
          <input
            id="date-filter"
            type="date"
            className="form-control"
            style={{ width: 'auto', minHeight: '38px' }}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
        {(searchDoctor || specFilter !== 'All' || dateFilter) && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: '36px', padding: '6px 12px', fontSize: '0.84rem' }}
            onClick={() => {
              setSearchDoctor('');
              setSpecFilter('All');
              setDateFilter('');
            }}
          >
            Reset
          </button>
        )}
      </section>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="appointments-grid">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <div className="records-split">
          <section className="surface-card" style={{ display: 'grid', gap: '12px' }}>
            <h2 className="section-title" style={{ marginBottom: '4px' }}>
              {activeTab === 'completed'
                ? 'Consultation History'
                : activeTab === 'upcoming'
                  ? 'Upcoming Visits'
                  : 'Cancelled Appointments'}
            </h2>
            {currentList.length === 0 ? (
              <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem', margin: 0 }}>
                No records found in this category.
              </p>
            ) : (
              currentList.map((appt) => {
                const isSelected = selectedRecord?._id === appt._id;
                return (
                  <button
                    key={appt._id}
                    type="button"
                    className={`doctor-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedRecord(appt)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <span className="appointment-no">{appt.appointmentNo}</span>
                      <span className="role-pill">{appt.status}</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1rem', marginTop: '4px' }}>
                      {appt.doctorId?.name || 'Doctor'}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)' }}>
                      {appt.doctorId?.specialization} · {formatDateDDMMYYYY(appt.date)} at {appt.timeSlot}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--forest)', marginTop: '6px', fontWeight: 600 }}>
                      {appt.consultation?.diagnosis
                        ? `Assessment: ${appt.consultation.diagnosis}`
                        : appt.status === 'completed'
                          ? 'Consultation completed'
                          : `Visit type: ${appt.visitType} · ₹${appt.fee}`}
                    </div>
                  </button>
                );
              })
            )}
          </section>

          <section className="surface-card">
            {!selectedRecord ? (
              <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--charcoal-muted)' }}>
                Select an appointment on the left to inspect its full details and medical record.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '14px' }}>
                  <div>
                    <div className="appointment-no">{selectedRecord.appointmentNo}</div>
                    <h2 style={{ fontSize: '1.35rem', margin: '4px 0 2px' }}>
                      {selectedRecord.doctorId?.name || 'Specialist'}
                    </h2>
                    <div style={{ fontSize: '0.86rem', color: 'var(--charcoal-muted)' }}>
                      {selectedRecord.doctorId?.specialization} · {formatDateDDMMYYYY(selectedRecord.date)} at{' '}
                      {selectedRecord.timeSlot} ({selectedRecord.visitType}) · ₹{selectedRecord.fee}
                    </div>
                  </div>
                  {selectedRecord.status === 'completed' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        printConsultationSummary({
                          appointment: selectedRecord,
                          patientName: user?.name,
                        })
                      }
                    >
                      Download Consultation Summary
                    </button>
                  )}
                </div>

                {selectedRecord.status !== 'completed' ? (
                  <div className="surface-cream">
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      Status: <strong style={{ textTransform: 'capitalize' }}>{selectedRecord.status}</strong>.
                      Clinical notes and prescriptions appear here once your doctor completes the consultation.
                    </p>
                  </div>
                ) : !c ? (
                  <div className="surface-cream">
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      This consultation is marked completed, and no additional clinical notes were recorded.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', marginBottom: '8px' }}>Doctor&apos;s Clinical Notes</h3>
                      <div className="surface-cream" style={{ display: 'grid', gap: '8px', fontSize: '0.88rem' }}>
                        <div><strong>Summary:</strong> {c.consultationSummary || 'Not recorded'}</div>
                        <div><strong>Symptoms:</strong> {c.symptoms || 'Not recorded'}</div>
                        <div><strong>Diagnosis / Assessment:</strong> {c.diagnosis || 'Not recorded'}</div>
                        {c.clinicalNotes && <div><strong>Observations:</strong> {c.clinicalNotes}</div>}
                      </div>
                    </div>

                    <div>
                      <h3 style={{ fontSize: '1.05rem', marginBottom: '8px' }}>Prescribed Medicines</h3>
                      {!(c.medicines || []).length ? (
                        <p style={{ fontSize: '0.88rem', color: 'var(--charcoal-muted)', margin: 0 }}>
                          No medicines were prescribed during this consultation.
                        </p>
                      ) : (
                        <div className="med-table-wrap">
                          <table className="med-table">
                            <thead>
                              <tr>
                                <th>Medicine</th>
                                <th>Dosage</th>
                                <th>Frequency</th>
                                <th>Duration</th>
                                <th>Route</th>
                                <th>Instructions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {c.medicines.map((m, idx) => (
                                <tr key={m._id || idx}>
                                  <td><strong>{m.name}</strong></td>
                                  <td>{m.dosage}</td>
                                  <td>{m.frequency}</td>
                                  <td>{m.duration}</td>
                                  <td>{m.route || '—'}</td>
                                  <td>{m.instructions || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                      <div className="surface-cream">
                        <h3 style={{ fontSize: '0.98rem', marginBottom: '8px' }}>Things to Take Care Of</h3>
                        {!(c.careInstructions || []).length ? (
                          <p style={{ fontSize: '0.84rem', color: 'var(--charcoal-muted)', margin: 0 }}>
                            No specific care instructions recorded.
                          </p>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.86rem' }}>
                            {c.careInstructions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="surface-cream">
                        <h3 style={{ fontSize: '0.98rem', marginBottom: '8px' }}>Things to Avoid</h3>
                        {!(c.precautions || []).length ? (
                          <p style={{ fontSize: '0.84rem', color: 'var(--charcoal-muted)', margin: 0 }}>
                            No specific precautions recorded.
                          </p>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.86rem' }}>
                            {c.precautions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="surface-cream" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                      <div style={{ fontSize: '0.88rem' }}>
                        <strong>Follow-up:</strong>{' '}
                        {c.followUpRecommended
                          ? `Recommended${c.followUpDate ? ` on ${formatDateDDMMYYYY(c.followUpDate)}` : ''}${c.followUpInterval ? ` (${c.followUpInterval})` : ''}`
                          : 'Not required unless symptoms persist'}
                        {c.followUpInstructions && (
                          <div style={{ color: 'var(--charcoal-muted)', marginTop: '3px' }}>
                            {c.followUpInstructions}
                          </div>
                        )}
                      </div>
                      <Link to="/book" className="btn btn-outline">
                        Book Another Appointment
                      </Link>
                    </div>
                  </>
                )}

                <div>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: '10px' }}>Medical History Timeline</h3>
                  <ul className="timeline-list">
                    {(selectedRecord.statusHistory || []).map((ev, idx) => (
                      <li key={`${ev.status}-${idx}`} className="timeline-list-item">
                        <span className="timeline-dot" />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.86rem', textTransform: 'capitalize' }}>
                            {ev.status}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--charcoal-muted)' }}>
                            {new Date(ev.timestamp).toLocaleString('en-GB')}
                          </div>
                        </div>
                      </li>
                    ))}
                    {c?.recordedAt && (
                      <li className="timeline-list-item">
                        <span className="timeline-dot" />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                            Prescription &amp; Consultation Recorded
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--charcoal-muted)' }}>
                            {new Date(c.recordedAt).toLocaleString('en-GB')}
                          </div>
                        </div>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
};

export default HealthRecordsPage;
