import { useCallback, useEffect, useRef, useState } from 'react';
import { getDashboard } from '../services/dashboardService';
import { DashboardData } from '../types';
import { getCurrentYear } from '../utils/time';

const POLL_MS = 60_000;
// The host can answer with errors for a while when it is waking up
export const RETRY_MS = 5_000;

interface Snapshot {
  data: DashboardData;
  savedAt: number;
}

const cacheKey = (year: number) => `appfund:dashboard:v1:${year}`;

const readCache = (year: number): Snapshot | null => {
  try {
    return JSON.parse(localStorage.getItem(cacheKey(year)) || 'null');
  } catch {
    return null;
  }
};

const writeCache = (year: number, snapshot: Snapshot) => {
  try {
    localStorage.setItem(cacheKey(year), JSON.stringify(snapshot));
  } catch {
    // Storage is full or blocked: the app still works, it just starts empty next time
  }
};

/**
 * Shows the last known dashboard immediately, then replaces it with live data.
 * The backend host sleeps when idle, so the first response can take a while.
 */
export const useDashboard = () => {
  const year = getCurrentYear();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => readCache(year));
  const [isFresh, setIsFresh] = useState(false);
  const [hasError, setHasError] = useState(false);
  const latestRequest = useRef(0);
  const lastSuccess = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    clearTimeout(retryTimer.current);
    try {
      const data = await getDashboard(year);
      // A newer request may see changes that this one missed
      if (request !== latestRequest.current) return;

      lastSuccess.current = Date.now();
      const next = { data, savedAt: lastSuccess.current };
      writeCache(year, next);
      setSnapshot(prev =>
        // Keep the same object when nothing changed, so memoized components skip rendering
        prev && JSON.stringify(prev.data) === JSON.stringify(data) ? { ...next, data: prev.data } : next
      );
      setIsFresh(true);
      setHasError(false);
    } catch (error) {
      if (request !== latestRequest.current) return;
      console.error('Failed to load dashboard:', error);
      setHasError(true);
      retryTimer.current = setTimeout(refresh, RETRY_MS);
    }
  }, [year]);

  useEffect(() => {
    refresh();
    const intervalId = setInterval(refresh, POLL_MS);

    // Catches up right away after paying in another tab or waking the computer
    const onVisibilityChange = () => {
      if (document.hidden) return;
      if (Date.now() - lastSuccess.current > 2 * POLL_MS) setIsFresh(false);
      refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimeout(retryTimer.current);
      latestRequest.current++;
    };
  }, [refresh]);

  return {
    data: snapshot?.data ?? null,
    updatedAt: snapshot?.savedAt ?? null,
    /** True until there is something to show, even if the first attempts fail. */
    isLoading: !snapshot,
    /** False while showing data saved from an earlier visit. */
    isFresh,
    hasError,
    refresh,
  };
};
