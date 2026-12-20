import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { CopyButton } from '../components/CopyButton.jsx';
import { EndpointModal } from '../components/EndpointModal.jsx';
import { MethodLabel } from '../components/MethodLabel.jsx';
import { StatusLabel } from '../components/StatusLabel.jsx';
import { extractErrorMessage, formatDateTime, formatDuration, formatRelativeTime } from '../utils/format.js';

export function EndpointDetailPage({ latestRequest, updatedRequest }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [endpoint, setEndpoint] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const epRes = await api.get(`/endpoints/${id}`);
      const ep = epRes.data.endpoint;
      setEndpoint(ep);
      const reqRes = await api.get('/requests', { params: { endpointId: ep.endpointId, limit: 25 } });
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load endpoint details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!latestRequest || !endpoint || latestRequest.endpointId !== endpoint.endpointId) return;
    setRequests((prev) => (prev.some((r) => r.id === latestRequest.id) ? prev : [latestRequest, ...prev]));
  }, [latestRequest, endpoint]);

  useEffect(() => {
    if (!updatedRequest) return;
    setRequests((prev) => prev.map((r) => (r.id === updatedRequest.id ? updatedRequest : r)));
  }, [updatedRequest]);

  const handleUpdate = async (payload) => {
    const { data } = await api.put(`/endpoints/${id}`, payload);
    setEndpoint(data.endpoint);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/endpoints/${id}`);
      navigate('/endpoints');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) {
    return <div className="h-40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse" />;
  }

  if (error || !endpoint) {
    return (
      <div className="space-y-4">
        <Link to="/endpoints" className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Endpoints
        </Link>
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
          {error || 'Endpoint not found.'}
        </div>
      </div>
    );
  }

  const curlSnippet = `curl -X POST "${endpoint.webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"event":"payment.succeeded","amount":4900}'`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link to="/endpoints" className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            All Endpoints
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{endpoint.name}</h1>
          {endpoint.description && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{endpoint.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Edit Settings
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Webhook URL</div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5">
            <code className="font-mono text-xs text-slate-900 dark:text-slate-100 break-all">{endpoint.webhookUrl}</code>
            <CopyButton value={endpoint.webhookUrl} label="Copy" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400 mb-1">Destination URL</div>
            <div className="font-mono text-slate-900 dark:text-slate-100 break-all">
              {endpoint.destinationUrl || 'Capture only'}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 mb-1">Forwarding &amp; Status</div>
            <div className="text-slate-900 dark:text-slate-100">
              {endpoint.forwardingEnabled ? 'Auto-forward enabled' : 'Capture only'} · {endpoint.isActive ? 'Active' : 'Paused'}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 mb-1">Created</div>
            <div className="tabular-nums text-slate-900 dark:text-slate-100">{formatDateTime(endpoint.createdAt)}</div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Test with cURL</span>
            <CopyButton value={curlSnippet} label="Copy cURL" />
          </div>
          <pre className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto">
            {curlSnippet}
          </pre>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Captured Requests ({requests.length})</h2>
        </div>

        {requests.length === 0 ? (
          <p className="py-10 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No requests have been sent to this endpoint yet. Copy the cURL snippet above to test it.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Method</th>
                  <th className="py-3 px-5">Path</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">HTTP</th>
                  <th className="py-3 px-5 text-right">Duration</th>
                  <th className="py-3 px-5 text-right">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-5"><MethodLabel method={r.method} /></td>
                    <td className="py-3 px-5 font-mono text-xs text-slate-700 dark:text-slate-300">
                      <Link to={`/requests?id=${r.id}`} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">
                        {r.originalUrl}
                      </Link>
                    </td>
                    <td className="py-3 px-5"><StatusLabel status={r.forwardingStatus} /></td>
                    <td className="py-3 px-5 text-right font-mono text-xs tabular-nums">{r.destinationStatusCode ?? '—'}</td>
                    <td className="py-3 px-5 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">{formatDuration(r.deliveryDuration)}</td>
                    <td className="py-3 px-5 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">{formatRelativeTime(r.receivedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <EndpointModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleUpdate}
        initialData={endpoint}
      />
    </div>
  );
}
