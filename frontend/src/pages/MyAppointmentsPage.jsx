import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const VISIT_OPTIONS = ['All', 'in-person', 'video'];

const AnimatedCounter = ({ value }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const stepMs = 20;
    const steps = 15;
    const increment = target / steps;
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, stepMs);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{display}</span>;
};

const MyAppointmentsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to load appointments');
        }

        const data = await res.json();
        setAppointments(data.appointments || []);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionMsg('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await fetch(`${API_URL}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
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
        setActionMsg(data.message || 'Unable to cancel appointment.');
        return;
      }

      // Update state directly from server response without re-fetching
      setAppointments((prev) =>
        prev.map((item) => (item._id === target._id ? data.appointment : item))
      );
      setActionMsg(`Appointment ${appointmentNo} has been cancelled.`);
    } catch {
      setActionMsg('Network error while cancelling appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming consultations, filter by status or visit mode, and manage cancellations.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Slot
        </Link>
      </div>

      <section className="stats-row" aria-label="Appointment statistics">
        <div className="stat-card">
          <div className="stat-value">
            <AnimatedCounter value={appointments.length} />
          </div>
          <div className="stat-label">Total Appointments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            <AnimatedCounter value={bookedCount} />
          </div>
          <div className="stat-label">Upcoming (Booked)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            <AnimatedCounter value={completedCount} />
          </div>
          <div className="stat-label">Completed Visits</div>
        </div>
      </section>

      <section className="filter-bar" aria-label="Filter appointments">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label className="form-label" htmlFor="filter-status" style={{ margin: 0 }}>
            Status:
          </label>
          <select
            id="filter-status"
            className="form-control"
            style={{ width: 'auto', minWidth: '150px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label className="form-label" htmlFor="filter-visit" style={{ margin: 0 }}>
            Visit Type:
          </label>
          <select
            id="filter-visit"
            className="form-control"
            style={{ width: 'auto', minWidth: '140px' }}
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--charcoal-muted)' }}>
          Showing {filteredAppointments.length} of {appointments.length}
        </span>
      </section>

      {actionMsg && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '18px' }}>
          {actionMsg}
        </div>
      )}

      {loading && (
        <div className="appointments-grid" aria-busy="true" aria-label="Loading appointments">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="surface-card" style={{ textAlign: 'center', padding: '42px 24px' }}>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '8px' }}>No appointments found</h2>
          <p style={{ color: 'var(--charcoal-muted)', marginBottom: '18px' }}>
            {appointments.length === 0
              ? 'You have not booked any appointments yet.'
              : 'No appointments match the selected status and visit type filters.'}
          </p>
          {appointments.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book Your First Appointment
            </Link>
          )}
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <section className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Specialist'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </section>
      )}
    </main>
  );
};

export default MyAppointmentsPage;
