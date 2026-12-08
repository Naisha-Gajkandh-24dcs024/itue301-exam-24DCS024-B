import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import InteractiveModel3D from '../components/InteractiveModel3D';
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
    const steps = 12;
    const increment = target / steps;
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, 22);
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
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  // Confirmation modal state
  const [pendingCancelAppt, setPendingCancelAppt] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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

  const requestCancelConfirmation = (appointmentNo) => {
    setActionMsg('');
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (target) {
      setPendingCancelAppt(target);
    }
  };

  const confirmCancel = async () => {
    if (!pendingCancelAppt) return;
    setCancelling(true);
    setActionError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${pendingCancelAppt._id}/cancel`, {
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
        setActionError(data.message || 'Unable to cancel this appointment.');
        setPendingCancelAppt(null);
        return;
      }

      // Update state directly from server response without re-fetching
      setAppointments((prev) =>
        prev.map((item) => (item._id === pendingCancelAppt._id ? data.appointment : item))
      );
      setActionMsg(
        `Appointment ${pendingCancelAppt.appointmentNo} has been cancelled and the slot is now released.`
      );
      setPendingCancelAppt(null);
    } catch {
      setActionError('Unable to reach the server to cancel this appointment.');
      setPendingCancelAppt(null);
    } finally {
      setCancelling(false);
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  const hasActiveFilters = statusFilter !== 'All' || visitTypeFilter !== 'All';
  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  const resetFilters = () => {
    setStatusFilter('All');
    setVisitTypeFilter('All');
  };

  return (
    <main className="main-container page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            View upcoming consultations, filter by status or visit type, and manage cancellations.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Slot
        </Link>
      </div>

      <section className="stats-row" aria-label="Appointment statistics">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">
            <AnimatedCounter value={appointments.length} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming (Booked)</div>
          <div className="stat-value">
            <AnimatedCounter value={bookedCount} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">
            <AnimatedCounter value={completedCount} />
          </div>
        </div>
      </section>

      <section className="filter-bar" aria-label="Filter appointments">
        <div className="filter-group">
          <label className="form-label" htmlFor="filter-status" style={{ margin: 0 }}>
            Status:
          </label>
          <select
            id="filter-status"
            className="form-control"
            style={{ width: 'auto', minWidth: '150px', minHeight: '38px' }}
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

        <div className="filter-group">
          <label className="form-label" htmlFor="filter-visit" style={{ margin: 0 }}>
            Visit Type:
          </label>
          <select
            id="filter-visit"
            className="form-control"
            style={{ width: 'auto', minWidth: '140px', minHeight: '38px' }}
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

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: '36px', padding: '6px 12px', fontSize: '0.84rem' }}
            onClick={resetFilters}
          >
            Reset Filters
          </button>
        )}

        <span style={{ marginLeft: 'auto', fontSize: '0.84rem', color: 'var(--charcoal-muted)', fontWeight: 500 }}>
          Showing {filteredAppointments.length} of {appointments.length}
        </span>
      </section>

      {actionMsg && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '16px' }}>
          {actionMsg}
        </div>
      )}
      {actionError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {actionError}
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
        <div className="surface-card" style={{ textAlign: 'center', padding: '38px 24px' }}>
          <h2 style={{ fontSize: '1.35rem', marginBottom: '6px' }}>No appointments found</h2>
          <p style={{ color: 'var(--charcoal-muted)', marginBottom: '18px', fontSize: '0.92rem' }}>
            {appointments.length === 0
              ? 'You have not booked any clinic appointments yet.'
              : 'No appointments match your current status and visit type filters.'}
          </p>
          {appointments.length === 0 ? (
            <Link to="/book" className="btn btn-primary">
              Book Your First Appointment
            </Link>
          ) : (
            <button type="button" className="btn btn-outline" onClick={resetFilters}>
              Reset Filters
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="clinical-split-layout">
          <section className="appointments-grid">
            {filteredAppointments.map((appt) => (
              <AppointmentCard
                key={appt._id || appt.appointmentNo}
                appointmentNo={appt.appointmentNo}
                doctorName={appt.doctorId?.name || 'Assigned Specialist'}
                specialization={appt.doctorId?.specialization}
                date={appt.date}
                timeSlot={appt.timeSlot}
                visitType={appt.visitType}
                status={appt.status}
                fee={appt.fee}
                onCancel={requestCancelConfirmation}
              />
            ))}
          </section>
          <aside aria-label="3D stethoscope visual">
            <InteractiveModel3D
              src="/models/stethoscope.glb"
              alt="Interactive 3D clinic stethoscope"
              initialOrbit="0deg 75deg 105%"
              className="model3d-side"
            />
          </aside>
        </div>
      )}

      {pendingCancelAppt && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-dialog-title">
          <div className="modal-card">
            <h2 id="cancel-dialog-title" style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
              Cancel Appointment?
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--charcoal-muted)', marginBottom: '18px' }}>
              Are you sure you want to cancel appointment{' '}
              <strong>{pendingCancelAppt.appointmentNo}</strong> with{' '}
              <strong>{pendingCancelAppt.doctorId?.name || 'your doctor'}</strong>? Cancelling will
              immediately release the {pendingCancelAppt.timeSlot} slot for other patients.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={cancelling}
                onClick={() => setPendingCancelAppt(null)}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                disabled={cancelling}
                onClick={confirmCancel}
              >
                {cancelling && <span className="spinner-ring" aria-hidden="true" />}
                {cancelling ? 'Cancelling…' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default MyAppointmentsPage;
