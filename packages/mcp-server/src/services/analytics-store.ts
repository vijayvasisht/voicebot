/**
 * In-memory analytics store.
 * In production, replace with a time-series DB (e.g., Azure Data Explorer or CosmosDB).
 */
import type {
  CallSession,
  DashboardMetrics,
  CallVolumeDataPoint,
  TopQuery,
  SupportIntent,
} from '@teams-it-bot/shared';

interface CallRecord {
  sessionId: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  intents: SupportIntent[];
  resolved: boolean;
  escalated: boolean;
}

const records: CallRecord[] = [];

export function logCallSession(session: CallSession): void {
  const existing = records.findIndex((r) => r.sessionId === session.sessionId);
  const record: CallRecord = {
    sessionId: session.sessionId,
    userId: session.userId,
    startTime: session.startTime,
    endTime: session.endTime,
    intents: session.intentsHandled.map((h) => h.intent),
    resolved: session.intentsHandled.every((h) => h.resolved),
    escalated: session.escalated,
  };
  if (existing >= 0) {
    records[existing] = record;
  } else {
    records.push(record);
  }
}

export function getDashboardMetrics(periodHours = 24): DashboardMetrics {
  const now = new Date();
  const periodStart = new Date(now.getTime() - periodHours * 60 * 60 * 1000);

  const periodRecords = records.filter((r) => r.startTime >= periodStart);
  const completed = periodRecords.filter((r) => r.endTime);

  // Call volume – hourly buckets
  const volumeMap = new Map<string, number>();
  for (const r of periodRecords) {
    const hour = new Date(r.startTime);
    hour.setMinutes(0, 0, 0);
    const key = hour.toISOString();
    volumeMap.set(key, (volumeMap.get(key) ?? 0) + 1);
  }
  const callVolume: CallVolumeDataPoint[] = Array.from(volumeMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([timestamp, count]) => ({ timestamp, count, period: 'hour' }));

  // Top queries
  const intentStats = new Map<SupportIntent, { count: number; resolved: number; totalMs: number }>();
  for (const r of periodRecords) {
    const durationMs =
      r.endTime && r.startTime ? r.endTime.getTime() - r.startTime.getTime() : 0;
    for (const intent of r.intents) {
      const existing = intentStats.get(intent) ?? { count: 0, resolved: 0, totalMs: 0 };
      intentStats.set(intent, {
        count: existing.count + 1,
        resolved: existing.resolved + (r.resolved ? 1 : 0),
        totalMs: existing.totalMs + durationMs,
      });
    }
  }
  const topQueries: TopQuery[] = Array.from(intentStats.entries())
    .map(([intent, stats]) => ({
      intent,
      count: stats.count,
      successRate: stats.count > 0 ? stats.resolved / stats.count : 0,
      avgHandlingTimeSeconds: stats.count > 0 ? stats.totalMs / stats.count / 1000 : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Overall averages
  const totalHandlingMs = completed.reduce((sum, r) => {
    return sum + (r.endTime ? r.endTime.getTime() - r.startTime.getTime() : 0);
  }, 0);
  const avgHandlingTimeSeconds =
    completed.length > 0 ? totalHandlingMs / completed.length / 1000 : 0;

  const resolvedCount = periodRecords.filter((r) => r.resolved).length;
  const successRate = periodRecords.length > 0 ? resolvedCount / periodRecords.length : 0;
  const escalatedCount = periodRecords.filter((r) => r.escalated).length;
  const escalationRate = periodRecords.length > 0 ? escalatedCount / periodRecords.length : 0;

  const activeCalls = records.filter((r) => !r.endTime).length;

  return {
    callVolume,
    topQueries,
    averageHandlingTimeSeconds: avgHandlingTimeSeconds,
    successRate,
    totalCalls: periodRecords.length,
    activeCalls,
    escalationRate,
    periodStart: periodStart.toISOString(),
    periodEnd: now.toISOString(),
  };
}
