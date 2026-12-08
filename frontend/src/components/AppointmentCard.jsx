const STATUS_COLORS = {
  booked: { bg: '#E3EFF7', text: '#1D4E73', border: '#B9D7EC' },
  'checked-in': { bg: '#E1F3F0', text: '#165E57', border: '#AEDCD4' },
  'in-consultation': { bg: '#FAEDE4', text: '#9A4D22', border: '#EAC5AE' },
  completed: { bg: '#E4EFE8', text: '#244A3C', border: '#B7D1C2' },
  cancelled: { bg: '#EDEDEA', text: '#5A625D', border: '#D2D3CE' },
};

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
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) => {
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.booked;

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <div className="appointment-no">{appointmentNo}</div>
          <h3 className="appointment-doctor">{doctorName}</h3>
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
          <span className="meta-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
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
          {status === 'booked' ? 'Eligible for cancellation' : `Status: ${status}`}
        </span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger-soft"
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
