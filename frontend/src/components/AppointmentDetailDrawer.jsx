import { Link } from 'react-router-dom';

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '--/--/----';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '--/--/----';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const AppointmentDetailDrawer = ({ appointment, onClose, onRequestCancel }) => {
  if (!appointment) return null;

  const history = appointment.statusHistory || [];

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="drawer-title" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div className="appointment-no">{appointment.appointmentNo}</div>
            <h2 id="drawer-title" style={{ fontSize: '1.35rem', margin: '4px 0 0' }}>
              {appointment.doctorId?.name || 'Assigned Specialist'}
            </h2>
            {appointment.doctorId?.specialization && (
              <div style={{ fontSize: '0.85rem', color: 'var(--charcoal-muted)' }}>
                {appointment.doctorId.specialization}
              </div>
            )}
          </div>
          <button type="button" className="btn btn-outline" style={{ minHeight: '34px', padding: '4px 10px' }} onClick={onClose}>
            Close
          </button>
        </div>

        <div className="drawer-body">
          <div className="surface-cream" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <span className="meta-label">Date</span>
              <span className="meta-value">{formatDateDDMMYYYY(appointment.date)}</span>
            </div>
            <div>
              <span className="meta-label">Time Slot</span>
              <span className="meta-value">{appointment.timeSlot}</span>
            </div>
            <div>
              <span className="meta-label">Visit Type</span>
              <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                {appointment.visitType}
              </span>
            </div>
            <div>
              <span className="meta-label">Consultation Fee</span>
              <span className="meta-value">₹{appointment.fee}</span>
            </div>
            <div>
              <span className="meta-label">Current Status</span>
              <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                {appointment.status}
              </span>
            </div>
            {appointment.completedAt && (
              <div>
                <span className="meta-label">Completed On</span>
                <span className="meta-value">{formatDateDDMMYYYY(appointment.completedAt)}</span>
              </div>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '10px' }}>Event Timeline</h3>
            {history.length === 0 ? (
              <p style={{ fontSize: '0.86rem', color: 'var(--charcoal-muted)' }}>
                Booked on {new Date(appointment.createdAt).toLocaleString('en-GB')}
              </p>
            ) : (
              <ul className="timeline-list">
                {history.map((ev, idx) => (
                  <li key={`${ev.status}-${idx}`} className="timeline-list-item">
                    <span className="timeline-dot" />
                    <div>
                      <div style={{ fontWeight: 600, textTransform: 'capitalize', fontSize: '0.88rem' }}>
                        {ev.status}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--charcoal-muted)' }}>
                        {new Date(ev.timestamp).toLocaleString('en-GB')}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
            {appointment.status === 'booked' && onRequestCancel && (
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={() => {
                  onClose();
                  onRequestCancel(appointment.appointmentNo);
                }}
              >
                Cancel Appointment
              </button>
            )}
            {appointment.status === 'completed' && (
              <Link to="/health-records" className="btn btn-primary" onClick={onClose}>
                Open Consultation Record
              </Link>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default AppointmentDetailDrawer;
