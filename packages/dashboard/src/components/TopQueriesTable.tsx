import type { TopQuery } from '@teams-it-bot/shared';

interface TopQueriesTableProps {
  queries: TopQuery[];
}

const INTENT_LABELS: Record<string, string> = {
  restart_machine: 'Restart Machine',
  lock_machine: 'Lock Machine',
  unlock_machine: 'Unlock Machine',
  remote_wipe: 'Remote Wipe',
  enable_device: 'Enable Device',
  disable_device: 'Disable Device',
  password_reset: 'Password Reset',
  vpn_help: 'VPN Help',
  software_install: 'Software Install',
  hardware_issue: 'Hardware Issue',
  network_issue: 'Network Issue',
  account_unlock: 'Account Unlock',
  printer_issue: 'Printer Issue',
  email_issue: 'Email Issue',
  general_it_help: 'General IT Help',
  ticket_status: 'Ticket Status',
};

function SuccessBadge({ rate }: { rate: number }) {
  const pct = Math.round(rate * 100);
  const color =
    pct >= 80 ? 'bg-green-100 text-green-700' : pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700';
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>
      {pct}%
    </span>
  );
}

export function TopQueriesTable({ queries }: TopQueriesTableProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h2 className="text-base font-semibold text-gray-700 mb-4">Top Queries</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left text-xs font-medium text-gray-400 uppercase pb-2 pr-4">Intent</th>
              <th className="text-right text-xs font-medium text-gray-400 uppercase pb-2 pr-4">Count</th>
              <th className="text-right text-xs font-medium text-gray-400 uppercase pb-2 pr-4">Success</th>
              <th className="text-right text-xs font-medium text-gray-400 uppercase pb-2">Avg Time</th>
            </tr>
          </thead>
          <tbody>
            {queries.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center text-gray-400 py-6 text-sm">
                  No query data yet
                </td>
              </tr>
            ) : (
              queries.map((q) => (
                <tr key={q.intent} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-gray-700">
                    {INTENT_LABELS[q.intent] ?? q.intent}
                  </td>
                  <td className="py-2.5 pr-4 text-right text-gray-600">{q.count}</td>
                  <td className="py-2.5 pr-4 text-right">
                    <SuccessBadge rate={q.successRate} />
                  </td>
                  <td className="py-2.5 text-right text-gray-600">
                    {q.avgHandlingTimeSeconds < 60
                      ? `${Math.round(q.avgHandlingTimeSeconds)}s`
                      : `${(q.avgHandlingTimeSeconds / 60).toFixed(1)}m`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
