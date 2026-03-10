import { useState, useEffect, useCallback } from 'react';
import type { DashboardMetrics } from '@teams-it-bot/shared';
import { fetchMetrics, DASHBOARD_REFRESH_INTERVAL_MS } from '../api/metrics.js';

interface UseMetricsResult {
  metrics: DashboardMetrics | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  lastUpdated: Date | null;
}

export function useMetrics(periodHours = 24): UseMetricsResult {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMetrics(periodHours);
      setMetrics(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [periodHours]);

  useEffect(() => {
    load();
    const interval = setInterval(load, DASHBOARD_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  return { metrics, loading, error, refresh: load, lastUpdated };
}
