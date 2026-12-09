import React, { useMemo, useState } from 'react';
import { Camera, MapPin, Trash2, WifiOff, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  computePriorityScore,
  getNeighborhoodZone,
  routeIssue,
} from '../engine/triage';
import { NewIssueDraft } from '../hooks/useCivicStore';
import { CivicIssue, IssueCategory, MapCoordinates } from '../types';
import { PeninsulaMapBase } from './PeninsulaMapBase';

interface ReportIssueModalProps {
  isOpen: boolean;
  isOffline: boolean;
  initialCoords?: MapCoordinates;
  initialLocation?: string;
  onClose: () => void;
  onSubmit: (draft: NewIssueDraft) => void;
}

const SEVERITY_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1 · Minor',
  2: '2 · Low',
  3: '3 · Moderate',
  4: '4 · Urgent',
  5: '5 · Critical',
};

export function ReportIssueModal({
  isOpen,
  isOffline,
  initialCoords,
  initialLocation,
  onClose,
  onSubmit,
}: ReportIssueModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>('infrastructure');
  const [severity, setSeverity] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [coords, setCoords] = useState<MapCoordinates>(
    initialCoords ?? { x: 372, y: 286 },
  );
  const [locationLabel, setLocationLabel] = useState(
    initialLocation ?? 'Midtown Civic Square',
  );
  const [reporterName, setReporterName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync coordinates if opened from map click
  React.useEffect(() => {
    if (isOpen && initialCoords) {
      setCoords(initialCoords);
      if (initialLocation) {
        setLocationLabel(initialLocation);
      }
    }
  }, [isOpen, initialCoords, initialLocation]);

  const previewIssue = useMemo<CivicIssue>(
    () => ({
      id: 'PREVIEW',
      title: title || 'New Issue',
      description,
      category,
      severity,
      status: 'open',
      upvotes: 1,
      coords,
      locationLabel,
      reporterName: reporterName || 'Neighbor',
      createdAt: new Date().toISOString(),
    }),
    [category, coords, description, locationLabel, reporterName, severity, title],
  );

  const previewPriority = useMemo(() => computePriorityScore(previewIssue), [previewIssue]);
  const previewRouting = useMemo(() => routeIssue(previewIssue), [previewIssue]);

  if (!isOpen) return null;

  const handleMapClick = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(20, Math.min(780, Math.round(((event.clientX - rect.left) / rect.width) * 800)));
    const y = Math.max(20, Math.min(500, Math.round(((event.clientY - rect.top) / rect.height) * 520)));
    setCoords({ x, y });
    setLocationLabel(getNeighborhoodZone(x, y));
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      setPhotoError('Please choose an image smaller than 2.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (title.trim().length < 5) {
      setFormError('Please enter a short issue title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please add a brief description so responders know what to expect.');
      return;
    }
    setFormError(null);
    onSubmit({
      title,
      description,
      category,
      severity,
      coords,
      locationLabel,
      reporterName,
      photoDataUrl,
    });
    // Reset form for next use
    setTitle('');
    setDescription('');
    setSeverity(3);
    setPhotoDataUrl(undefined);
    setReporterName('');
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="report-modal-title" style={{ margin: 0, fontSize: '1.1rem' }}>
              Report a Neighborhood Issue
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Automatically scored and routed to the right city team or volunteer network.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          {isOffline && (
            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                borderRadius: 10,
                padding: '10px 14px',
                fontSize: '0.82rem',
                color: '#92400e',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <WifiOff size={15} />
              <span>
                <strong>Offline-First Queue Active:</strong> This report will be stored safely in{' '}
                <code>localStorage</code> and synced automatically once you reconnect.
              </span>
            </div>
          )}

          <div>
            <label className="form-label" htmlFor="issue-title">
              Issue Title
            </label>
            <input
              id="issue-title"
              className="form-input"
              placeholder="e.g., Flickering crosswalk signal on Oak St & 4th Ave"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <span className="form-label">Category</span>
            <div className="category-grid">
              {ALL_CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className="category-option"
                    onClick={() => setCategory(cat)}
                    style={{
                      borderColor: isSelected ? meta.color : undefined,
                      background: isSelected ? meta.bgLight : undefined,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: isSelected ? meta.color : 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="chip-dot"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="form-label">Severity Score (1–5)</span>
            <div className="severity-row">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`severity-btn ${severity === lvl ? 'selected' : ''}`}
                  onClick={() => setSeverity(lvl)}
                >
                  {SEVERITY_LABELS[lvl]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="issue-desc">
              Details &amp; Community Impact
            </label>
            <textarea
              id="issue-desc"
              className="form-textarea"
              rows={3}
              placeholder="Describe the hazard or support request, nearby landmarks, and who is affected..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Click-to-place coordinates mini-map */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <span className="form-label" style={{ margin: 0 }}>
                Click Map to Place Pin
              </span>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                <MapPin size={12} style={{ verticalAlign: 'middle' }} /> ({coords.x}, {coords.y})
              </span>
            </div>
            <svg
              viewBox="0 0 800 520"
              className="map-svg pick-mode"
              style={{ maxHeight: 210 }}
              onClick={handleMapClick}
              role="img"
              aria-label="Click to choose coordinates on the neighborhood map"
            >
              <PeninsulaMapBase />
              <g transform={`translate(${coords.x}, ${coords.y})`}>
                <circle
                  r="18"
                  fill={CATEGORY_META[category].color}
                  opacity="0.28"
                />
                <circle
                  r="10"
                  fill={CATEGORY_META[category].color}
                  stroke="#ffffff"
                  strokeWidth="3"
                />
              </g>
            </svg>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label" htmlFor="issue-location">
                Location / Landmark
              </label>
              <input
                id="issue-location"
                className="form-input"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="issue-reporter">
                Your Name (Optional)
              </label>
              <input
                id="issue-reporter"
                className="form-input"
                placeholder="e.g., Sam P."
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
              />
            </div>
          </div>

          {/* Photo Attachment Preview */}
          <div>
            <span className="form-label">Photo Attachment (Optional)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Camera size={15} />
                {photoDataUrl ? 'Change Photo' : 'Attach Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPhotoDataUrl(undefined)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
              {photoError && (
                <span style={{ fontSize: '0.78rem', color: 'var(--danger)' }}>
                  {photoError}
                </span>
              )}
            </div>
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt="Selected upload preview"
                style={{
                  marginTop: 10,
                  width: '100%',
                  maxHeight: 160,
                  objectFit: 'cover',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              />
            )}
          </div>

          {/* Live Auto-Triage Preview */}
          <div className="priority-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: '0.82rem',
              }}
            >
              <span>
                <strong>Auto-Triage Preview:</strong> Initial score{' '}
                <strong>{previewPriority.totalScore} pts</strong> ({previewPriority.tier})
              </span>
              <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                → {previewRouting.department} (SLA {previewRouting.slaHours}h)
              </span>
            </div>
          </div>

          {formError && (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>
              {formError}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {isOffline ? 'Save to Offline Queue' : 'Submit & Route Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
