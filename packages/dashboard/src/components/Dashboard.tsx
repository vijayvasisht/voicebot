import { useState } from 'react';
import { PhoneCall, CheckCircle2, Clock, TrendingUp, RefreshCw, AlertTriangle } from 'lucide-react';
import { useMetrics } from '../hooks/useMetrics.js';
import { StatCard } from './StatCard.js';
import { CallVolumeChart } from './CallVolumeChart.js';
import { TopQueriesTable } from './TopQueriesTable.js';

const PERIOD_OPTIONS = [
  { label: '1h', hours: 1 },
  { label: '6h', hours: 6 },
  { label: '24h', hours: 24 },
  { label: '7d', hours: 168 },
];

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

export function Dashboard() {
  const [periodHours, setPeriodHours] = useState(24);
  const { metrics, loading, error, refresh, lastUpdated } = useMetrics(periodHours);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">IT Support Bot Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Microsoft Teams Voice Bot · Real-time Analytics
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.hours}
                onClick={() => setPeriodHours(opt.hours)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  periodHours === opt.hours
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={refresh}
            disabled={loading}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </header>

      <main className="px-6 py-6 max-w-7xl mx-auto">
        {/* Last updated + error */}
        <div className="flex items-center justify-between mb-5">
          {lastUpdated && (
            <p className="text-xs text-gray-400">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}
          {error && (
            <div className="flex items-center gap-1.5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
              <AlertTriangle size={14} />
              {error}
            </div>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && !metrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 h-28 animate-pulse">
                <div className="bg-gray-100 rounded h-4 w-1/2 mb-3" />
                <div className="bg-gray-200 rounded h-8 w-1/3" />
              </div>
            ))}
          </div>
        )}

        {metrics && (
          <>
            {/* KPI stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                title="Total Calls"
                value={metrics.totalCalls}
                subtitle={`${metrics.activeCalls} active now`}
                icon={<PhoneCall size={18} />}
                color="blue"
              />
              <StatCard
                title="Success Rate"
                value={formatPercent(metrics.successRate)}
                subtitle="Resolved without escalation"
                icon={<CheckCircle2 size={18} />}
                color="green"
              />
              <StatCard
                title="Avg Handling Time"
                value={formatDuration(metrics.averageHandlingTimeSeconds)}
                subtitle="Per call session"
                icon={<Clock size={18} />}
                color="amber"
              />
              <StatCard
                title="Escalation Rate"
                value={formatPercent(metrics.escalationRate)}
                subtitle="Transferred to live agent"
                icon={<TrendingUp size={18} />}
                color={metrics.escalationRate > 0.3 ? 'red' : 'blue'}
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
              <CallVolumeChart data={metrics.callVolume} />
              <TopQueriesTable queries={metrics.topQueries} />
            </div>

            {/* Period info */}
            <p className="text-xs text-gray-400 text-center">
              Data from {new Date(metrics.periodStart).toLocaleString()} to{' '}
              {new Date(metrics.periodEnd).toLocaleString()}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
