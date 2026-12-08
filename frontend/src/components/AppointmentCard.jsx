const STATUS_COLORS = {
  booked: { bg: '#E3EFF7', text: '#1D4E73', border: '#B9D7EC' },
  'checked-in': { bg: '#E1F3F0', text: '#165E57', border: '#AEDCD4' },
  'in-consultation': { bg: '#FAEDE4', text: '#9A4D22', border: '#EAC5AE' },
  completed: { bg: '#E4EFE8', text: '#244A3C', border: '#B7D1C2' },
  cancelled: { bg: '#EDEDEA', text: '#5A625D', border: '#D2D3CE' },
};

const WORKFLOW_STEPS = ['booked', 'checked-in', 'in-consultation', 'completed'];

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '--/--/----';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '--/--/----';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const AppointmentCard = ({
  appointmentNo,
  doctorName,
  specialization,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) => {
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.booked;
  const activeStepIndex = WORKFLOW_STEPS.indexOf(status);

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div style={{ minWidth: 0 }}>
          <div className="appointment-no">{appointmentNo}</div>
          <h3 className="appointment-doctor">{doctorName}</h3>
          {specialization && (
            <div style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)' }}>
              {specialization}
            </div>
          )}
        </div>
        <span
          className="status-pill"
          style={{
            backgroundColor: badgeStyle.bg,
            color: badgeStyle.text,
            border: `1px solid ${badgeStyle.border}`,
          }}
        >
          {status}
        </span>
      </div>

      <div className="mini-timeline" aria-label={`Visit progress: ${status}`}>
        {WORKFLOW_STEPS.map((step, idx) => (
          <span
            key={step}
            className={`timeline-step ${
              status === 'cancelled'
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
          <span className="meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span
            className="meta-value"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
          >
            <span style={{ textTransform: 'capitalize' }}>{visitType}</span>
            {visitType === 'video' && <span className="video-badge">VIDEO</span>}
          </span>
        </div>
        <div>
          <span className="meta-label">Consultation Fee</span>
          <span className="meta-value">₹{fee}</span>
        </div>
      </div>

      <div className="appointment-card-footer">
        <span style={{ fontSize: '0.8rem', color: 'var(--charcoal-muted)' }}>
          {status === 'booked'
            ? 'You can cancel before check-in'
            : status === 'cancelled'
              ? 'Slot released'
              : `Stage: ${status}`}
        </span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger-soft"
            style={{ minHeight: '34px', padding: '6px 12px', fontSize: '0.84rem' }}
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
};

export default AppointmentCard;
