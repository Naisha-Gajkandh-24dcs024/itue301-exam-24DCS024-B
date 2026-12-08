import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const EMPTY_MED = {
  name: '',
  dosage: '',
  frequency: '',
  duration: '',
  route: '',
  instructions: '',
};

const ConsultationEditorModal = ({ appointment, onClose, onSaved }) => {
  const { token } = useAuth();
  const existing = appointment?.consultation || {};

  const [consultationSummary, setConsultationSummary] = useState(existing.consultationSummary || '');
  const [symptoms, setSymptoms] = useState(existing.symptoms || '');
  const [diagnosis, setDiagnosis] = useState(existing.diagnosis || '');
  const [clinicalNotes, setClinicalNotes] = useState(existing.clinicalNotes || '');
  const [medicines, setMedicines] = useState(
    (existing.medicines || []).length > 0
      ? existing.medicines.map((m) => ({
          name: m.name || '',
          dosage: m.dosage || '',
          frequency: m.frequency || '',
          duration: m.duration || '',
          route: m.route || '',
          instructions: m.instructions || '',
        }))
      : []
  );
  const [careText, setCareText] = useState((existing.careInstructions || []).join('\n'));
  const [precautionsText, setPrecautionsText] = useState((existing.precautions || []).join('\n'));
  const [followUpRecommended, setFollowUpRecommended] = useState(
    Boolean(existing.followUpRecommended)
  );
  const [followUpDate, setFollowUpDate] = useState(
    existing.followUpDate ? new Date(existing.followUpDate).toISOString().slice(0, 10) : ''
  );
  const [followUpInterval, setFollowUpInterval] = useState(existing.followUpInterval || '');
  const [followUpInstructions, setFollowUpInstructions] = useState(
    existing.followUpInstructions || ''
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!appointment) return null;

  const addMedicine = () => {
    setMedicines((prev) => [...prev, { ...EMPTY_MED }]);
  };

  const updateMedicine = (index, field, value) => {
    setMedicines((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  };

  const removeMedicine = (index) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (markCompleted = false) => {
    setError('');

    for (let i = 0; i < medicines.length; i += 1) {
      const m = medicines[i];
      if (!m.name.trim() || !m.dosage.trim() || !m.frequency.trim() || !m.duration.trim()) {
        setError(`Medicine #${i + 1} requires Name, Dosage, Frequency, and Duration.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        consultationSummary,
        symptoms,
        diagnosis,
        clinicalNotes,
        medicines,
        careInstructions: careText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        precautions: precautionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        followUpRecommended,
        followUpDate: followUpDate || null,
        followUpInterval,
        followUpInstructions,
        markCompleted,
      };

      const res = await fetch(`${API_URL}/appointments/${appointment._id}/consultation`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to save consultation record.');
        return;
      }

      onSaved(data.appointment);
    } catch {
      setError('Network error while saving consultation record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="consult-editor-title">
      <div className="modal-card modal-wide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
          <div>
            <div className="appointment-no">{appointment.appointmentNo}</div>
            <h2 id="consult-editor-title" style={{ fontSize: '1.35rem', margin: '2px 0' }}>
              Consultation Record — {appointment.patientId?.name || 'Patient'}
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--charcoal-muted)' }}>
              {appointment.visitType} · {appointment.timeSlot} · Status: {appointment.status}
            </div>
          </div>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Close
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '14px' }}>
            {error}
          </div>
        )}

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="c-summary">Consultation Summary</label>
            <input
              id="c-summary"
              type="text"
              className="form-control"
              value={consultationSummary}
              onChange={(e) => setConsultationSummary(e.target.value)}
              placeholder="Brief overview of the visit"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="c-symptoms">Symptoms &amp; Concerns</label>
              <input
                id="c-symptoms"
                type="text"
                className="form-control"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Patient-reported symptoms"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="c-diagnosis">Diagnosis / Clinical Assessment</label>
              <input
                id="c-diagnosis"
                type="text"
                className="form-control"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Recorded clinical assessment"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="c-notes">Doctor&apos;s Clinical Notes</label>
            <textarea
              id="c-notes"
              className="form-control"
              rows={2}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Additional observations"
            />
          </div>

          <div className="surface-cream" style={{ display: 'grid', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.92rem' }}>Prescribed Medicines ({medicines.length})</strong>
              <button type="button" className="btn btn-outline" style={{ minHeight: '34px', padding: '4px 12px' }} onClick={addMedicine}>
                + Add Medicine
              </button>
            </div>

            {medicines.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--charcoal-muted)' }}>
                No medicines added yet. Click &ldquo;+ Add Medicine&rdquo; to record a prescription.
              </p>
            ) : (
              medicines.map((med, idx) => (
                <div key={idx} className="surface-card" style={{ padding: '12px', display: 'grid', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.84rem' }}>Medicine #{idx + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      style={{ minHeight: '28px', padding: '2px 8px', fontSize: '0.76rem' }}
                      onClick={() => removeMedicine(idx)}
                    >
                      Remove
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Medicine name *"
                      value={med.name}
                      onChange={(e) => updateMedicine(idx, 'name', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Dosage (e.g. 500mg) *"
                      value={med.dosage}
                      onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Frequency (e.g. Twice daily) *"
                      value={med.frequency}
                      onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Duration (e.g. 5 days) *"
                      value={med.duration}
                      onChange={(e) => updateMedicine(idx, 'duration', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Route (e.g. Oral)"
                      value={med.route}
                      onChange={(e) => updateMedicine(idx, 'route', e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Instructions (e.g. After meals)"
                      value={med.instructions}
                      onChange={(e) => updateMedicine(idx, 'instructions', e.target.value)}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="c-care">Things to Take Care Of (one per line)</label>
              <textarea
                id="c-care"
                className="form-control"
                rows={3}
                value={careText}
                onChange={(e) => setCareText(e.target.value)}
                placeholder="Adequate rest&#10;Stay hydrated"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="c-avoid">Things to Avoid (one per line)</label>
              <textarea
                id="c-avoid"
                className="form-control"
                rows={3}
                value={precautionsText}
                onChange={(e) => setPrecautionsText(e.target.value)}
                placeholder="Strenuous exercise&#10;Cold beverages"
              />
            </div>
          </div>

          <div className="surface-cream" style={{ display: 'grid', gap: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={followUpRecommended}
                onChange={(e) => setFollowUpRecommended(e.target.checked)}
              />
              Follow-up consultation recommended
            </label>
            {followUpRecommended && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                <input
                  type="date"
                  className="form-control"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Interval (e.g. After 2 weeks)"
                  value={followUpInterval}
                  onChange={(e) => setFollowUpInterval(e.target.value)}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Follow-up instructions"
                  value={followUpInstructions}
                  onChange={(e) => setFollowUpInstructions(e.target.value)}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '10px', paddingTop: '6px' }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              {saving ? 'Saving…' : 'Save Consultation Record'}
            </button>
            {appointment.status === 'in-consultation' && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => handleSave(true)}
              >
                {saving && <span className="spinner-ring light" aria-hidden="true" />}
                Save &amp; Complete Visit
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsultationEditorModal;
