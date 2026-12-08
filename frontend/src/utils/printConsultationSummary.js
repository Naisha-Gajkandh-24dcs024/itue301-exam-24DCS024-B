const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB');
};

export const printConsultationSummary = ({ appointment, patientName }) => {
  if (!appointment) return;
  const c = appointment.consultation || {};
  const medicines = c.medicines || [];
  const care = c.careInstructions || [];
  const precautions = c.precautions || [];

  const medRows = medicines.length
    ? medicines
        .map(
          (m) => `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td>${escapeHtml(m.dosage)}</td>
        <td>${escapeHtml(m.frequency)}</td>
        <td>${escapeHtml(m.duration)}</td>
        <td>${escapeHtml(m.route || '—')}</td>
        <td>${escapeHtml(m.instructions || '—')}</td>
      </tr>`
        )
        .join('')
    : '<tr><td colspan="6">No medicines recorded for this consultation.</td></tr>';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>MediSlot Consultation Summary - ${escapeHtml(appointment.appointmentNo)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #252A27; margin: 32px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #244A3C; padding-bottom: 12px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 700; color: #244A3C; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; background: #F7F7F2; padding: 14px; border-radius: 6px; margin-bottom: 18px; font-size: 13px; }
    h2 { font-size: 15px; color: #244A3C; border-bottom: 1px solid #D8DFDA; padding-bottom: 4px; margin: 18px 0 8px; }
    p, li { font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12.5px; }
    th, td { border: 1px solid #D8DFDA; padding: 7px 9px; text-align: left; }
    th { background: #EEEDE5; }
    .footer { margin-top: 28px; font-size: 11px; color: #525B56; border-top: 1px solid #D8DFDA; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">MediSlot Multi-Speciality Clinic</div>
      <div style="font-size:12px;color:#525B56;">Official Consultation Summary</div>
    </div>
    <div style="text-align:right;font-size:12px;">
      <div><strong>Ref:</strong> ${escapeHtml(appointment.appointmentNo)}</div>
      <div><strong>Date:</strong> ${formatDate(appointment.date)} (${escapeHtml(appointment.timeSlot)})</div>
    </div>
  </div>

  <div class="meta-grid">
    <div><strong>Patient Name:</strong> ${escapeHtml(patientName || 'Patient')}</div>
    <div><strong>Doctor:</strong> ${escapeHtml(appointment.doctorId?.name || 'Specialist')}</div>
    <div><strong>Specialization:</strong> ${escapeHtml(appointment.doctorId?.specialization || '—')}</div>
    <div><strong>Visit Type:</strong> ${escapeHtml(appointment.visitType)}</div>
    <div><strong>Consultation Fee:</strong> ₹${escapeHtml(appointment.fee)}</div>
    <div><strong>Completed On:</strong> ${formatDate(appointment.completedAt || appointment.updatedAt)}</div>
  </div>

  <h2>Clinical Assessment &amp; Notes</h2>
  <p><strong>Summary:</strong> ${escapeHtml(c.consultationSummary || 'Not recorded')}</p>
  <p><strong>Symptoms:</strong> ${escapeHtml(c.symptoms || 'Not recorded')}</p>
  <p><strong>Diagnosis / Assessment:</strong> ${escapeHtml(c.diagnosis || 'Not recorded')}</p>
  ${c.clinicalNotes ? `<p><strong>Doctor Notes:</strong> ${escapeHtml(c.clinicalNotes)}</p>` : ''}

  <h2>Prescribed Medicines</h2>
  <table>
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
    <tbody>${medRows}</tbody>
  </table>

  <h2>Things to Take Care Of</h2>
  ${care.length ? `<ul>${care.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '<p>No specific care instructions recorded.</p>'}

  <h2>Things to Avoid</h2>
  ${precautions.length ? `<ul>${precautions.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '<p>No specific precautions recorded.</p>'}

  <h2>Follow-Up Information</h2>
  <p><strong>Recommended:</strong> ${c.followUpRecommended ? 'Yes' : 'No'}</p>
  ${c.followUpDate ? `<p><strong>Follow-up Date:</strong> ${formatDate(c.followUpDate)}</p>` : ''}
  ${c.followUpInterval ? `<p><strong>Interval:</strong> ${escapeHtml(c.followUpInterval)}</p>` : ''}
  ${c.followUpInstructions ? `<p><strong>Instructions:</strong> ${escapeHtml(c.followUpInstructions)}</p>` : ''}

  <div class="footer">
    Generated from MediSlot patient health records on ${new Date().toLocaleDateString('en-GB')}. Follow only directions recorded by your attending physician.
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=900');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
};
