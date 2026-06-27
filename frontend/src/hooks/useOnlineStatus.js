import { useCallback, useEffect, useRef, useState } from 'react';
import { getPendingCases, markCaseSynced } from '../lib/db';
import { syncPendingToServer } from '../lib/api';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const syncRef = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    const pending = await getPendingCases();
    setPendingCount(pending.length);
  }, []);

  const syncNow = useCallback(async () => {
    if (syncRef.current) return;
    syncRef.current = true;
    setIsSyncing(true);

    try {
      const pending = await getPendingCases();
      if (pending.length === 0) return;

      const payload = pending.map((c) => ({
        local_id: String(c.id),
        symptoms: c.symptoms,
        severity: c.severity,
        action: c.action,
        red_flags: c.red_flags ?? [],
        explanation: c.explanation,
        language: c.language ?? 'en',
        created_at: c.created_at,
      }));

      await syncPendingToServer(payload);

      for (const c of pending) {
        await markCaseSynced(c.id);
      }

      setPendingCount(0);
    } catch {
      // Sync failed — will retry next time online
    } finally {
      setIsSyncing(false);
      syncRef.current = false;
    }
  }, []);

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshPendingCount, syncNow]);

  return { isOnline, isSyncing, pendingCount, syncNow, refreshPendingCount };
}
