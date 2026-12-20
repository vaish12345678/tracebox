import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Webhook } from 'lucide-react';
import { api } from '../services/api.js';
import { MethodLabel } from '../components/MethodLabel.jsx';
import { StatusLabel } from '../components/StatusLabel.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { extractErrorMessage, formatDuration, formatRelativeTime } from '../utils/format.js';

export function DashboardPage({ liveStats, latestRequest, updatedRequest, onOpenCreateEndpoint }) {
  const [stats, setStats] = useState({ totalEndpoints: 0, totalRequests: 0, forwardedCount: 0, failedCount: 0 });
  const [activity, setActivity] = useState([]);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/dashboard/stats');
      setStats(data.stats);
      setActivity(data.activity || []);
      setRecentRequests(data.recentRequests || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (liveStats) setStats(liveStats);
  }, [liveStats]);

  useEffect(() => {
    if (!latestRequest) return;
    setRecentRequests((prev) => {
      if (prev.some((r) => r.id === latestRequest.id)) return prev;
      return [latestRequest, ...prev].slice(0, 8);
    });
  }, [latestRequest]);

  useEffect(() => {
    if (!updatedRequest) return;
    setRecentRequests((prev) => prev.map((r) => (r.id === updatedRequest.id ? updatedRequest : r)));
  }, [updatedRequest]);

  const maxActivity = Math.max(1, ...activity.map((d) => d.total || 0));

  const metricCards = [
    { label: 'Total Endpoints', value: stats.totalEndpoints, note: 'Active & paused' },
    { label: 'Incoming Requests', value: stats.totalRequests, note: 'Captured payloads' },
    { label: 'Forwarded', value: stats.forwardedCount, note: 'Delivered to destination' },
    { label: 'Failed Deliveries', value: stats.failedCount, note: 'HTTP 5xx, 429, or network error' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Overview</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time summary of your webhook endpoints and delivery outcomes.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateEndpoint}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Endpoint</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {metricCards.map((card) => (
          <div key={card.label} className="bg-white dark:bg-[#111827] p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</div>
            <div className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
              {loading ? '—' : card.value.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.note}</div>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">7-Day Request Activity</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily volume of captured, forwarded, and failed webhooks</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
              Captured
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500" />
              Failed
            </span>
          </div>
        </div>

        <div className="h-36 grid grid-cols-7 gap-3 items-end">
          {(activity.length > 0 ? activity : Array.from({ length: 7 }).map((_, i) => ({ date: `${i}`, total: 0, failed: 0 }))).map((day) => {
            const totalPct = Math.round(((day.total || 0) / maxActivity) * 100);
            const failedPct = day.total > 0 ? Math.round(((day.failed || 0) / day.total) * 100) : 0;
            const label = day.date.length === 10
              ? new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })
              : '—';
            return (
              <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {day.total || 0}
                </span>
                <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100 dark:bg-slate-800/60 rounded-md overflow-hidden">
                  {day.total > 0 && (
                    <div
                      className="w-full bg-blue-600 dark:bg-blue-500 flex flex-col justify-start transition-all duration-200"
                      style={{ height: `${Math.max(totalPct, 6)}%` }}
                    >
                      {day.failed > 0 && (
                        <div className="w-full bg-red-500" style={{ height: `${failedPct}%` }} />
                      )}
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Requests</h2>
          <Link
            to="/requests"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <SkeletonRows rows={5} columns={5} />
        ) : recentRequests.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Webhook className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500 mb-3" />
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">No requests captured yet</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Create an endpoint and send an HTTP request to its generated webhook URL to watch it arrive here in real time.
            </p>
            <button
              type="button"
              onClick={onOpenCreateEndpoint}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Endpoint</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Method</th>
                  <th className="py-3 px-5">Endpoint</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">HTTP</th>
                  <th className="py-3 px-5 text-right">Duration</th>
                  <th className="py-3 px-5 text-right">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-5">
                      <MethodLabel method={req.method} />
                    </td>
                    <td className="py-3 px-5 font-mono text-xs text-slate-700 dark:text-slate-300">
                      <Link to={`/requests?id=${req.id}`} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">
                        {req.endpointId}
                      </Link>
                    </td>
                    <td className="py-3 px-5">
                      <StatusLabel status={req.forwardingStatus} />
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {req.destinationStatusCode ?? '—'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {formatDuration(req.deliveryDuration)}
                    </td>
                    <td className="py-3 px-5 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(req.receivedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
