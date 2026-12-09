import {
  Activity,
  BarChart3,
  ListChecks,
  MapPin,
  Plus,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';

export type ActiveTab = 'map' | 'triage' | 'impact';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenReportModal: () => void;
  isOffline: boolean;
  simulateOffline: boolean;
  onToggleSimulateOffline: () => void;
  offlineQueueCount: number;
  onSyncNow: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onOpenReportModal,
  isOffline,
  simulateOffline,
  onToggleSimulateOffline,
  offlineQueueCount,
  onSyncNow,
}: HeaderProps) {
  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <Activity size={22} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="brand-title">CivicPulse</h1>
            <p className="brand-subtitle">
              Neighborhood Micro-Issue &amp; Mutual Aid Hub
            </p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary views">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'map' ? 'active' : ''}`}
            onClick={() => onSelectTab('map')}
          >
            <MapPin size={16} />
            Neighborhood Map
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'triage' ? 'active' : ''}`}
            onClick={() => onSelectTab('triage')}
          >
            <ListChecks size={16} />
            Triage Board
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'impact' ? 'active' : ''}`}
            onClick={() => onSelectTab('impact')}
          >
            <BarChart3 size={16} />
            Impact Dashboard
          </button>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className={`status-pill ${isOffline ? 'offline' : 'online'}`}
            onClick={onToggleSimulateOffline}
            title="Toggle simulated offline mode to test localStorage queueing"
          >
            <span className="status-dot" />
            {isOffline ? <WifiOff size={14} /> : <Wifi size={14} />}
            <span>
              {isOffline
                ? simulateOffline
                  ? 'Offline (Simulated)'
                  : 'Offline'
                : 'Online Sync'}
            </span>
          </button>

          {offlineQueueCount > 0 && !isOffline && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onSyncNow}
            >
              <RefreshCw size={14} />
              Sync ({offlineQueueCount})
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenReportModal}
          >
            <Plus size={16} />
            Report an Issue
          </button>
        </div>
      </div>
    </header>
  );
}
