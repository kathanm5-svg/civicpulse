import { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ThumbsUp,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  triageAndSortIssues,
} from '../engine/triage';
import { CivicIssue, IssueCategory, IssueStatus } from '../types';

interface TriageBoardProps {
  issues: CivicIssue[];
  upvotedIds: string[];
  onToggleUpvote: (issueId: string) => void;
  onUpdateStatus: (issueId: string, status: IssueStatus) => void;
}

export function TriageBoard({
  issues,
  upvotedIds,
  onToggleUpvote,
  onUpdateStatus,
}: TriageBoardProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');
  const [query, setQuery] = useState('');

  const triagedIssues = useMemo(() => {
    const sorted = triageAndSortIssues(issues);
    return sorted.filter(({ issue, routing }) => {
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const haystack =
          `${issue.id} ${issue.title} ${issue.description} ${issue.locationLabel} ${routing.department}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, issues, query, statusFilter]);

  return (
    <section>
      <div
        className="card"
        style={{
          padding: '16px 20px',
          marginBottom: 18,
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
              Community Upvote &amp; Transparent Priority Triage
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Formula:{' '}
              <strong>
                Priority = (Severity × 12) + min(Upvotes × 2, 30) + min(AgeDays × 1.5, 18) + Safety
                Urgency Bonus (+8)
              </strong>
            </p>
          </div>
          <span
            className="badge"
            style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}
          >
            {triagedIssues.length} ranked {triagedIssues.length === 1 ? 'issue' : 'issues'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="triage-controls">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {(['all', 'open', 'in_progress', 'resolved'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`filter-chip ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all'
                ? 'All Statuses'
                : status === 'open'
                  ? 'Open'
                  : status === 'in_progress'
                    ? 'In Progress'
                    : 'Resolved'}
            </button>
          ))}

          <select
            className="search-input"
            style={{ minWidth: 180 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategory)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="search"
            className="search-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search issues, streets, departments..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Ranked Triage Rows */}
      <div className="triage-list">
        {triagedIssues.map(({ issue, priority, routing }, index) => {
          const meta = CATEGORY_META[issue.category];
          const isUpvoted = upvotedIds.includes(issue.id);

          return (
            <article key={issue.id} className="card triage-row">
              {/* Upvote Column */}
              <button
                type="button"
                className={`upvote-box ${isUpvoted ? 'upvoted' : ''}`}
                onClick={() => onToggleUpvote(issue.id)}
                aria-pressed={isUpvoted}
                title={isUpvoted ? 'Remove upvote' : 'Upvote to boost priority'}
              >
                <ThumbsUp size={17} />
                <strong style={{ fontSize: '1.05rem' }}>{issue.upvotes}</strong>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase' }}>
                  {isUpvoted ? 'Voted' : 'Vote'}
                </span>
              </button>

              {/* Main Issue Info + Score Breakdown */}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    #{index + 1} · {issue.id}
                  </span>
                  <span
                    className="badge"
                    style={{
                      backgroundColor: meta.bgLight,
                      color: meta.color,
                      border: `1px solid ${meta.borderLight}`,
                    }}
                  >
                    {meta.shortLabel}
                  </span>
                  <span className={`badge tier-${priority.tier}`}>
                    {priority.tier} · {priority.totalScore} pts
                  </span>
                  <span className={`badge status-${issue.status}`}>
                    {issue.status === 'resolved'
                      ? 'Resolved'
                      : issue.status === 'in_progress'
                        ? 'In Progress'
                        : 'Open'}
                  </span>
                  {issue.pendingSync && (
                    <span
                      className="badge"
                      style={{
                        background: '#fffbeb',
                        color: '#b45309',
                        border: '1px solid #fcd34d',
                      }}
                    >
                      <WifiOff size={11} /> Queued Offline
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '0 0 5px', fontSize: '1rem' }}>{issue.title}</h3>
                <p
                  style={{
                    margin: '0 0 10px',
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.5,
                  }}
                >
                  {issue.description}
                </p>

                <div className="score-pills">
                  <span className="score-pill">
                    <MapPin size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                    {issue.locationLabel}
                  </span>
                  <span className="score-pill">Severity {issue.severity}/5 (+{priority.severityPoints})</span>
                  <span className="score-pill">Upvotes (+{priority.upvotePoints})</span>
                  <span className="score-pill">
                    Age {priority.ageHours}h (+{priority.agePoints})
                  </span>
                  {priority.urgencyBonus > 0 && (
                    <span className="score-pill">Safety Bonus (+{priority.urgencyBonus})</span>
                  )}
                </div>
              </div>

              {/* Department Routing & Status Controls */}
              <div
                style={{
                  borderLeft: '1px solid var(--border)',
                  paddingLeft: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: 'var(--text-muted)',
                      marginBottom: 4,
                    }}
                  >
                    {routing.unitType === 'Volunteer Network' ? (
                      <Users size={13} color="#9333ea" />
                    ) : (
                      <Building2 size={13} color="#2563eb" />
                    )}
                    {routing.unitType}
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.3 }}>
                    {routing.department}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Clock size={12} /> SLA {routing.slaHours}h · Queue {routing.queueCode}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {issue.status === 'open' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onUpdateStatus(issue.id, 'in_progress')}
                    >
                      In Progress
                    </button>
                  )}
                  {issue.status !== 'resolved' ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onUpdateStatus(issue.id, 'resolved')}
                    >
                      <CheckCircle2 size={13} color="#16a34a" />
                      Resolve
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onUpdateStatus(issue.id, 'open')}
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {triagedIssues.length === 0 && (
          <div
            className="card"
            style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}
          >
            No issues match your current triage filters.
          </div>
        )}
      </div>
    </section>
  );
}
