import { useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  FileSpreadsheet,
  RotateCcw,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  computeImpactMetrics,
  exportIssuesToCSV,
  exportIssuesToJSON,
} from '../engine/triage';
import { CivicIssue, PriorityTier } from '../types';

interface ImpactDashboardProps {
  issues: CivicIssue[];
  onResetDemoData: () => void;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const TIER_ORDER: PriorityTier[] = ['Critical', 'High', 'Medium', 'Low'];
const TIER_COLORS: Record<PriorityTier, string> = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#2563eb',
  Low: '#64748b',
};

export function ImpactDashboard({ issues, onResetDemoData }: ImpactDashboardProps) {
  const metrics = useMemo(() => computeImpactMetrics(issues), [issues]);

  const handleExportCSV = () => {
    const csv = exportIssuesToCSV(issues);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`civicpulse-community-report-${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleExportJSON = () => {
    const json = exportIssuesToJSON(issues);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(
      `civicpulse-community-report-${stamp}.json`,
      json,
      'application/json;charset=utf-8;',
    );
  };

  const activeCount = metrics.openCount + metrics.inProgressCount;

  return (
    <section>
      {/* Header & Export Bar */}
      <div
        className="card"
        style={{
          padding: '18px 22px',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
            Neighborhood Civic Impact Dashboard
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Live transparency metrics for city council meetings, neighborhood associations, and
            mutual-aid coordinators.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleExportCSV}>
            <FileSpreadsheet size={15} />
            Export CSV Report
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJSON}>
            <FileJson size={15} />
            Export JSON Report
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onResetDemoData}
            title="Restore initial seed reports"
          >
            <RotateCcw size={14} />
            Reset Demo
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <p className="kpi-label">Resolved vs. Active Issues</p>
          <p className="kpi-value" style={{ color: '#15803d' }}>
            {metrics.resolvedCount}{' '}
            <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              / {metrics.totalIssues}
            </span>
          </p>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={14} color="#16a34a" />
            {activeCount} active ({metrics.openCount} open · {metrics.inProgressCount} in progress)
          </span>
        </div>

        <div className="card kpi-card">
          <p className="kpi-label">Community Resolution Rate</p>
          <p className="kpi-value" style={{ color: '#2563eb' }}>
            {metrics.resolutionRatePct}%
          </p>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <TrendingUp size={14} color="#2563eb" />
            Tracked across all 5 civic categories
          </span>
        </div>

        <div className="card kpi-card">
          <p className="kpi-label">Average Response Time</p>
          <p className="kpi-value" style={{ color: '#0d9488' }}>
            {metrics.avgResponseHours !== null ? `${metrics.avgResponseHours}h` : '—'}
          </p>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Clock size={14} color="#0d9488" />
            Mean time from report to resolution
          </span>
        </div>

        <div className="card kpi-card">
          <p className="kpi-label">Resident Endorsements</p>
          <p className="kpi-value" style={{ color: '#9333ea' }}>
            {metrics.totalUpvotes}
          </p>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <ThumbsUp size={14} color="#9333ea" />
            {metrics.pendingOfflineCount > 0
              ? `${metrics.pendingOfflineCount} queued offline`
              : 'All community votes synced'}
          </span>
        </div>
      </div>

      {/* Charts & Breakdowns */}
      <div className="dashboard-grid">
        {/* Category Resolution Progress */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem' }}>
            Issues by Category (Resolved vs. Open)
          </h3>
          <p style={{ margin: '0 0 18px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Green segments show resolved tickets; colored segments show active community needs.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {ALL_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const bucket = metrics.byCategory[cat];
              const maxScale = Math.max(
                1,
                ...ALL_CATEGORIES.map((c) => metrics.byCategory[c].total),
              );
              const resolvedWidth = (bucket.resolved / maxScale) * 100;
              const activeWidth = ((bucket.open + bucket.inProgress) / maxScale) * 100;

              return (
                <div key={cat}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      marginBottom: 5,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <span
                        className="chip-dot"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {bucket.resolved} resolved · {bucket.open + bucket.inProgress} active
                    </span>
                  </div>
                  <div className="chart-bar-track">
                    <div
                      style={{
                        width: `${resolvedWidth}%`,
                        backgroundColor: '#16a34a',
                      }}
                    />
                    <div
                      style={{
                        width: `${activeWidth}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Routed Department Workload & Priority Tiers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem' }}>
              Active Queue by Priority Tier
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Unresolved reports grouped by automated triage urgency.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {TIER_ORDER.map((tier) => (
                <div
                  key={tier}
                  style={{
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '12px 10px',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontSize: '1.45rem',
                      fontWeight: 800,
                      color: TIER_COLORS[tier],
                    }}
                  >
                    {metrics.byTier[tier]}
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    {tier}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
                Department &amp; Volunteer Routing Load
              </h3>
              <Download size={15} color="var(--text-muted)" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {metrics.byDepartment.map((dept) => (
                <div
                  key={dept.department}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 12px',
                    background: 'var(--bg-subtle)',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{dept.department}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {dept.unitType}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <span style={{ fontWeight: 700, color: '#2563eb' }}>
                      {dept.activeCount} active
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {' '}
                      · {dept.resolvedCount} done
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
