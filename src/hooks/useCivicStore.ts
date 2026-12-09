import { useCallback, useEffect, useState } from 'react';
import { SEED_ISSUES } from '../data/seedIssues';
import { CivicIssue, IssueCategory, IssueStatus, MapCoordinates } from '../types';

const STORAGE_KEYS = {
  issues: 'civicpulse_issues_v1',
  offlineQueue: 'civicpulse_offline_queue_v1',
  upvotedIds: 'civicpulse_upvoted_v1',
};

export interface NewIssueDraft {
  title: string;
  description: string;
  category: IssueCategory;
  severity: 1 | 2 | 3 | 4 | 5;
  coords: MapCoordinates;
  locationLabel: string;
  reporterName: string;
  photoDataUrl?: string;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota errors (e.g., large photo in restricted mode)
  }
}

export function useCivicStore() {
  const [syncedIssues, setSyncedIssues] = useState<CivicIssue[]>(() =>
    readStorage<CivicIssue[]>(STORAGE_KEYS.issues, SEED_ISSUES),
  );
  const [offlineQueue, setOfflineQueue] = useState<CivicIssue[]>(() =>
    readStorage<CivicIssue[]>(STORAGE_KEYS.offlineQueue, []),
  );
  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.upvotedIds, []),
  );
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isOffline = simulateOffline || !browserOnline;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.issues, syncedIssues);
  }, [syncedIssues]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.offlineQueue, offlineQueue);
  }, [offlineQueue]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.upvotedIds, upvotedIds);
  }, [upvotedIds]);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncOfflineQueue = useCallback(() => {
    if (offlineQueue.length === 0) return;
    const count = offlineQueue.length;
    const promoted = offlineQueue.map((item) => ({
      ...item,
      pendingSync: false,
    }));
    setSyncedIssues((prev) => [...promoted, ...prev]);
    setOfflineQueue([]);
    showToast(`Synced ${count} queued offline ${count === 1 ? 'report' : 'reports'} to CivicPulse.`);
  }, [offlineQueue, showToast]);

  // Automatically flush offline queue when connectivity returns
  useEffect(() => {
    if (!isOffline && offlineQueue.length > 0) {
      syncOfflineQueue();
    }
  }, [isOffline, offlineQueue.length, syncOfflineQueue]);

  const allIssues: CivicIssue[] = [...offlineQueue, ...syncedIssues];

  const addIssue = useCallback(
    (draft: NewIssueDraft): CivicIssue => {
      const nextNum = 100 + syncedIssues.length + offlineQueue.length + 1;
      const newIssue: CivicIssue = {
        id: `CP-${nextNum}`,
        title: draft.title.trim(),
        description: draft.description.trim(),
        category: draft.category,
        severity: draft.severity,
        status: 'open',
        upvotes: 1,
        coords: draft.coords,
        locationLabel: draft.locationLabel.trim() || 'Peninsula Neighborhood',
        reporterName: draft.reporterName.trim() || 'Community Member',
        createdAt: new Date().toISOString(),
        photoDataUrl: draft.photoDataUrl,
        pendingSync: isOffline,
      };

      if (isOffline) {
        setOfflineQueue((prev) => [newIssue, ...prev]);
        showToast(
          `Saved "${newIssue.title}" to offline queue. It will auto-sync when back online.`,
        );
      } else {
        setSyncedIssues((prev) => [newIssue, ...prev]);
        showToast(`Submitted ${newIssue.id} and routed to triage board.`);
      }

      setUpvotedIds((prev) => (prev.includes(newIssue.id) ? prev : [...prev, newIssue.id]));
      return newIssue;
    },
    [isOffline, offlineQueue.length, showToast, syncedIssues.length],
  );

  const toggleUpvote = useCallback(
    (issueId: string) => {
      const alreadyUpvoted = upvotedIds.includes(issueId);
      const delta = alreadyUpvoted ? -1 : 1;

      setUpvotedIds((prev) =>
        alreadyUpvoted ? prev.filter((id) => id !== issueId) : [...prev, issueId],
      );

      const updateList = (list: CivicIssue[]) =>
        list.map((item) =>
          item.id === issueId
            ? { ...item, upvotes: Math.max(0, item.upvotes + delta) }
            : item,
        );

      setSyncedIssues(updateList);
      setOfflineQueue(updateList);
    },
    [upvotedIds],
  );

  const updateIssueStatus = useCallback(
    (issueId: string, nextStatus: IssueStatus) => {
      const applyStatus = (list: CivicIssue[]) =>
        list.map((item) => {
          if (item.id !== issueId) return item;
          return {
            ...item,
            status: nextStatus,
            resolvedAt:
              nextStatus === 'resolved'
                ? item.resolvedAt ?? new Date().toISOString()
                : undefined,
          };
        });

      setSyncedIssues(applyStatus);
      setOfflineQueue(applyStatus);

      const label =
        nextStatus === 'resolved'
          ? 'Resolved'
          : nextStatus === 'in_progress'
            ? 'In Progress'
            : 'Open';
      showToast(`Updated ${issueId} status to ${label}.`);
    },
    [showToast],
  );

  const resetDemoData = useCallback(() => {
    setSyncedIssues(SEED_ISSUES);
    setOfflineQueue([]);
    setUpvotedIds([]);
    showToast('Reset neighborhood demo dataset.');
  }, [showToast]);

  return {
    issues: allIssues,
    offlineQueueCount: offlineQueue.length,
    upvotedIds,
    isOffline,
    simulateOffline,
    setSimulateOffline,
    toastMessage,
    dismissToast: () => setToastMessage(null),
    addIssue,
    toggleUpvote,
    updateIssueStatus,
    syncOfflineQueue,
    resetDemoData,
  };
}
