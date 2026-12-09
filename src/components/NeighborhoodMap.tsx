import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Crosshair,
  MapPin,
  Plus,
  ThumbsUp,
  WifiOff,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  computePriorityScore,
  getNeighborhoodZone,
  routeIssue,
} from '../engine/triage';
import { CivicIssue, IssueCategory, IssueStatus, MapCoordinates } from '../types';
import { PeninsulaMapBase } from './PeninsulaMapBase';

interface NeighborhoodMapProps {
  issues: CivicIssue[];
  upvotedIds: string[];
  onToggleUpvote: (issueId: string) => void;
  onUpdateStatus: (issueId: string, status: IssueStatus) => void;
  onReportAtCoords: (coords: MapCoordinates, suggestedLocation: string) => void;
}

export function NeighborhoodMap({
  issues,
  upvotedIds,
  onToggleUpvote,
  onUpdateStatus,
  onReportAtCoords,
}: NeighborhoodMapProps) {
  const [activeCategories, setActiveCategories] = useState<IssueCategory[]>(ALL_CATEGORIES);
  const [showResolved, setShowResolved] = useState<boolean>(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(
    issues[0]?.id ?? null,
  );
  const [hoveredIssueId, setHoveredIssueId] = useState<string | null>(null);
  const [pickLocationMode, setPickLocationMode] = useState<boolean>(false);

  const toggleCategory = (cat: IssueCategory) => {
    setActiveCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const selectAllCategories = () => {
    setActiveCategories(ALL_CATEGORIES);
  };

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (!activeCategories.includes(issue.category)) return false;
      if (!showResolved && issue.status === 'resolved') return false;
      return true;
    });
  }, [activeCategories, issues, showResolved]);

  const categoryCounts = useMemo(() => {
    const counts: Record<IssueCategory, number> = {
      infrastructure: 0,
      streetlights: 0,
      transit: 0,
      park_safety: 0,
      mutual_aid: 0,
    };
    for (const issue of issues) {
      if (!showResolved && issue.status === 'resolved') continue;
      counts[issue.category] += 1;
    }
    return counts;
  }, [issues, showResolved]);

  const selectedIssue =
    filteredIssues.find((i) => i.id === selectedIssueId) ??
    issues.find((i) => i.id === selectedIssueId) ??
    filteredIssues[0] ??
    null;

  const selectedPriority = selectedIssue ? computePriorityScore(selectedIssue) : null;
  const selectedRouting = selectedIssue ? routeIssue(selectedIssue) : null;

  const handleSvgClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!pickLocationMode) return;
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 800);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 520);
    const clampedX = Math.max(20, Math.min(780, x));
    const clampedY = Math.max(20, Math.min(500, y));
    setPickLocationMode(false);
    onReportAtCoords(
      { x: clampedX, y: clampedY },
      getNeighborhoodZone(clampedX, clampedY),
    );
  };

  return (
    <section>
      {/* Live Category Filter Chips */}
      <div className="chip-bar" role="group" aria-label="Filter map pins by category">
        <button
          type="button"
          className={`filter-chip ${
            activeCategories.length === ALL_CATEGORIES.length ? 'active' : ''
          }`}
          onClick={selectAllCategories}
        >
          All Categories
          <span className="chip-count">
            {issues.filter((i) => showResolved || i.status !== 'resolved').length}
          </span>
        </button>

        {ALL_CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const isActive = activeCategories.includes(cat);
          return (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${isActive ? 'active' : ''}`}
              onClick={() => toggleCategory(cat)}
            >
              <span
                className="chip-dot"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.shortLabel}
              <span className="chip-count">{categoryCounts[cat]}</span>
            </button>
          );
        })}

        <label
          style={{
            marginLeft: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
          />
          Show resolved pins
        </label>
      </div>

      <div className="map-layout">
        {/* Interactive SVG Map */}
        <div className="card map-card">
          <div className="map-toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                Peninsula Neighborhood Live Map
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {pickLocationMode
                  ? 'Click anywhere on the map to drop a new issue pin.'
                  : `Showing ${filteredIssues.length} of ${issues.length} community reports. Click any pin to inspect.`}
              </p>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${pickLocationMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPickLocationMode((prev) => !prev)}
            >
              <Crosshair size={14} />
              {pickLocationMode ? 'Cancel Pin Drop' : 'Drop Pin to Report'}
            </button>
          </div>

          <div className="map-canvas-wrap">
            <svg
              viewBox="0 0 800 520"
              className={`map-svg ${pickLocationMode ? 'pick-mode' : ''}`}
              onClick={handleSvgClick}
              role="img"
              aria-label="Interactive neighborhood map with issue pins"
            >
              <PeninsulaMapBase />

              {/* Category Issue Pins */}
              {filteredIssues.map((issue) => {
                const meta = CATEGORY_META[issue.category];
                const priority = computePriorityScore(issue);
                const isSelected = selectedIssue?.id === issue.id;
                const isHovered = hoveredIssueId === issue.id;
                const isCriticalActive =
                  issue.status !== 'resolved' && priority.tier === 'Critical';

                return (
                  <g
                    key={issue.id}
                    className="map-pin"
                    transform={`translate(${issue.coords.x}, ${issue.coords.y})`}
                    onClick={(e) => {
                      if (pickLocationMode) return;
                      e.stopPropagation();
                      setSelectedIssueId(issue.id);
                    }}
                    onMouseEnter={() => setHoveredIssueId(issue.id)}
                    onMouseLeave={() => setHoveredIssueId(null)}
                  >
                    {isCriticalActive && (
                      <circle
                        r="16"
                        fill={meta.color}
                        opacity="0.32"
                        className="pulse-ring"
                      />
                    )}

                    {isSelected && (
                      <circle
                        r="20"
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                    )}

                    <circle
                      r={isSelected || isHovered ? 13 : 11}
                      fill={issue.status === 'resolved' ? '#64748b' : meta.color}
                      stroke="#ffffff"
                      strokeWidth="3"
                    />

                    {/* Pin center indicator */}
                    {issue.status === 'resolved' ? (
                      <path
                        d="M-4 0 L-1 3 L5 -3"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ) : (
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10"
                        fontWeight="800"
                      >
                        {issue.severity}
                      </text>
                    )}

                    {/* Hover Label Tooltip */}
                    {(isHovered || isSelected) && (
                      <g transform="translate(0, -24)">
                        <rect
                          x="-92"
                          y="-20"
                          width="184"
                          height="22"
                          rx="6"
                          fill="#0f172a"
                          opacity="0.93"
                        />
                        <text
                          y="-6"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {issue.title.length > 27
                            ? `${issue.title.slice(0, 26)}…`
                            : issue.title}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="map-legend">
            <span>
              Pin number = <strong>Severity (1–5)</strong> · Pulsing ring ={' '}
              <strong>Critical Priority</strong> · Checkmark = <strong>Resolved</strong>
            </span>
            <span>Coords: SVG Grid (800×520)</span>
          </div>
        </div>

        {/* Selected Issue Inspector */}
        <aside className="card detail-panel" aria-label="Selected issue details">
          {selectedIssue && selectedPriority && selectedRouting ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span
                  className="badge"
                  style={{
                    backgroundColor: CATEGORY_META[selectedIssue.category].bgLight,
                    color: CATEGORY_META[selectedIssue.category].color,
                    border: `1px solid ${CATEGORY_META[selectedIssue.category].borderLight}`,
                  }}
                >
                  {CATEGORY_META[selectedIssue.category].label}
                </span>

                <span className={`badge status-${selectedIssue.status}`}>
                  {selectedIssue.status === 'resolved'
                    ? 'Resolved'
                    : selectedIssue.status === 'in_progress'
                      ? 'In Progress'
                      : 'Open'}
                </span>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 4,
                    fontSize: '0.76rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                  }}
                >
                  <span>{selectedIssue.id}</span>
                  <span>·</span>
                  <span>Reported by {selectedIssue.reporterName}</span>
                  {selectedIssue.pendingSync && (
                    <span
                      className="badge"
                      style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fcd34d' }}
                    >
                      <WifiOff size={11} /> Queued Offline
                    </span>
                  )}
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', lineHeight: 1.35 }}>
                  {selectedIssue.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {selectedIssue.description}
                </p>
              </div>

              {selectedIssue.photoDataUrl && (
                <div>
                  <img
                    src={selectedIssue.photoDataUrl}
                    alt={`Attachment for ${selectedIssue.title}`}
                    style={{
                      width: '100%',
                      maxHeight: 170,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <MapPin size={15} color="var(--brand-primary)" />
                <strong>{selectedIssue.locationLabel}</strong>
                <span style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>
                  ({selectedIssue.coords.x}, {selectedIssue.coords.y})
                </span>
              </div>

              {/* Transparent Priority Breakdown */}
              <div className="priority-box">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    Priority Triage Score
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1.05rem' }}>
                      {selectedPriority.totalScore} pts
                    </strong>
                    <span className={`badge tier-${selectedPriority.tier}`}>
                      {selectedPriority.tier}
                    </span>
                  </div>
                </div>

                <div className="priority-segments" aria-hidden="true">
                  <div
                    style={{
                      width: `${(selectedPriority.severityPoints / 116) * 100}%`,
                      background: '#ea580c',
                    }}
                  />
                  <div
                    style={{
                      width: `${(selectedPriority.upvotePoints / 116) * 100}%`,
                      background: '#2563eb',
                    }}
                  />
                  <div
                    style={{
                      width: `${(selectedPriority.agePoints / 116) * 100}%`,
                      background: '#0d9488',
                    }}
                  />
                  <div
                    style={{
                      width: `${(selectedPriority.urgencyBonus / 116) * 100}%`,
                      background: '#dc2626',
                    }}
                  />
                </div>

                <div className="score-pills">
                  <span className="score-pill">Severity: +{selectedPriority.severityPoints}</span>
                  <span className="score-pill">Upvotes: +{selectedPriority.upvotePoints}</span>
                  <span className="score-pill">Age: +{selectedPriority.agePoints}</span>
                  {selectedPriority.urgencyBonus > 0 && (
                    <span className="score-pill">Safety Bonus: +{selectedPriority.urgencyBonus}</span>
                  )}
                </div>
              </div>

              {/* Auto-Routed Department */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 12,
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                  <Building2 size={15} color="#2563eb" />
                  Routed to: {selectedRouting.department}
                </div>
                <div
                  style={{
                    marginTop: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    color: 'var(--text-muted)',
                    fontSize: '0.76rem',
                  }}
                >
                  <span>{selectedRouting.unitType}</span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> Target SLA: {selectedRouting.slaHours}h
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    upvotedIds.includes(selectedIssue.id) ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => onToggleUpvote(selectedIssue.id)}
                >
                  <ThumbsUp size={14} />
                  {upvotedIds.includes(selectedIssue.id) ? 'Upvoted' : 'Upvote'} (
                  {selectedIssue.upvotes})
                </button>

                {selectedIssue.status !== 'in_progress' && selectedIssue.status !== 'resolved' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onUpdateStatus(selectedIssue.id, 'in_progress')}
                  >
                    Dispatch Crew
                  </button>
                )}

                {selectedIssue.status !== 'resolved' ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onUpdateStatus(selectedIssue.id, 'resolved')}
                  >
                    <CheckCircle2 size={14} color="#16a34a" />
                    Mark Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onUpdateStatus(selectedIssue.id, 'open')}
                  >
                    Reopen
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--text-muted)' }}>
              <p style={{ margin: '0 0 12px' }}>No issues match the current filters.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onReportAtCoords({ x: 372, y: 286 }, 'Midtown Civic Square')}
              >
                <Plus size={14} /> Report an Issue
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
