import { useState } from 'react';
import { WifiOff, X } from 'lucide-react';
import { ActiveTab, Header } from './components/Header';
import { ImpactDashboard } from './components/ImpactDashboard';
import { NeighborhoodMap } from './components/NeighborhoodMap';
import { ReportIssueModal } from './components/ReportIssueModal';
import { TriageBoard } from './components/TriageBoard';
import { useCivicStore } from './hooks/useCivicStore';
import { MapCoordinates } from './types';

export function App() {
  const {
    issues,
    offlineQueueCount,
    upvotedIds,
    isOffline,
    simulateOffline,
    setSimulateOffline,
    toastMessage,
    dismissToast,
    addIssue,
    toggleUpvote,
    updateIssueStatus,
    syncOfflineQueue,
    resetDemoData,
  } = useCivicStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [draftCoords, setDraftCoords] = useState<MapCoordinates | undefined>(undefined);
  const [draftLocation, setDraftLocation] = useState<string | undefined>(undefined);

  const handleOpenReportModal = () => {
    setDraftCoords(undefined);
    setDraftLocation(undefined);
    setReportModalOpen(true);
  };

  const handleReportAtCoords = (coords: MapCoordinates, suggestedLocation: string) => {
    setDraftCoords(coords);
    setDraftLocation(suggestedLocation);
    setReportModalOpen(true);
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenReportModal={handleOpenReportModal}
        isOffline={isOffline}
        simulateOffline={simulateOffline}
        onToggleSimulateOffline={() => setSimulateOffline((prev) => !prev)}
        offlineQueueCount={offlineQueueCount}
        onSyncNow={syncOfflineQueue}
      />

      <main className="main-content">
        {isOffline && (
          <div className="offline-banner" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <WifiOff size={18} />
              <span>
                <strong>Offline Mode Active:</strong> New issue reports are saved to your device’s{' '}
                <code>localStorage</code> queue ({offlineQueueCount} pending) and will automatically
                sync when connectivity returns.
              </span>
            </div>
            {simulateOffline && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSimulateOffline(false)}
              >
                Go Back Online &amp; Sync
              </button>
            )}
          </div>
        )}

        {activeTab === 'map' && (
          <NeighborhoodMap
            issues={issues}
            upvotedIds={upvotedIds}
            onToggleUpvote={toggleUpvote}
            onUpdateStatus={updateIssueStatus}
            onReportAtCoords={handleReportAtCoords}
          />
        )}

        {activeTab === 'triage' && (
          <TriageBoard
            issues={issues}
            upvotedIds={upvotedIds}
            onToggleUpvote={toggleUpvote}
            onUpdateStatus={updateIssueStatus}
          />
        )}

        {activeTab === 'impact' && (
          <ImpactDashboard issues={issues} onResetDemoData={resetDemoData} />
        )}
      </main>

      <ReportIssueModal
        isOpen={reportModalOpen}
        isOffline={isOffline}
        initialCoords={draftCoords}
        initialLocation={draftLocation}
        onClose={() => setReportModalOpen(false)}
        onSubmit={(draft) => {
          addIssue(draft);
        }}
      />

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 2,
              display: 'inline-flex',
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
