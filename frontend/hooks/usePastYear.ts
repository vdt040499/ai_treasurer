import { useEffect, useState } from 'react';
import { getDashboard } from '../services/dashboardService';
import { DashboardData } from '../types';
import { RETRY_MS } from './useDashboard';

/** Loads an earlier year when it is opened. Null loads nothing. Years seen before show immediately. */
export const usePastYear = (year: number | null) => {
  const [years, setYears] = useState<Record<number, DashboardData>>({});
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (year === null) return;
    let isOpen = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      try {
        const data = await getDashboard(year);
        if (!isOpen) return;
        setYears(loaded => ({ ...loaded, [year]: data }));
        setHasError(false);
      } catch (error) {
        if (!isOpen) return;
        console.error(`Failed to load ${year}:`, error);
        setHasError(true);
        retryTimer = setTimeout(load, RETRY_MS);
      }
    };

    setHasError(false);
    load();
    return () => {
      isOpen = false;
      clearTimeout(retryTimer);
    };
  }, [year]);

  return { data: year === null ? null : years[year] ?? null, hasError };
};
