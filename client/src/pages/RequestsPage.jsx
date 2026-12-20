import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api } from '../services/api.js';
import { MethodLabel } from '../components/MethodLabel.jsx';
import { StatusLabel } from '../components/StatusLabel.jsx';
import { RequestInspector } from '../components/RequestInspector.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { extractErrorMessage, formatDuration, formatRelativeTime } from '../utils/format.js';

export function RequestsPage({ latestRequest, updatedRequest, latestAttempt }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState(() => searchParams.get('id') || '');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const loadRequests = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/requests', {
        params: {
          page,
          limit: 20,
          search: search.trim() || undefined,
          method: methodFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setRequests(data.requests || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load captured requests.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, methodFilter, statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setSelectedRequest(null);
      setAttempts([]);
      return;
    }
    setInspectLoading(true);
    try {
      const { data } = await api.get(`/requests/${id}`);
      setSelectedRequest(data.request);
      setAttempts(data.attempts || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to inspect request.'));
    } finally {
      setInspectLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    if (!latestRequest || page !== 1 || methodFilter || statusFilter || search.trim()) return;
    setRequests((prev) => (prev.some((r) => r.id === latestRequest.id) ? prev : [latestRequest, ...prev].slice(0, 20)));
    setPagination((prev) => ({ ...prev, total: (prev.total || 0) + 1 }));
  }, [latestRequest, page, methodFilter, statusFilter, search]);

  useEffect(() => {
    if (!updatedRequest) return;
    setRequests((prev) => prev.map((r) => (r.id === updatedRequest.id ? updatedRequest : r)));
    if (selectedRequest?.id === updatedRequest.id) setSelectedRequest(updatedRequest);
  }, [updatedRequest, selectedRequest?.id]);

  useEffect(() => {
    if (!latestAttempt || !selectedRequest || latestAttempt.requestId !== selectedRequest.id) return;
    setAttempts((prev) => (prev.some((a) => a.id === latestAttempt.attempt.id) ? prev : [latestAttempt.attempt, ...prev]));
  }, [latestAttempt, selectedRequest]);

  const handleSelect = (req) => {
    setSelectedId(req.id);
    setSearchParams({ id: req.id });
  };

  const handleReplay = async () => {
    if (!selectedRequest) return;
    setReplaying(true);
    setError('');
    try {
      const { data } = await api.post(`/requests/${selectedRequest.id}/replay`);
      setSelectedRequest(data.request);
      setAttempts(data.attempts || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Replay failed.'));
    } finally {
      setReplaying(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Requests</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Live stream of captured webhook payloads, headers, responses, and replay history.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Filter by endpoint ID or URL path..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={methodFilter}
          onChange={(e) => {
            setPage(1);
            setMethodFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All methods</option>
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All statuses</option>
          {['Received', 'Pending', 'Forwarded', 'Failed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          {loading ? (
            <SkeletonRows rows={6} columns={3} />
          ) : requests.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <Activity className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500 mb-3" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No requests found</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try adjusting your filters or send a request to one of your webhook endpoints.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
                {requests.map((req) => {
                  const active = selectedId === req.id;
                  return (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => handleSelect(req)}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        active
                          ? 'bg-blue-50/70 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <MethodLabel method={req.method} />
                          <span className="font-mono text-xs text-slate-900 dark:text-slate-100 truncate">
                            {req.endpointId}
                          </span>
                        </div>
                        <StatusLabel status={req.forwardingStatus} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-mono truncate">{req.destinationStatusCode ? `HTTP ${req.destinationStatusCode}` : 'No response'} · {formatDuration(req.deliveryDuration)}</span>
                        <span className="whitespace-nowrap shrink-0">{formatRelativeTime(req.receivedAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total})</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] min-h-[540px] max-h-[700px] overflow-hidden flex flex-col">
          <RequestInspector
            request={selectedRequest}
            attempts={attempts}
            loading={inspectLoading}
            replaying={replaying}
            onReplay={handleReplay}
          />
        </div>
      </div>
    </div>
  );
}
