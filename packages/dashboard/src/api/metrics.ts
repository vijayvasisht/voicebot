import type { DashboardMetrics } from '@teams-it-bot/shared';
import { DASHBOARD_REFRESH_INTERVAL_MS } from '@teams-it-bot/shared';

const API_BASE = '/api';

export async function fetchMetrics(periodHours = 24): Promise<DashboardMetrics> {
  const res = await fetch(`${API_BASE}/metrics?periodHours=${periodHours}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch metrics: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<DashboardMetrics>;
}

export { DASHBOARD_REFRESH_INTERVAL_MS };
